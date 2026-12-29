import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { requireActiveStorefront, getMarkupBounds, syncStorefrontProducts, resolveStorefrontWholesalePrices } from "@/lib/storefront";
import { resolveUserWholesalePrice } from "@/lib/orders";
import { PricingEditor } from "./pricing-editor";
import { PromoPricingCard } from "@/components/storefront/promo-pricing-card";
import { Package, Sliders, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function StorefrontProductsPage() {
  const user = await requireUser();
  const storefront = await requireActiveStorefront(user.id);
  await syncStorefrontProducts(storefront.id);
  const [packages, products, bounds] = await Promise.all([
    prisma.dataPackage.findMany({
      where: { active: true },
      orderBy: [{ network: "asc" }, { gbAmount: "asc" }, { sortOrder: "asc" }],
    }),
    prisma.storefrontProduct.findMany({
      where: { storefrontId: storefront.id },
      include: { dataPackage: true },
      orderBy: [{ dataPackage: { network: "asc" } }, { dataPackage: { gbAmount: "asc" } }],
    }),
    getMarkupBounds(),
  ]);

  const costsMap = await resolveStorefrontWholesalePrices(user, packages);

  const packagesWithCost = packages
    .map((p) => ({
      id: p.id,
      network: p.network,
      gbAmount: p.gbAmount,
      name: p.name,
      cost: costsMap.get(p.id) ?? p.retailPriceGHS ?? 0,
    }))
    .sort((a, b) => {
      if (a.network !== b.network) return a.network.localeCompare(b.network);
      return a.gbAmount - b.gbAmount;
    });

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-[#10B981]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981] animate-pulse" />
                Shop Prices
              </span>
              <span className="text-[11px] font-mono text-[#5A6270] dark:text-[#98A2B3]">· Fast Profit</span>
            </div>
            <h1 className="text-2xl font-bold text-[#14181F] dark:text-[#F4F6F8] tracking-tight">
              Data Plans &amp; Prices
            </h1>
            <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] max-w-2xl leading-relaxed">
              Set your own selling prices for each data plan in your shop. Your profit is added to your wallet after each sale.
            </p>
          </div>
        </div>
      </div>

      <PromoPricingCard packages={packagesWithCost} />

      <PricingEditor
        packages={packagesWithCost}
        products={products.map((p) => ({
          packageId: p.packageId,
          sellingPrice: p.sellingPrice / 100,
          isActive: p.isActive,
        }))}
        disabled={storefront.status !== "ENABLED"}
      />
    </div>
  );
}
