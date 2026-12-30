import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { handleRouteError, apiError } from "@/lib/api-helpers";
import { prisma } from "@/lib/prisma";
import { recordAudit } from "@/lib/audit";
import {
  GUEST_STORE_PRICES_KEY,
  getGuestStorePriceMap,
  type GuestStorePriceMap,
} from "@/lib/guest-store-prices";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const [packages, overrides] = await Promise.all([
      prisma.dataPackage.findMany({
        orderBy: [{ network: "asc" }, { gbAmount: "asc" }, { sortOrder: "asc" }],
        select: {
          id: true,
          network: true,
          name: true,
          gbAmount: true,
          retailPriceGHS: true,
          active: true,
        },
      }),
      getGuestStorePriceMap(),
    ]);

    return NextResponse.json({
      packages,
      overrides,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await req.json().catch(() => null);
    const rawOverrides = body?.overrides;

    if (!rawOverrides || typeof rawOverrides !== "object" || Array.isArray(rawOverrides)) {
      return apiError(400, "Invalid overrides payload.");
    }

    const sanitized: GuestStorePriceMap = {};
    for (const [pkgId, entry] of Object.entries(rawOverrides as Record<string, unknown>)) {
      if (!pkgId || !entry || typeof entry !== "object") continue;
      const obj = entry as { priceGHS?: unknown; hidden?: unknown };
      const hidden = Boolean(obj.hidden);
      let priceGHS: number | null = null;
      if (obj.priceGHS !== null && obj.priceGHS !== undefined && obj.priceGHS !== "") {
        const num = Number(obj.priceGHS);
        if (!Number.isFinite(num) || num < 0) {
          return apiError(400, "All Guest Store prices must be 0 or greater.");
        }
        if (num > 0) {
          priceGHS = Math.round(num * 100) / 100;
        }
      }
      if (hidden || priceGHS !== null) {
        sanitized[pkgId] = {
          ...(priceGHS !== null ? { priceGHS } : {}),
          ...(hidden ? { hidden: true } : {}),
        };
      }
    }

    await prisma.systemSetting.upsert({
      where: { key: GUEST_STORE_PRICES_KEY },
      update: { value: JSON.stringify(sanitized) },
      create: { key: GUEST_STORE_PRICES_KEY, value: JSON.stringify(sanitized) },
    });

    await recordAudit({
      userId: admin.id,
      actorLabel: admin.email,
      action: "admin.guest_store_prices.updated",
      target: GUEST_STORE_PRICES_KEY,
      newValue: JSON.stringify({ count: Object.keys(sanitized).length }),
    });

    return NextResponse.json({ success: true, overrides: sanitized });
  } catch (err) {
    return handleRouteError(err);
  }
}
