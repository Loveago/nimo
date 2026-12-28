import { NextRequest, NextResponse } from "next/server";
import { getRequestOrigin } from "@/lib/api-helpers";
import { verifyGatewayTransaction } from "@/lib/payment-gateway";
import { settleBuyNowCheckout } from "@/lib/buy-now";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const origin = getRequestOrigin(req);
  const reference = (
    req.nextUrl.searchParams.get("reference") ??
    req.nextUrl.searchParams.get("trxref") ??
    ""
  ).trim();

  if (!reference) {
    return NextResponse.redirect(new URL("/?guest_payment=failed", origin));
  }

  try {
    const existing = await prisma.order.findFirst({
      where: { externalReference: reference },
      select: { id: true },
    });

    if (existing) {
      return NextResponse.redirect(
        new URL(`/?guest_payment=success&reference=${encodeURIComponent(reference)}`, origin)
      );
    }

    const tx = await verifyGatewayTransaction(reference);
    if (tx.status !== "success") {
      return NextResponse.redirect(
        new URL(`/?guest_payment=failed&reference=${encodeURIComponent(reference)}`, origin)
      );
    }

    const settled = await settleBuyNowCheckout({
      reference,
      paidAmountPesewas: tx.amount,
      paidCurrency: tx.currency,
      metadataFallback: tx.metadata,
    });

    const outcome = settled.settled ? "success" : "failed";
    return NextResponse.redirect(
      new URL(`/?guest_payment=${outcome}&reference=${encodeURIComponent(reference)}`, origin)
    );
  } catch (err) {
    console.error("Guest checkout callback error:", err);
    return NextResponse.redirect(
      new URL(`/?guest_payment=failed&reference=${encodeURIComponent(reference)}`, origin)
    );
  }
}
