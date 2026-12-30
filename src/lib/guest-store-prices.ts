import { prisma } from "@/lib/prisma";

export const GUEST_STORE_PRICES_KEY = "guest_store_prices";

export interface GuestStorePriceOverride {
  priceGHS?: number | null;
  hidden?: boolean;
}

export type GuestStorePriceMap = Record<string, GuestStorePriceOverride>;

export async function getGuestStorePriceMap(): Promise<GuestStorePriceMap> {
  try {
    const row = await prisma.systemSetting.findUnique({
      where: { key: GUEST_STORE_PRICES_KEY },
      select: { value: true },
    });
    if (!row?.value) return {};
    const parsed = JSON.parse(row.value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as GuestStorePriceMap;
  } catch {
    return {};
  }
}

export function resolveGuestPackagePricing(
  pkg: { id: string; retailPriceGHS: number | null },
  map: GuestStorePriceMap
): { priceGHS: number; hidden: boolean; isCustom: boolean } {
  const entry = map[pkg.id];
  const hidden = Boolean(entry?.hidden);
  const customPrice =
    typeof entry?.priceGHS === "number" && Number.isFinite(entry.priceGHS) && entry.priceGHS > 0
      ? Math.round(entry.priceGHS * 100) / 100
      : null;

  if (customPrice !== null) {
    return { priceGHS: customPrice, hidden, isCustom: true };
  }

  const base =
    typeof pkg.retailPriceGHS === "number" && Number.isFinite(pkg.retailPriceGHS) && pkg.retailPriceGHS > 0
      ? Math.round(pkg.retailPriceGHS * 100) / 100
      : 0;
  return { priceGHS: base, hidden, isCustom: false };
}
