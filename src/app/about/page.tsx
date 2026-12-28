import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/legal/legal-page-shell";
import { getSiteContactInfo } from "@/lib/site-contact";
import {
  Zap,
  Layers,
  Store,
  Share2,
  ShieldCheck,
  Code2,
  Wallet,
  Phone,
  Mail,
  Clock,
  MapPin,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Us — NimohDollar",
  description:
    "Learn about NimohDollar — simple, fast mobile data bundles, online shops, and easy MoMo payments in Ghana.",
};

const SERVICES = [
  {
    icon: Zap,
    title: "Fast Data Bundles",
    desc: "Buy non-expiry and regular data plans for MTN, Telecel, AirtelTigo iShare, and AT Big Time.",
  },
  {
    icon: Layers,
    title: "Send to Many",
    desc: "Upload a spreadsheet or paste phone numbers to send data to a whole group at once.",
  },
  {
    icon: Store,
    title: "My Shop",
    desc: "Open your own online data shop, set your own prices, and receive MoMo payments through Paystack.",
  },
  {
    icon: Share2,
    title: "Invite & Earn",
    desc: "Invite friends or sub-agents with your link and earn a share on their orders.",
  },
  {
    icon: ShieldCheck,
    title: "Check MTN & AFA Sign Up",
    desc: "Check MTN numbers before sending and register for MTN AFA plans right from your account.",
  },
  {
    icon: Code2,
    title: "Developer API",
    desc: "Connect your own app or bot to buy data, check balances, and get order updates automatically.",
  },
];

export default async function AboutPage() {
  const contact = await getSiteContactInfo();

  return (
    <LegalPageShell
      currentSlug="about"
      title="About NimohDollar"
      badge="Who We Are"
      lastUpdated="Updated: December 2026"
      description="NimohDollar makes buying and selling mobile data in Ghana simple, fast, and fair for everyone."
      supportEmail={contact.email}
      supportPhone={contact.phone}
      whatsappDigits={contact.whatsappDigits}
    >
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#14181F] dark:text-[#F4F6F8]">
          What we do
        </h2>
        <p className="text-sm leading-relaxed text-[#5A6270] dark:text-[#98A2B3]">
          NimohDollar helps everyday buyers, small businesses, and sellers get data on
          Ghana&apos;s major networks without stress. We pair safe{" "}
          <strong>Paystack</strong> payments with a clear wallet, live order
          updates, and helpful local support.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          {[
            { label: "Networks", value: "MTN · Telecel · AT" },
            { label: "Payments", value: "Paystack & MoMo" },
            { label: "Support", value: "24/7 Local Help" },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-4"
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                {item.label}
              </div>
              <div className="mt-1 text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[#14181F] dark:text-[#F4F6F8]">
          What you can do on NimohDollar
        </h2>
        <p className="text-sm text-[#5A6270] dark:text-[#98A2B3]">
          Everything you need to buy data for yourself or run your own data
          business:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {SERVICES.map((svc) => {
            const Icon = svc.icon;
            return (
              <div
                key={svc.title}
                className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-4 space-y-2"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981]">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    {svc.title}
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-[#5A6270] dark:text-[#98A2B3]">
                  {svc.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#14181F] dark:text-[#F4F6F8]">
          Why people choose NimohDollar
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-[#5A6270] dark:text-[#98A2B3]">
          {[
            "Clear prices with live order tracking",
            "Instant wallet top-ups with MoMo or card",
            "Number check to help avoid wrong sends",
            "Fair refund policy if an order fails",
            "Safe SMS and email login protection",
            "Friendly local support when you need help",
          ].map((point) => (
            <li key={point} className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-[#10B981] mt-0.5" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
          <Wallet className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
          <span>Talk to us</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#5A6270] dark:text-[#98A2B3]">
          {contact.phone ? (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
              <span>{contact.phone}</span>
            </div>
          ) : null}
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
            <span>{contact.email}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
            <span>Accra, Ghana</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
            <span>Open every day (24/7)</span>
          </div>
        </div>
        <div className="pt-2 flex flex-wrap gap-2">
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-4 py-2 text-xs font-semibold text-white dark:text-[#0D1117] transition-colors"
          >
            <span>Open Account</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/store"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] px-4 py-2 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] transition-colors"
          >
            <span>Browse Shops</span>
          </Link>
        </div>
      </section>
    </LegalPageShell>
  );
}
