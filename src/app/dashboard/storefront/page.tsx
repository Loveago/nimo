import Link from "next/link";
import {
  Wallet,
  Package,
  Settings,
  ExternalLink,
  Store,
  Clock,
  TrendingUp,
  Hourglass,
  PauseCircle,
  Activity,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  Zap,
  Smartphone,
  Eye,
  Copy,
  Layers,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { requireActiveStorefront, ensureWallet, fromPesewas, storefrontOrderCode } from "@/lib/storefront";
import { CopyShareButtons } from "@/components/storefront/copy-share-buttons";
import { StoreStatusToggle } from "@/components/storefront/store-status-toggle";
import { RecentOrdersView } from "@/components/storefront/recent-orders-view";
import { cleanDomain, buildStorefrontUrl } from "@/lib/storefront-utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function StorefrontOverviewPage({
  searchParams,
}: {
  searchParams?: Promise<{ orderPage?: string }>;
}) {
  const resolvedParams = searchParams ? await searchParams : {};
  const orderPage = Math.max(1, parseInt(resolvedParams.orderPage || "1", 10));
  const orderPageSize = 10;

  const user = await requireUser();
  const storefront = await requireActiveStorefront(user.id);
  const wallet = await ensureWallet(user.id);

  const [productCount, activeCount, recentOrders, totalStoreOrders, pendingWithdrawal, completedCount] =
    await Promise.all([
      prisma.storefrontProduct.count({ where: { storefrontId: storefront.id } }),
      prisma.storefrontProduct.count({ where: { storefrontId: storefront.id, isActive: true } }),
      prisma.storefrontOrder.findMany({
        where: { storefrontId: storefront.id },
        orderBy: { createdAt: "desc" },
        skip: (orderPage - 1) * orderPageSize,
        take: orderPageSize,
        include: {
          product: { include: { dataPackage: true } },
          underlyingOrder: { select: { status: true } },
        },
      }),
      prisma.storefrontOrder.count({ where: { storefrontId: storefront.id } }),
      prisma.storefrontWithdrawal.findFirst({ where: { userId: user.id, status: "PENDING" } }),
      prisma.storefrontOrder.count({
        where: { storefrontId: storefront.id, status: "COMPLETED" },
      }),
    ]);

  const storefrontDomain = cleanDomain(process.env.NEXT_PUBLIC_STOREFRONT_DOMAIN, "localhost:3000");
  const storeUrl = buildStorefrontUrl(storefront.slug, storefrontDomain);

  const isLive = storefront.status === "ENABLED" && storefront.isActive;
  const isUserPaused = storefront.status === "ENABLED" && !storefront.isActive;

  return (
    <div className="space-y-6">
      {/* Shop Header */}
      <div className="relative overflow-hidden rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] font-bold">
              <Store className="h-7 w-7" />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 px-3 py-0.5 text-xs font-semibold uppercase tracking-wider text-[#0B6E4F] dark:text-[#10B981]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981] animate-ping" />
                  MY SHOP
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider border ${
                    isLive
                      ? "bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981] border-[#0B6E4F]/25 dark:border-[#10B981]/30"
                      : isUserPaused
                      ? "bg-[#FEF3C7] dark:bg-amber-500/15 text-[#D97706] dark:text-amber-300 border-amber-500/30"
                      : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
                  }`}
                >
                  {isLive ? "OPEN FOR ORDERS" : isUserPaused ? "SHOP PAUSED" : storefront.status}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#14181F] dark:text-[#F4F6F8] tracking-tight">
                {storefront.name}
              </h1>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={storeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors"
                >
                  <span>{storeUrl.replace(/^https?:\/\//, "")}</span>
                  <ExternalLink className="h-3 w-3 text-[#5A6270] dark:text-[#98A2B3]" />
                </a>
                <CopyShareButtons url={storeUrl} storeName={storefront.name} />
              </div>
            </div>
          </div>

          {/* Quick Action Button Group */}
          <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
            <StoreStatusToggle
              initialActive={storefront.isActive}
              storeStatus={storefront.status}
              variant="compact"
            />
            <Link
              href="/dashboard/storefront/products"
              className="rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-4 py-2 text-xs font-semibold text-white dark:text-[#0D1117] shadow-xs transition cursor-pointer"
            >
              Set Prices
            </Link>
            <a
              href={storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] px-4 py-2 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#E6E1D8]/70 dark:hover:bg-[#2A3441] transition cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
              <span>View Shop</span>
            </a>
          </div>
        </div>
      </div>

      {isUserPaused && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-[#FEF3C7] dark:bg-amber-500/10 p-4 text-xs font-medium text-[#D97706] dark:text-[#F59E0B]">
          <div className="flex items-center gap-3">
            <PauseCircle className="h-5 w-5 shrink-0 text-[#D97706] dark:text-[#F59E0B]" />
            <p>
              <strong>Your shop is paused.</strong> Customers will see a notice until you turn it back on.
            </p>
          </div>
        </div>
      )}

      {/* Money & Order Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Ready to Withdraw */}
        <div className="rounded-2xl border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-white dark:bg-[#151B23] p-5 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Ready to Withdraw</span>
            <div className="h-8 w-8 rounded-xl bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 border border-[#0B6E4F]/25 dark:border-[#10B981]/30 flex items-center justify-center text-[#0B6E4F] dark:text-[#10B981]">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl sm:text-3xl font-bold text-[#0B6E4F] dark:text-[#10B981] tabular-nums tracking-tight">
              GHS {fromPesewas(wallet.balance).toFixed(2)}
            </p>
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Available now</span>
              <Link
                href="/dashboard/storefront/wallet"
                className="text-[11px] font-semibold text-[#0B6E4F] dark:text-[#10B981] hover:underline"
              >
                Cash Out →
              </Link>
            </div>
          </div>
        </div>

        {/* Pending Money */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Pending Money</span>
            <div className="h-8 w-8 rounded-xl bg-[#FEF3C7] dark:bg-amber-500/15 border border-amber-500/25 flex items-center justify-center text-[#D97706] dark:text-[#F59E0B]">
              <Hourglass className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl sm:text-3xl font-black text-[#14181F] dark:text-[#F4F6F8] tabular-nums tracking-tight">
              GHS {fromPesewas(wallet.pendingBalance).toFixed(2)}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3]">Waiting for orders to finish</p>
          </div>
        </div>

        {/* Active Plans */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Active Plans</span>
            <div className="h-8 w-8 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-600 dark:text-sky-400">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl sm:text-3xl font-black text-[#14181F] dark:text-[#F4F6F8] tabular-nums tracking-tight">
              {activeCount} <span className="text-sm font-normal text-[#5A6270] dark:text-[#98A2B3]">/ {productCount}</span>
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3]">Shown in your shop</p>
          </div>
        </div>

        {/* Completed Orders */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 flex flex-col justify-between shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Completed Orders</span>
            <div className="h-8 w-8 rounded-xl bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 border border-[#0B6E4F]/25 dark:border-[#10B981]/30 flex items-center justify-center text-[#0B6E4F] dark:text-[#10B981]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="font-mono text-2xl sm:text-3xl font-black text-[#14181F] dark:text-[#F4F6F8] tabular-nums tracking-tight">
              {completedCount}
            </p>
            <p className="mt-1 text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3]">Fast data deliveries</p>
          </div>
        </div>
      </div>

      {pendingWithdrawal && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-[#FEF3C7] dark:bg-amber-500/10 p-4 text-xs font-semibold text-[#D97706] dark:text-[#F59E0B]">
          <Clock className="h-5 w-5 shrink-0 text-[#D97706] dark:text-[#F59E0B]" />
          <p>
            A withdrawal of <strong>GHS {fromPesewas(pendingWithdrawal.amount).toFixed(2)}</strong> is being sent to your Mobile Money number.
          </p>
        </div>
      )}

      {/* Shop Tools */}
      <section className="space-y-3">
        <h2 className="px-1 text-xs font-black uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
          Shop Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              href: "/dashboard/storefront/products",
              label: "Set Prices",
              desc: "Choose how much you earn",
              icon: Package,
              accent: "text-[#0B6E4F] dark:text-[#10B981] bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 border-[#0B6E4F]/25 dark:border-[#10B981]/30",
            },
            {
              href: "/dashboard/storefront/wallet",
              label: "Withdraw Money",
              desc: "Send earnings to MoMo",
              icon: Wallet,
              accent: "text-[#D97706] dark:text-[#F59E0B] bg-[#FEF3C7] dark:bg-amber-500/15 border-amber-500/30",
            },
            {
              href: "/dashboard/storefront/settings",
              label: "Shop Settings",
              desc: "Shop name, link & WhatsApp",
              icon: Settings,
              accent: "text-sky-600 dark:text-sky-400 bg-sky-500/10 border-sky-500/30",
            },
            {
              href: storeUrl,
              label: "Open My Storefront",
              desc: "See what customers see",
              icon: ExternalLink,
              external: true,
              accent: "text-[#0B6E4F] dark:text-[#10B981] bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 border-[#0B6E4F]/25 dark:border-[#10B981]/30",
            },
          ].map((a) => (
            <Link
              key={a.label}
              href={a.href}
              {...(a.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 transition-all hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40 hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530] shadow-xs"
            >
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl border ${a.accent}`}>
                <a.icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-sm font-bold text-[#14181F] dark:text-[#F4F6F8] group-hover:text-[#0B6E4F] dark:group-hover:text-[#10B981] transition-colors">{a.label}</p>
              <p className="mt-1 text-xs text-[#5A6270] dark:text-[#98A2B3]">{a.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Orders */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-xs font-black uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
            Recent Orders ({totalStoreOrders})
          </h2>
        </div>
        <RecentOrdersView
          orders={recentOrders.map((o) => {
            const ABANDON_MS = 30 * 60 * 1000;
            const isPaid = Boolean(o.paidAt || o.underlyingOrderId);
            let displayStatus: string;
            if (o.underlyingOrder) {
              const u = o.underlyingOrder.status;
              if (u === "SUCCESS") displayStatus = "COMPLETED";
              else if (u === "PENDING" || u === "PROCESSING") displayStatus = "PROCESSING";
              else displayStatus = u;
            } else if (isPaid) {
              displayStatus =
                o.status === "COMPLETED"
                  ? "COMPLETED"
                  : o.status === "FAILED" || o.status === "CANCELLED" || o.status === "REFUNDED"
                    ? o.status
                    : "PROCESSING";
            } else {
              displayStatus =
                Date.now() - o.createdAt.getTime() > ABANDON_MS ? "ABANDONED" : "AWAITING_MOMO";
            }
            return {
              id: o.id,
              seq: o.seq,
              paymentReference: o.paymentReference,
              customerPhone: o.customerPhone,
              customerEmail: o.customerEmail,
              sellingPrice: o.sellingPrice,
              commission: o.commission,
              status: displayStatus,
              createdAt: o.createdAt.toISOString(),
              product: {
                dataPackage: {
                  network: o.product.dataPackage.network,
                  gbAmount: o.product.dataPackage.gbAmount,
                },
              },
            };
          })}
          totalOrders={totalStoreOrders}
          page={orderPage}
          pageSize={orderPageSize}
          storeUrl={storeUrl}
        />
      </section>
    </div>
  );
}
