import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleRouteError, apiError, getRequestOrigin } from "@/lib/api-helpers";
import { getOrderAvailabilityStatus } from "@/lib/orders";
import { calculatePaystackFee, getPaystackFeePercentAsync } from "@/lib/paystack";
import { checkPaymentAvailability, initializeGatewayPayment } from "@/lib/payment-gateway";
import { savePendingBuyNowCheckout, deletePendingBuyNowCheckout } from "@/lib/buy-now";
import { getGuestStorePriceMap, resolveGuestPackagePricing } from "@/lib/guest-store-prices";
import { validateMtnOrderRecipient } from "@/lib/mtn-verification";
import { normalizeGhanaPhoneNumber, isValidGhanaPhoneNumber } from "@/lib/phone-utils";
import {
  getNetworkAvailabilityState,
  getNetworkUnavailableMessage,
  normalizeNetworkKey,
} from "@/lib/network-availability";
import { REORDER_ALLOWED_RAW_STATUSES } from "@/lib/types";

const GUEST_USER_EMAIL = "guest@nimohdollar.net";

async function getOrCreateGuestUser() {
  const existing = await prisma.user.findUnique({
    where: { email: GUEST_USER_EMAIL },
    select: { id: true, email: true },
  });
  if (existing) return existing;

  const randomPassword = crypto.randomBytes(32).toString("hex");
  const passwordHash = await bcrypt.hash(randomPassword, 10);

  return prisma.user.create({
    data: {
      email: GUEST_USER_EMAIL,
      name: "Guest Checkout",
      phone: "0000000000",
      passwordHash,
      role: "USER",
    },
    select: { id: true, email: true },
  });
}

export async function POST(req: NextRequest) {
  try {
    const orderAvailability = await getOrderAvailabilityStatus();
    if (!orderAvailability.available) {
      return apiError(503, orderAvailability.message);
    }

    const paymentAvailability = await checkPaymentAvailability("orders");
    if (!paymentAvailability.allowed) {
      return apiError(503, paymentAvailability.reason || "Online payments are paused right now.");
    }

    const body = await req.json().catch(() => ({}));
    const packageId = String(body?.packageId || "").trim();
    const rawPhone = String(body?.phoneNumber || "").trim();
    const rawEmail = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

    if (!packageId) {
      return apiError(400, "Please choose a data plan.");
    }

    const phone = normalizeGhanaPhoneNumber(rawPhone);
    if (!isValidGhanaPhoneNumber(phone)) {
      return apiError(400, "Please enter a valid Ghana phone number (e.g. 0241234567).");
    }

    if (rawEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      return apiError(400, "Please enter a valid email address or leave it blank.");
    }

    const [pkg, { networks: netAvailability, reasons: netReasons }, guestPriceMap] = await Promise.all([
      prisma.dataPackage.findFirst({
        where: { id: packageId, active: true },
      }),
      getNetworkAvailabilityState(),
      getGuestStorePriceMap(),
    ]);

    if (!pkg) {
      return apiError(404, "This data plan is no longer available.");
    }

    const netKey = normalizeNetworkKey(pkg.network);
    if (netAvailability[netKey] === false) {
      return apiError(400, getNetworkUnavailableMessage(pkg.network, netReasons));
    }

    const guestPricing = resolveGuestPackagePricing(pkg, guestPriceMap);
    if (guestPricing.hidden || guestPricing.priceGHS <= 0) {
      return apiError(400, "This data plan is not available for guest checkout right now.");
    }
    const subtotalGhs = guestPricing.priceGHS;

    // Prevent duplicate outstanding orders for the same phone + GB size
    const existingActive = await prisma.order.findFirst({
      where: {
        phoneNumber: phone,
        gbAmount: Number(pkg.gbAmount),
        status: { notIn: REORDER_ALLOWED_RAW_STATUSES },
      },
      select: { id: true },
    });
    if (existingActive) {
      return apiError(
        400,
        `There is already an active order for ${phone} (${pkg.gbAmount}GB). Please wait for it to finish.`
      );
    }

    const guestUser = await getOrCreateGuestUser();

    // Global Blacklist Check (ALL networks)
    const { isPhoneBlacklisted } = await import("@/lib/blacklist");
    const blCheck = await isPhoneBlacklisted(phone);
    if (blCheck.blocked) {
      return apiError(
        403,
        `This phone number (${blCheck.number}) is blacklisted and cannot receive data orders.`
      );
    }

    // MTN number check if enabled
    const mtnCheck = await validateMtnOrderRecipient(phone, pkg.network, guestUser.id);
    if (!mtnCheck.allowed) {
      return apiError(400, mtnCheck.reason ?? "This MTN number cannot receive data right now.");
    }

    const feePercent = paymentAvailability.gateway === "moolre" ? 0 : await getPaystackFeePercentAsync();
    const { feeGhs, totalGhs: totalWithFeeGhs, totalPesewas } = calculatePaystackFee(subtotalGhs, feePercent);

    const reference = `GUEST-${Date.now()}-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const gatewayEmail = rawEmail || `receipt-${phone}@nimohdollar.net`;

    await savePendingBuyNowCheckout({
      reference,
      userId: guestUser.id,
      items: [
        {
          phoneNumber: phone,
          packageId: pkg.id,
          network: pkg.network,
          gbAmount: pkg.gbAmount,
          amount: subtotalGhs,
          name: pkg.name,
        },
      ],
      subtotalGhs,
      feePercent,
      feeGhs,
      totalWithFeeGhs,
      gateway: paymentAvailability.gateway,
      createdAt: new Date().toISOString(),
    });

    const origin = getRequestOrigin(req);

    try {
      const init = await initializeGatewayPayment({
        email: gatewayEmail,
        amountPesewas: totalPesewas,
        reference,
        callbackUrl: `${origin}/api/public/guest-checkout/callback`,
        webhookUrl: `${origin}/api/webhooks/moolre`,
        metadata: {
          purpose: "BUY_NOW_CART",
          guestCheckout: true,
          receiptEmail: rawEmail || null,
          userId: guestUser.id,
          reference,
          subtotalGhs,
          feePercent,
          feeGhs,
          totalWithFeeGhs,
          itemCount: 1,
          items: [
            {
              phoneNumber: phone,
              packageId: pkg.id,
              network: pkg.network,
              gbAmount: pkg.gbAmount,
              amount: subtotalGhs,
              name: pkg.name,
            },
          ],
        },
        gatewayOverride: paymentAvailability.gateway,
      });

      return NextResponse.json({
        reference,
        authorizationUrl: init.authorization_url,
        subtotalGhs,
        feeGhs,
        totalGhs: totalWithFeeGhs,
      });
    } catch (initErr) {
      await deletePendingBuyNowCheckout(reference);
      throw initErr;
    }
  } catch (err) {
    return handleRouteError(err);
  }
}
