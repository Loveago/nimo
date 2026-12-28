import { prisma } from "@/lib/prisma";

export interface SiteContactInfo {
  siteName: string;
  email: string;
  phone: string;
  whatsappDigits: string | null;
}

function toWhatsappDigits(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0") && digits.length === 10) {
    return `233${digits.slice(1)}`;
  }
  if (digits.startsWith("233") && digits.length >= 12) {
    return digits;
  }
  return digits.length >= 9 ? digits : null;
}

/**
 * Reads public support contact details from Admin SystemSettings so legal,
 * FAQ, and about pages reflect whatever the admin configures at launch.
 */
export async function getSiteContactInfo(): Promise<SiteContactInfo> {
  try {
    const rows = await prisma.systemSetting.findMany({
      where: {
        key: {
          in: [
            "site_name",
            "support_email",
            "contact_email",
            "support_phone",
            "support_whatsapp",
          ],
        },
      },
      select: { key: true, value: true },
    });

    const map = new Map(rows.map((r) => [r.key, (r.value || "").trim()]));
    const siteName = map.get("site_name") || "NimohDollar";
    const email =
      map.get("support_email") ||
      map.get("contact_email") ||
      "support@nimohdollar.net";
    const phone =
      map.get("support_phone") ||
      map.get("support_whatsapp") ||
      "";
    const whatsappSource =
      map.get("support_whatsapp") ||
      map.get("support_phone") ||
      "";

    return {
      siteName,
      email,
      phone,
      whatsappDigits: toWhatsappDigits(whatsappSource),
    };
  } catch {
    return {
      siteName: "NimohDollar",
      email: "support@nimohdollar.net",
      phone: "",
      whatsappDigits: null,
    };
  }
}
