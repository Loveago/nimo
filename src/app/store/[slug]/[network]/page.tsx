import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { fromPesewas, syncStorefrontProducts } from "@/lib/storefront";
import { getStorefrontPromoConfig, getEffectiveStorefrontPricePesewas } from "@/lib/storefront-promo";
import { getOrderAvailabilityStatus } from "@/lib/orders";
import {
  getNetworkAvailabilityState,
  getNetworkUnavailableReason,
  normalizeNetworkKey,
} from "@/lib/network-availability";
import { NetworkLogo } from "@/components/store/network-logo";
import { NETWORK_BRANDS, NETWORK_ORDER, ghs, networkBySlug, networkHref, storeHref } from "@/components/store/brands";
import { NetworkBuyForm } from "./buy-form";
import { Zap, ShieldCheck, CheckCircle2, ArrowLeft, Radio, Activity, Signal } from "lucide-react";
import type { NetworkProvider } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function NetworkPage({
  params,
}: {
  params: Promise<{ slug: string; network: string }>;
}) {
  const { slug, network: networkSlug } = await params;
  const network = networkBySlug(networkSlug);
  if (!network) notFound();

  const [storefront, featureSetting, availability] = await Promise.all([
    prisma.storefront.findUnique({ where: { slug } }),
    prisma.systemSetting.findUnique({ where: { key: "storefront_feature_enabled" } }),
    getOrderAvailabilityStatus(),
  ]);
  if (!storefront || storefront.status !== "ENABLED") notFound();
  if (!availability.available) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-8 shadow-xs">
          <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
            {availability.reason === "scheduled_offline" ? "Closed for the Night" : "Orders Paused"}
          </h2>
          <p className="mt-2 text-xs text-[#5A6270] dark:text-[#98A2B3]">
            {availability.message}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href={storeHref(slug)}
              className="inline-flex h-10 items-center rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-5 text-xs font-semibold text-white dark:text-[#0D1117] transition-colors"
            >
              Back to shop
            </Link>
            <Link
              href={storeHref(slug, "track")}
              className="inline-flex h-10 items-center rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] px-5 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors hover:bg-[#E6E1D8]/70 dark:hover:bg-[#2A3441]"
            >
              Track order
            </Link>
          </div>
        </div>
      </div>
    );
  }
  if (featureSetting?.value === "false") {
    return (
      <div className="mx-auto mt-20 max-w-md p-8 text-center bg-white dark:bg-[#151B23] rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] shadow-xs">
        <h2 className="text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">Shops Paused</h2>
        <p className="mt-2 text-xs text-[#5A6270] dark:text-[#98A2B3]">
          Shop orders are paused right now for maintenance. Please check back soon.
        </p>
      </div>
    );
  }

  if (!storefront.isActive) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-8 shadow-xs">
          <h2 className="text-2xl font-bold text-[#14181F] dark:text-[#F4F6F8]">Shop Paused</h2>
          <p className="mt-2 text-xs text-[#5A6270] dark:text-[#98A2B3]">
            {storefront.name} is not taking new orders right now.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href={storeHref(slug)}
              className="inline-flex h-10 items-center rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-5 text-xs font-semibold text-white dark:text-[#0D1117] transition-colors"
            >
              Back to shop
            </Link>
            <Link
              href={storeHref(slug, "track")}
              className="inline-flex h-10 items-center rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] px-5 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors hover:bg-[#E6E1D8]/70 dark:hover:bg-[#2A3441]"
            >
              Track order
            </Link>
          </div>
        </div>
      </div>
    );
  }

  await syncStorefrontProducts(storefront.id);

  const [allActiveProducts, { networks: networkMap, reasons: networkReasons }] = await Promise.all([
    prisma.storefrontProduct.findMany({
      where: { storefrontId: storefront.id, isActive: true, dataPackage: { active: true } },
      include: { dataPackage: true },
    }),
    getNetworkAvailabilityState(),
  ]);

  const availableNetworks = NETWORK_ORDER.filter((n) =>
    allActiveProducts.some((p) => p.dataPackage.network === n)
  );

  const products = allActiveProducts.filter((p) => p.dataPackage.network === network);
  if (products.length === 0) notFound();

  const isNetworkAvailable = networkMap[normalizeNetworkKey(network)] !== false;
  const networkUnavailableReason = isNetworkAvailable
    ? null
    : getNetworkUnavailableReason(network, networkReasons);

  products.sort(
    (a, b) => a.dataPackage.gbAmount - b.dataPackage.gbAmount || a.sellingPrice - b.sellingPrice
  );
  const promoConfig = await getStorefrontPromoConfig(storefront.id);
  const prices = products.map((p) =>
    fromPesewas(getEffectiveStorefrontPricePesewas(p.sellingPrice, p.packageId, promoConfig))
  );
  const brand = NETWORK_BRANDS[network];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      {/* Navigation Breadcrumb & Carrier Quick Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs">
        <nav className="flex items-center gap-2 text-[#5A6270] dark:text-[#98A2B3] font-mono">
          <Link
            href={storeHref(slug)}
            className="flex items-center gap-1.5 font-semibold hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
            <span>{storefront.name}</span>
          </Link>
          <span>/</span>
          <span className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{brand.label} Data</span>
        </nav>

        {/* Carrier Quick Switcher Tabs */}
        {availableNetworks.length > 1 && (
          <div className="flex items-center gap-1 bg-white dark:bg-[#151B23] p-1 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441]">
            {availableNetworks.map((net) => {
              const b = NETWORK_BRANDS[net];
              const isCurrent = net === network;
              return (
                <Link
                  key={net}
                  href={networkHref(slug, net)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    isCurrent
                      ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                      : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${b.tile}`} />
                  <span>{b.label}</span>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Carrier Showcase Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className={`h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-2xl flex items-center justify-center p-3 border border-[#E6E1D8] dark:border-[#2A3441] ${brand.tile}`}>
              <NetworkLogo network={network} className="h-full w-full object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                {isNetworkAvailable ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 px-3 py-0.5 text-[10px] font-semibold text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/25 dark:border-[#10B981]/30 font-mono">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981] animate-pulse" />
                    Online
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 dark:bg-rose-950/30 px-3 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50 font-mono">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    Offline
                  </span>
                )}
                <span className="text-xs font-mono text-[#5A6270] dark:text-[#98A2B3]">
                  {products.length} {isNetworkAvailable ? "plans ready" : "plans paused"}
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                {brand.label} Data Plans
              </h1>
              <p className="mt-1 text-xs text-[#5A6270] dark:text-[#98A2B3]">
                Non-expiry data sent straight to your SIM. Pay with Mobile Money.
              </p>
            </div>
          </div>

          {/* Pricing Highlight Pill */}
          <div className="sm:text-right shrink-0 bg-[#FAF9F6] dark:bg-[#0D1117] p-4 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441]">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3] block font-mono">
              Price Range
            </span>
            <div className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8]">
              {ghs(Math.min(...prices))} <span className="text-sm font-normal text-[#5A6270] dark:text-[#98A2B3]">–</span> {ghs(Math.max(...prices))}
            </div>
            <span className="text-[11px] font-mono text-[#0B6E4F] dark:text-[#10B981] flex items-center gap-1 sm:justify-end mt-0.5">
              <Zap className="h-3 w-3" /> Fast Delivery
            </span>
          </div>
        </div>
      </div>

      {/* Main Packages & Buy Form */}
      <div className="mt-6">
        <NetworkBuyForm
          slug={slug}
          network={network}
          storeName={storefront.name}
          networkAvailable={isNetworkAvailable}
          networkUnavailableReason={networkUnavailableReason}
          products={products.map((p) => ({
            packageId: p.packageId,
            gbAmount: p.dataPackage.gbAmount,
            name: p.dataPackage.name,
            price: fromPesewas(
              getEffectiveStorefrontPricePesewas(p.sellingPrice, p.packageId, promoConfig)
            ),
            available: isNetworkAvailable,
            unavailableReason: networkUnavailableReason,
          }))}
        />
      </div>
    </div>
  );
}
