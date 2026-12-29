import { requireUser } from "@/lib/auth";
import { requireActiveStorefront } from "@/lib/storefront";
import { StorefrontBlacklistCard } from "@/components/storefront/storefront-blacklist-card";
import { Ban } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function StorefrontBlacklistPage() {
  const user = await requireUser();
  const storefront = await requireActiveStorefront(user.id);

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-rose-600 dark:text-rose-400">
              <Ban className="h-3.5 w-3.5" />
              Shop Blocklist
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#14181F] dark:text-[#F4F6F8] tracking-tight">
            {storefront.name} · Blocked Numbers
          </h1>
          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] max-w-2xl leading-relaxed">
            Block specific phone numbers from buying on your shop. They can still buy from other shops unless blocked by an admin.
          </p>
        </div>
      </div>

      <StorefrontBlacklistCard />
    </div>
  );
}
