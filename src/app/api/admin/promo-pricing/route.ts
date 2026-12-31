import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { handleRouteError, apiError } from "@/lib/api-helpers";
import {
  getAdminPromoMap,
  saveAdminPromoMap,
  type AdminPromoEntry,
} from "@/lib/admin-promo";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim();

    if (q && searchParams.get("usersOnly") === "1") {
      const users = await prisma.user.findMany({
        where: {
          status: "ACTIVE",
          role: { not: "ADMIN" },
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { username: { contains: q, mode: "insensitive" } },
            { phone: { contains: q, mode: "insensitive" } },
          ],
        },
        select: { id: true, name: true, email: true, username: true, phone: true },
        take: 25,
        orderBy: { name: "asc" },
      });
      return NextResponse.json({ users });
    }

    const [packages, promos] = await Promise.all([
      prisma.dataPackage.findMany({
        orderBy: [{ network: "asc" }, { sortOrder: "asc" }, { gbAmount: "asc" }],
        select: {
          id: true,
          network: true,
          name: true,
          gbAmount: true,
          retailPriceGHS: true,
          active: true,
        },
      }),
      getAdminPromoMap(),
    ]);

    const referencedIds = Array.from(
      new Set(
        Object.values(promos).flatMap((p) =>
          Array.isArray(p.promoRecipientIds) ? p.promoRecipientIds : []
        )
      )
    );

    const [selectedUsers, recentUsers] = await Promise.all([
      referencedIds.length
        ? prisma.user.findMany({
            where: { id: { in: referencedIds } },
            select: { id: true, name: true, email: true, username: true, phone: true },
          })
        : Promise.resolve([]),
      prisma.user.findMany({
        where: { status: "ACTIVE", role: { not: "ADMIN" } },
        select: { id: true, name: true, email: true, username: true, phone: true },
        orderBy: { lastLoginAt: "desc" },
        take: 30,
      }),
    ]);

    const userMap = new Map<
      string,
      { id: string; name: string; email: string; username: string | null; phone: string | null }
    >();
    for (const u of [...selectedUsers, ...recentUsers]) {
      userMap.set(u.id, u);
    }

    return NextResponse.json({
      packages,
      promos,
      users: Array.from(userMap.values()),
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const actor = await requireAdmin();
    const body = await request.json();
    const rawItems = Array.isArray(body?.items) ? body.items : null;
    if (!rawItems) {
      return apiError(400, "Invalid payload: expected items array.");
    }

    const packages = await prisma.dataPackage.findMany({
      select: { id: true, network: true, gbAmount: true },
    });
    const pkgMap = new Map(packages.map((p) => [p.id, p]));

    const nextMap: Record<string, AdminPromoEntry> = await getAdminPromoMap();

    for (const item of rawItems) {
      if (!item || typeof item.packageId !== "string") continue;
      const pkg = pkgMap.get(item.packageId);
      if (!pkg) continue;

      const priceNum = Number(item.promoPriceGHS);
      if (!item.promoPriceGHS || !Number.isFinite(priceNum) || priceNum <= 0) {
        delete nextMap[pkg.id];
        continue;
      }

      const audience: "ALL" | "SELECTED" =
        item.promoAudience === "SELECTED" ? "SELECTED" : "ALL";
      const recipients: string[] = Array.isArray(item.promoRecipientIds)
        ? Array.from(
            new Set<string>(
              item.promoRecipientIds.filter(
                (id: unknown): id is string => typeof id === "string" && id.length > 0
              )
            )
          )
        : [];

      let endsAt: string | null = null;
      if (item.promoEndsAt) {
        const d = new Date(item.promoEndsAt);
        if (!isNaN(d.getTime())) endsAt = d.toISOString();
      }

      nextMap[pkg.id] = {
        packageId: pkg.id,
        network: pkg.network,
        gbAmount: pkg.gbAmount,
        promoPriceGHS: Math.round(priceNum * 100) / 100,
        promoLabel: item.promoLabel ? String(item.promoLabel).trim().slice(0, 40) : null,
        promoAudience: audience,
        promoRecipientIds: audience === "SELECTED" ? recipients : [],
        promoEndsAt: endsAt,
        enabled: item.enabled !== false,
      };
    }

    await saveAdminPromoMap(nextMap);

    await recordAudit({
      userId: actor.id,
      actorLabel: actor.email,
      action: "admin.promo_pricing_update",
      target: "admin_promo_pricing",
      newValue: JSON.stringify({ updatedCount: rawItems.length, totalActive: Object.keys(nextMap).length }),
    });

    return NextResponse.json({ promos: nextMap, count: Object.keys(nextMap).length });
  } catch (err) {
    return handleRouteError(err);
  }
}
