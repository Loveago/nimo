import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { AuthThemeToggle } from "@/components/auth/auth-theme-toggle";
import { ShieldCheck, CheckCircle2, Zap, Store, Wallet } from "lucide-react";

const NETWORK_STATUS = [
  {
    name: "MTN",
    note: "Non-expiry data",
    status: "Online",
    dotClass: "bg-[#D97706]",
  },
  {
    name: "Telecel",
    note: "Fast bundles",
    status: "Online",
    dotClass: "bg-rose-400",
  },
  {
    name: "AT",
    note: "iShare & BigTime",
    status: "Online",
    dotClass: "bg-[#10B981]",
  },
];

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] flex flex-col selection:bg-[#0B6E4F] selection:text-white">
      <div className="flex-1 grid lg:grid-cols-2">
        {/* Left Panel: NimohDollar Brand + Centered Auth Card */}
        <div className="flex flex-col justify-between p-5 sm:p-8 lg:p-12">
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-2">
            <BrandLogo size="sm" href="/" showTagline={false} />
            <div className="flex items-center gap-2 shrink-0">
              <AuthThemeToggle />
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] px-3 py-1 text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
                Online
              </span>
            </div>
          </div>

          {/* Centered Form Card */}
          <div className="my-auto mx-auto w-full max-w-[420px] py-8">
            <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-6 sm:p-8">
              <div className="mb-6">
                <h2 className="font-display text-xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-1 text-xs text-[#5A6270] dark:text-[#98A2B3]">
                    {subtitle}
                  </p>
                )}
              </div>

              {children}
            </div>
          </div>

          {/* Footer Bar */}
          <footer className="pt-4 border-t border-[#E6E1D8] dark:border-[#2A3441] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              NimohDollar
            </span>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/about"
                className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
              >
                About Us
              </Link>
              <Link
                href="/faq"
                className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
              >
                FAQs
              </Link>
              <Link
                href="/reviews"
                className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
              >
                Reviews
              </Link>
              <Link
                href="/terms"
                className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
              >
                Terms
              </Link>
              <Link
                href="/refund-policy"
                className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
              >
                Refund Policy
              </Link>
              <Link
                href="/privacy"
                className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
              >
                Privacy
              </Link>
              <Link
                href="/store"
                className="hover:text-[#14181F] dark:hover:text-[#F4F6F8] transition-colors"
              >
                Shops
              </Link>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                Paystack Secured
              </span>
            </div>
          </footer>
        </div>

        {/* Right Panel: NimohDollar Emerald Showcase */}
        <div className="relative hidden lg:flex flex-col justify-between border-l border-[#08563D] dark:border-[#2A3441] bg-[#0B6E4F] dark:bg-[#151B23] text-white p-10 xl:p-14 overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 82% 16%, rgba(251, 191, 36, 0.16), transparent 44%), radial-gradient(circle at 18% 85%, rgba(16, 185, 129, 0.18), transparent 46%)",
            }}
          />

          {/* Top Badge */}
          <div className="relative z-10 flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]" />
              Simple Data &amp; Airtime
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90">
              <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" />
              Paystack Verified
            </span>
          </div>

          {/* Center Content */}
          <div className="relative z-10 my-auto max-w-lg space-y-7 py-8">
            <div className="space-y-3">
              <h1 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-white leading-[1.15]">
                Fast data for everyone.
              </h1>
              <p className="text-sm text-white/85 leading-relaxed">
                Buy affordable MTN, Telecel, and AT bundles for yourself, send
                to friends, or run your own online shop.
              </p>
            </div>

            {/* Network Status Card */}
            <div className="rounded-2xl border border-white/15 bg-black/15 dark:bg-[#0D1117]/70 p-5">
              <div className="flex items-center justify-between border-b border-white/15 pb-3.5">
                <span className="font-display text-xs font-semibold text-white">
                  Networks
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/20 border border-[#6EE7B7]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#A7F3D0]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                  All Working
                </span>
              </div>

              <div className="divide-y divide-white/10">
                {NETWORK_STATUS.map((net) => (
                  <div
                    key={net.name}
                    className="flex items-center justify-between py-3 first:pt-3.5 last:pb-0.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2 w-2 rounded-full ${net.dotClass}`} />
                      <span className="text-xs font-semibold text-white">
                        {net.name}
                      </span>
                      <span className="text-[11px] text-white/70">
                        · {net.note}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-[#A7F3D0]">
                      {net.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Simple Benefits */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/15 bg-white/10 dark:bg-[#0D1117]/50 p-3.5 space-y-1.5">
                <Zap className="h-4 w-4 text-[#FBBF24]" />
                <p className="text-xs font-semibold text-white">Fast Delivery</p>
                <p className="text-[11px] text-white/75">Arrives in minutes.</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 dark:bg-[#0D1117]/50 p-3.5 space-y-1.5">
                <Wallet className="h-4 w-4 text-[#6EE7B7]" />
                <p className="text-xs font-semibold text-white">Easy MoMo</p>
                <p className="text-[11px] text-white/75">Top up anytime.</p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 dark:bg-[#0D1117]/50 p-3.5 space-y-1.5">
                <Store className="h-4 w-4 text-[#FBBF24]" />
                <p className="text-xs font-semibold text-white">My Shop</p>
                <p className="text-[11px] text-white/75">Sell and earn.</p>
              </div>
            </div>
          </div>

          {/* Bottom Note */}
          <div className="relative z-10 flex items-center justify-between text-xs text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
              NimohDollar Ghana
            </span>
            <span className="font-mono tabular-nums">GHS · Mobile Money</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AuthFooterLink({
  href,
  prompt,
  cta,
}: {
  href: string;
  prompt: string;
  cta: string;
}) {
  return (
    <p className="mt-6 border-t border-[#E6E1D8] dark:border-[#2A3441] pt-4 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
      {prompt}{" "}
      <Link
        href={href}
        className="font-semibold text-[#0B6E4F] hover:text-[#08563D] dark:text-[#10B981] dark:hover:text-[#34D399] underline-offset-4 hover:underline transition-colors"
      >
        {cta}
      </Link>
    </p>
  );
}
