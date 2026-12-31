import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { getNetworkAvailabilityState, normalizeNetworkKey } from "@/lib/network-availability";
import { getPaymentGatewayConfig } from "@/lib/payment-gateway";
import { getGuestStorePriceMap, resolveGuestPackagePricing } from "@/lib/guest-store-prices";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/app-nav";
import { GuestBuyNow, type PublicBundlePackage } from "@/components/home/guest-buy-now";
import { GuestTrackOrder } from "@/components/home/guest-track-order";
import { InstallAppButton, InstallAppPopup } from "@/components/home/install-app-prompt";
import { BrandCertification } from "@/components/home/brand-certification";
import {
  ArrowRight,
  CheckCircle2,
  Search,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Wallet,
  Zap,
} from "lucide-react";

export const dynamic = "force-dynamic";

const STEPS = [
  {
    step: "1",
    title: "Pick a plan",
    description: "Choose MTN, Telecel, or AirtelTigo data at everyday prices.",
    icon: Smartphone,
  },
  {
    step: "2",
    title: "Pay easily",
    description: "Enter your phone number and pay right away with MoMo.",
    icon: Wallet,
  },
  {
    step: "3",
    title: "Get data fast",
    description: "Your data bundle is delivered straight to the phone number.",
    icon: Zap,
  },
];

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    redirect("/home");
  }

  const [rawPackages, { networks: netAvailability, reasons: netReasons }, paymentCfg, guestPriceMap, whatsappSettings] =
    await Promise.all([
      prisma.dataPackage.findMany({
        where: { active: true },
        orderBy: [{ network: "asc" }, { gbAmount: "asc" }, { sortOrder: "asc" }],
        select: {
          id: true,
          network: true,
          name: true,
          gbAmount: true,
          description: true,
          retailPriceGHS: true,
        },
      }),
      getNetworkAvailabilityState(),
      getPaymentGatewayConfig(),
      getGuestStorePriceMap(),
      prisma.systemSetting.findMany({
        where: {
          key: {
            in: ["support_whatsapp_channel_enabled", "support_whatsapp_channel_url"],
          },
        },
        select: { key: true, value: true },
      }),
    ]);

  const waSettingMap = new Map(whatsappSettings.map((s) => [s.key, s.value]));
  const waChannelEnabled = waSettingMap.get("support_whatsapp_channel_enabled") !== "false";
  const rawWaUrl = (waSettingMap.get("support_whatsapp_channel_url") ?? "").trim();
  const whatsappChannelUrl =
    waChannelEnabled && /^https?:\/\//i.test(rawWaUrl) ? rawWaUrl : null;

  const publicPackages: PublicBundlePackage[] = rawPackages
    .map((p) => {
      const resolved = resolveGuestPackagePricing(p, guestPriceMap);
      if (resolved.hidden || resolved.priceGHS <= 0) return null;
      const key = normalizeNetworkKey(p.network);
      const available = netAvailability[key] !== false;
      return {
        id: p.id,
        network: p.network,
        name: p.name,
        gbAmount: p.gbAmount,
        description: p.description,
        price: resolved.priceGHS,
        available,
        unavailableReason: available ? null : (netReasons[key] ?? null),
      };
    })
    .filter((p): p is PublicBundlePackage => p !== null);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] selection:bg-[#0B6E4F] selection:text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6]/90 dark:bg-[#0D1117]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 h-16 gap-3">
          <BrandLogo size="md" href="/" showTagline={false} />

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <InstallAppButton variant="header" />
            <Link
              href="/login"
              className="inline-flex items-center rounded-xl px-3 py-2 text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-3.5 sm:px-4 py-2 text-xs font-semibold text-white dark:text-[#042419] transition-colors"
            >
              <span>Open Account</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Centered Warm Alabaster Hero */}
        <section className="px-4 sm:px-6 pt-10 pb-8 sm:pt-16 sm:pb-12">
          <div className="mx-auto max-w-3xl text-center space-y-5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <a
                href="#buy-now"
                className="inline-flex items-center gap-2 rounded-full border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#E8F5F0] dark:bg-[#10B981]/15 px-4 py-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-[#34D399] hover:bg-[#D1FAE5] dark:hover:bg-[#10B981]/25 transition-colors"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Can&apos;t sign in? Buy now</span>
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8] leading-[1.08]">
              Fast data for everyone.
            </h1>

            <p className="mx-auto max-w-xl text-sm sm:text-lg text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
              Buy MTN, Telecel, or AirtelTigo data right away with no sign-up, or
              open an account for lower prices.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <a
                href="#buy-now"
                className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-7 text-sm font-semibold text-white dark:text-[#042419] shadow-xs transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Buy Data Now</span>
              </a>
              <Link
                href="/register"
                className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] px-7 text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors"
              >
                <span>Open Account</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Secondary Quick Actions */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              <a
                href="#track-order"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] px-4 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors"
              >
                <Search className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                <span>Track Order</span>
              </a>
              <InstallAppButton variant="hero" />
            </div>
          </div>
        </section>

        {/* Live Guest Buy Now Section */}
        <Suspense
          fallback={
            <div className="border-t border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] px-4 py-16 text-center text-sm text-[#5A6270]">
              Loading data plans...
            </div>
          }
        >
          <GuestBuyNow
            packages={publicPackages}
            feePercent={paymentCfg.feePercent}
            whatsappChannelUrl={whatsappChannelUrl}
            networkAvailability={{
              mtn: netAvailability.MTN !== false,
              telecel: netAvailability.TELECEL !== false,
              airteltigo: netAvailability.AIRTELTIGO !== false,
              airteltigoBigtime: netAvailability.AIRTELTIGO_BIGTIME !== false,
            }}
          />
        </Suspense>

        {/* Track Order Section */}
        <GuestTrackOrder />

        {/* 3-Step How It Works */}
        <section className="border-t border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-4 sm:px-6 py-12 sm:py-16">
          <div className="mx-auto max-w-5xl">
            <div className="text-center max-w-xl mx-auto mb-8 sm:mb-10">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                How it works
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#5A6270] dark:text-[#98A2B3]">
                Three simple steps to get your data.
              </p>
            </div>

            <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
              {STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-5 sm:p-6 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5F0] dark:bg-[#1D2530] text-[#0B6E4F] dark:text-[#10B981]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F2EFE9] dark:bg-[#1D2530] font-mono text-xs font-bold text-[#5A6270] dark:text-[#98A2B3]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#14181F] dark:text-[#F4F6F8]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Trust Strip */}
            <div className="mt-8 sm:mt-10 grid gap-4 sm:grid-cols-3 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-5">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0B6E4F] dark:text-[#10B981]" />
                <div>
                  <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                    Simple &amp; Clear
                  </p>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                    See your full price before paying.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-5 w-5 shrink-0 text-[#0B6E4F] dark:text-[#10B981]" />
                <div>
                  <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                    Safe Payments
                  </p>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                    Protected MoMo &amp; card checkout.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Store className="h-5 w-5 shrink-0 text-[#0B6E4F] dark:text-[#10B981]" />
                <div>
                  <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                    Your Own Shop
                  </p>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                    Sell data and earn on every order.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Official Brand Certification */}
        <BrandCertification />
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5A6270] dark:text-[#98A2B3]">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" href="/" showTagline={false} />
            <span>&copy; {new Date().getFullYear()} NimohDollar</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/about" className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors">
              About
            </Link>
            <Link href="/certificate" className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors">
              Certificate
            </Link>
            <Link href="/faq" className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors">
              Help
            </Link>
            <Link href="/terms" className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors">
              Privacy
            </Link>
            <Link href="/refund-policy" className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors">
              Refunds
            </Link>
          </div>
        </div>
      </footer>

      <InstallAppPopup />
    </div>
  );
}
