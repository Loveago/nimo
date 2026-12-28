"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import {
  FileText,
  ShieldCheck,
  RotateCcw,
  Printer,
  ChevronRight,
  Mail,
  Phone,
  Clock,
  ArrowRight,
  ArrowLeft,
  Store,
  Info,
  HelpCircle,
  Star,
} from "lucide-react";

interface LegalPageShellProps {
  currentSlug: "about" | "faq" | "reviews" | "terms" | "refund-policy" | "privacy";
  title: string;
  badge: string;
  lastUpdated: string;
  description: string;
  supportEmail?: string;
  supportPhone?: string;
  whatsappDigits?: string | null;
  children: React.ReactNode;
}

const LEGAL_TABS = [
  {
    slug: "about" as const,
    href: "/about",
    label: "About Us",
    icon: Info,
  },
  {
    slug: "faq" as const,
    href: "/faq",
    label: "FAQs",
    icon: HelpCircle,
  },
  {
    slug: "reviews" as const,
    href: "/reviews",
    label: "Reviews",
    icon: Star,
  },
  {
    slug: "terms" as const,
    href: "/terms",
    label: "Terms of Service",
    icon: FileText,
  },
  {
    slug: "refund-policy" as const,
    href: "/refund-policy",
    label: "Refund Policy",
    icon: RotateCcw,
  },
  {
    slug: "privacy" as const,
    href: "/privacy",
    label: "Privacy Policy",
    icon: ShieldCheck,
  },
];

function OriginStorefrontHeader() {
  const searchParams = useSearchParams();
  const fromSlug = searchParams?.get("from");
  const storeName = searchParams?.get("name");

  if (!fromSlug) {
    return (
      <Link
        href="/store"
        className="rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530] transition-colors"
      >
        Browse Shops
      </Link>
    );
  }

  const returnUrl = `/${fromSlug}`;

  return (
    <Link
      href={returnUrl}
      className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B6E4F]/30 bg-[#0B6E4F]/10 px-3.5 py-1.5 text-xs font-semibold text-[#0B6E4F] hover:bg-[#0B6E4F]/15 dark:text-[#10B981] dark:border-[#10B981]/30 dark:bg-[#10B981]/10 transition-colors"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>Back to {storeName || fromSlug}</span>
    </Link>
  );
}

