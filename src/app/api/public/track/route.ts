import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError, handleRouteError } from "@/lib/api-helpers";
import { normalizeGhanaPhoneNumber, isValidGhanaPhoneNumber } from "@/lib/phone-utils";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const raw = (req.nextUrl.searchParams.get("q") || "").trim();
    if (!raw || raw.length < 3) {
      return apiError(400, "Please enter a phone number or order reference.");
    }

    const normalizedPhone = normalizeGhanaPhoneNumber(raw);
    const isPhone = isValidGhanaPhoneNumber(normalizedPhone);
    const numericId = /^\d{1,9}$/.test(raw) ? Number(raw) : null;

    const where = isPhone
      ? { phoneNumber: normalizedPhone }
      : numericId !== null
      ? { OR: [{ id: numericId }, { externalReference: raw }] }
      : { externalReference: raw };

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 10,
      select: {
        id: true,
        phoneNumber: true,
        network: true,
        gbAmount: true,
        amount: true,
        status: true,
        externalReference: true,
        createdAt: true,
        completedAt: true,
      },
    });

    return NextResponse.json(
      {
        orders: orders.map((o) => ({
          id: o.id,
          phoneNumber: o.phoneNumber,
          network: o.network,
          gbAmount: o.gbAmount,
          amount: Number(o.amount),
          status: o.status,
          reference: o.externalReference || `ORD-${o.id}`,
          createdAt: o.createdAt.toISOString(),
          completedAt: o.completedAt ? o.completedAt.toISOString() : null,
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
