import { NextRequest, NextResponse } from "next/server";
import { handleRouteError, apiError } from "@/lib/api-helpers";
import { verifyGatewayTransaction } from "@/lib/payment-gateway";
import { settleBuyNowCheckout } from "@/lib/buy-now";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const reference = (req.nextUrl.searchParams.get("reference") || "").trim();
    if (!reference) {
      return apiError(400, "Missing payment reference.");
    }

    const existingOrders = await prisma.order.findMany({
      where: { externalReference: reference },
      select: {
        id: true,
        phoneNumber: true,
        network: true,
        gbAmount: true,
        amount: true,
        status: true,
        externalReference: true,
      },
    });

    if (existingOrders.length > 0) {
      return NextResponse.json({
        success: true,
        reference,
        orders: existingOrders,
      });
    }

    const tx = await verifyGatewayTransaction(reference);
    if (tx.status !== "success") {
      return apiError(400, `Payment not completed (status: ${tx.status}).`);
    }

    const settled = await settleBuyNowCheckout({
      reference,
      paidAmountPesewas: tx.amount,
      paidCurrency: tx.currency,
      metadataFallback: tx.metadata,
    });

    if (!settled.settled) {
      return apiError(400, settled.reason || "Could not verify your payment.");
    }

    return NextResponse.json({
      success: true,
      reference,
      orders: settled.orders,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
