import { prisma } from "./prisma";
import type { Prisma } from "@prisma/client";

export const ADMIN_PROMO_SETTING_KEY = "admin_promo_pricing";

export interface AdminPromoEntry {
  packageId: string;
  network: string;
  gbAmount: number;
  promoPriceGHS: number;
  promoLabel: string | null;
  promoAudience: "ALL" | "SELECTED";
  promoRecipientIds: string[];
  promoEndsAt: string | null;
  enabled: boolean;
}

export interface ActiveAdminPromoResult {
  promoPriceGHS: number;
  promoLabel: string | null;
  promoEndsAt: string | null;
}

type DbClient = Prisma.TransactionClient | typeof prisma;

export async function getAdminPromoMap(
  client: DbClient = prisma
): Promise<Record<string, AdminPromoEntry>> {
  try {
    const setting = await client.systemSetting.findUnique({
      where: { key: ADMIN_PROMO_SETTING_KEY },
    });
    if (!setting?.value) return {};
    const parsed = JSON.parse(setting.value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, AdminPromoEntry>;
  } catch {
    return {};
  }
}

export async function saveAdminPromoMap(
  entries: Record<string, AdminPromoEntry>
): Promise<Record<string, AdminPromoEntry>> {
  await prisma.systemSetting.upsert({
    where: { key: ADMIN_PROMO_SETTING_KEY },
    create: {
      key: ADMIN_PROMO_SETTING_KEY,
      value: JSON.stringify(entries),
    },
    update: {
      value: JSON.stringify(entries),
    },
  });
  return entries;
}

export async function resolveActiveAdminPromo(
  userId: string | undefined,
  packageInfo: { id?: string; network?: string; gbAmount: number },
  client: DbClient = prisma
): Promise<ActiveAdminPromoResult | null> {
  const map = await getAdminPromoMap(client);
  if (!Object.keys(map).length) return null;

  const pkgNet = (packageInfo.network || "").toUpperCase();
  const entry =
    (packageInfo.id && map[packageInfo.id]) ||
    Object.values(map).find(
      (e) =>
        e.network.toUpperCase() === pkgNet &&
        Number(e.gbAmount) === Number(packageInfo.gbAmount)
    );

  if (!entry || !entry.enabled) return null;
  if (typeof entry.promoPriceGHS !== "number" || entry.promoPriceGHS <= 0) return null;

  if (entry.promoEndsAt) {
    const endsAt = new Date(entry.promoEndsAt);
    if (!isNaN(endsAt.getTime()) && new Date() > endsAt) {
      return null;
    }
  }

  const audience = (entry.promoAudience || "ALL").toUpperCase();
  const eligible =
    audience === "ALL" ||
    (audience === "SELECTED" &&
      Boolean(userId) &&
      Array.isArray(entry.promoRecipientIds) &&
      entry.promoRecipientIds.includes(userId!));

  if (!eligible) return null;

  return {
    promoPriceGHS: entry.promoPriceGHS,
    promoLabel: entry.promoLabel ?? null,
    promoEndsAt: entry.promoEndsAt ?? null,
  };
}