function OriginStorefrontBanner() {
  const searchParams = useSearchParams();
  const fromSlug = searchParams?.get("from");
  const storeName = searchParams?.get("name");

  if (!fromSlug) return null;
  const returnUrl = `/${fromSlug}`;

  return (
    <div className="border-b border-[#0B6E4F]/20 bg-[#0B6E4F]/5 px-4 py-2.5 text-xs text-[#14181F] dark:border-[#10B981]/20 dark:bg-[#10B981]/10 dark:text-[#F4F6F8]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Store className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
          <span>
            Viewing terms for <strong>{storeName || fromSlug}</strong> shop.
          </span>
        </div>
        <Link
          href={returnUrl}
          className="inline-flex items-center gap-1 font-semibold text-[#0B6E4F] hover:underline dark:text-[#10B981] shrink-0"
        >
          <span>Back to Shop</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function OriginStorefrontTabs({ currentSlug }: { currentSlug: "about" | "faq" | "reviews" | "terms" | "refund-policy" | "privacy" }) {
  const searchParams = useSearchParams();
  const fromSlug = searchParams?.get("from");
  const storeName = searchParams?.get("name");

  const querySuffix = fromSlug
    ? `?from=${encodeURIComponent(fromSlug)}${storeName ? `&name=${encodeURIComponent(storeName)}` : ""}`
    : "";

  return (
    <div className="border-t border-[#E6E1D8] bg-[#F2EFE9]/70 dark:border-[#2A3441] dark:bg-[#0D1117]/70">
      <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8 no-scrollbar">
        {LEGAL_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentSlug === tab.slug;
          return (
            <Link
              key={tab.slug}
              href={`${tab.href}${querySuffix}`}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-[#0B6E4F]/10 text-[#0B6E4F] ring-1 ring-[#0B6E4F]/25 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:ring-[#10B981]/30"
                  : "text-[#5A6270] hover:bg-[#E6E1D8]/60 hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8]"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function OriginStorefrontCtaCard() {
  const searchParams = useSearchParams();
  const fromSlug = searchParams?.get("from");
  const storeName = searchParams?.get("name");

  if (!fromSlug) return null;
  const returnUrl = `/${fromSlug}`;

  return (
    <div className="mt-8 rounded-2xl border border-[#0B6E4F]/25 bg-[#FFFFFF] p-6 sm:p-8 text-center space-y-3 dark:border-[#10B981]/25 dark:bg-[#151B23]">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/25">
        <Store className="h-6 w-6" />
      </div>
      <div>
        <h3 className="font-display text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
          Ready to buy from {storeName || fromSlug}?
        </h3>
        <p className="mt-1 text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3] max-w-md mx-auto">
          Go back to the shop anytime to pick your data plan and pay with MoMo.
        </p>
      </div>
      <div className="pt-2 flex justify-center">
        <Link
          href={returnUrl}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B6E4F] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {storeName || fromSlug}</span>
        </Link>
      </div>
    </div>
  );
}

export function LegalPageShell({
  currentSlug,
  title,
  badge,
  lastUpdated,
  description,
  supportEmail = "support@nimohdollar.net",
  supportPhone = "",
  whatsappDigits = null,
  children,
}: LegalPageShellProps) {
  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#14181F] dark:bg-[#0D1117] dark:text-[#F4F6F8] flex flex-col justify-between selection:bg-[#0B6E4F] selection:text-white">
      {/* Top Header Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#E6E1D8] bg-[#FAF9F6]/95 backdrop-blur-md dark:border-[#2A3441] dark:bg-[#0D1117]/95 print:hidden">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 group transition-transform hover:scale-[1.01] active:scale-[0.99]"
            >
              <BrandLogo size="sm" showTagline={false} />
            </Link>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-[#5A6270] dark:text-[#98A2B3]">
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                Info &amp; Policies
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={handlePrint}
              type="button"
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530] transition-colors"
              title="Print page"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            <Suspense fallback={null}>
              <OriginStorefrontHeader />
            </Suspense>
            <Link
              href="/login"
              className="rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] px-3 py-1.5 text-xs font-semibold text-[#14181F] hover:bg-[#E6E1D8] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:hover:bg-[#2A3441] transition-colors"
            >
              Log In
            </Link>
            <Link
              href="/register"
              className="hidden sm:inline-flex rounded-xl bg-[#0B6E4F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399] transition-colors"
            >
              Open Account
            </Link>
          </div>
        </div>

        {/* Policy Tab Switcher */}
        <Suspense fallback={null}>
          <OriginStorefrontTabs currentSlug={currentSlug} />
        </Suspense>
      </header>

      {/* Origin Storefront Banner if navigated from a storefront */}
      <Suspense fallback={null}>
        <OriginStorefrontBanner />
      </Suspense>

      {/* Hero Header */}
      <div className="relative z-10 border-b border-[#E6E1D8] bg-[#FFFFFF] px-4 py-10 sm:px-6 lg:px-8 dark:border-[#2A3441] dark:bg-[#151B23]">
        <div className="mx-auto max-w-4xl text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 mb-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0B6E4F]/25 bg-[#0B6E4F]/10 px-3 py-1 text-xs font-semibold text-[#0B6E4F] dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" />
              {badge}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E1D8] bg-[#F2EFE9] px-3 py-1 text-xs font-medium text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]">
              <Clock className="h-3 w-3 text-[#D97706] dark:text-[#F59E0B]" />
              {lastUpdated}
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold tracking-tight text-[#14181F] sm:text-4xl lg:text-5xl dark:text-[#F4F6F8]">
            {title}
          </h1>

          <p className="mt-3 text-sm sm:text-base text-[#5A6270] leading-relaxed max-w-3xl dark:text-[#98A2B3]">
            {description}
          </p>
        </div>
      </div>

      {/* Document Content */}
      <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-6 sm:p-10 dark:border-[#2A3441] dark:bg-[#151B23]">
          {children}
        </div>

        {/* Quick Contact & Escalation Box */}
        <div className="mt-8 rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-6 sm:p-8 dark:border-[#2A3441] dark:bg-[#151B23]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
                <span>Need help?</span>
              </h3>
              <p className="text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3]">
                Our support team is here every day from 5:00 AM to 11:59 PM GMT.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`mailto:${supportEmail}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399] transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>{supportEmail}</span>
              </a>
              {supportPhone ? (
                <a
                  href={whatsappDigits ? `https://wa.me/${whatsappDigits}` : `tel:${supportPhone}`}
                  target={whatsappDigits ? "_blank" : undefined}
                  rel={whatsappDigits ? "noopener noreferrer" : undefined}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] px-3.5 py-2 text-xs font-semibold text-[#14181F] hover:bg-[#E6E1D8] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:hover:bg-[#2A3441] transition-colors"
                >
                  <Phone className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                  <span className="font-mono">{supportPhone}</span>
                </a>
              ) : null}
            </div>
          </div>
        </div>

        {/* Return to Origin Storefront CTA Card */}
        <Suspense fallback={null}>
          <OriginStorefrontCtaCard />
        </Suspense>
      </main>

      {/* Global Footer */}
      <footer className="relative z-10 border-t border-[#E6E1D8] bg-[#FFFFFF] px-4 py-8 sm:px-6 lg:px-8 text-xs text-[#5A6270] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3] print:hidden">
        <div className="mx-auto max-w-7xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              NimohDollar © 2026
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 text-xs">
            <Link
              href="/terms"
              className={`hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors ${
                currentSlug === "terms" ? "font-semibold text-[#0B6E4F] dark:text-[#10B981]" : ""
              }`}
            >
              Terms of Service
            </Link>
            <span>·</span>
            <Link
              href="/refund-policy"
              className={`hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors ${
                currentSlug === "refund-policy" ? "font-semibold text-[#0B6E4F] dark:text-[#10B981]" : ""
              }`}
            >
              Refund Policy
            </Link>
            <span>·</span>
            <Link
              href="/privacy"
              className={`hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors ${
                currentSlug === "privacy" ? "font-semibold text-[#0B6E4F] dark:text-[#10B981]" : ""
              }`}
            >
              Privacy Policy
            </Link>
            <span>·</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#0B6E4F] dark:text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Paystack Secured
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
