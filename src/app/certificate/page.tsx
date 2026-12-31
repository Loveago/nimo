import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, Award, CheckCircle2, Globe, ShieldCheck, Smartphone } from "lucide-react";
import { BrandLogo, BrandMark } from "@/components/brand-logo";
import { PrintCertificateButton } from "@/components/certificate/print-certificate-button";

export const metadata: Metadata = {
  title: "Official Certification — NimohDollar Digital Solutions",
  description:
    "Official digital service and brand authenticity certificate for NimohDollar Digital Solutions (nimohdollar.net).",
};

export default function CertificatePage() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] px-4 sm:px-6 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between gap-3 print:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] px-4 py-2 text-xs sm:text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>

          <PrintCertificateButton />
        </div>

        {/* Formal Certificate Frame */}
        <div className="relative rounded-3xl border-2 border-[#0B6E4F]/35 dark:border-[#10B981]/35 bg-[#FFFFFF] dark:bg-[#151B23] p-3 sm:p-5 shadow-lg">
          <div className="rounded-2xl border border-[#D97706]/40 dark:border-[#F59E0B]/35 bg-gradient-to-b from-[#FAF9F6] via-[#FFFFFF] to-[#FAF9F6] dark:from-[#0D1117] dark:via-[#151B23] dark:to-[#0D1117] px-6 py-8 sm:px-12 sm:py-12">
            {/* Header Crest & Title */}
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D97706]/35 bg-[#FEF3C7]/80 dark:bg-[#F59E0B]/15 px-4 py-1 text-xs font-bold uppercase tracking-widest text-[#92400E] dark:text-[#FBBF24]">
                <Award className="h-3.5 w-3.5" />
                <span>Certificate of Digital Solutions</span>
              </div>

              <div className="pt-2">
                <BrandMark size="xl" />
              </div>

              <div className="space-y-1">
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                  NIMOHDOLLAR
                </h1>
                <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.25em] text-[#0B6E4F] dark:text-[#10B981]">
                  Digital Solutions
                </p>
              </div>

              <div className="h-px w-32 bg-gradient-to-r from-transparent via-[#D97706]/60 to-transparent" />

              <p className="max-w-2xl text-sm sm:text-base text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
                This certifies that <strong className="text-[#14181F] dark:text-[#F4F6F8]">NimohDollar Digital Solutions</strong> is an authorized, active digital telecom and automated data distribution platform providing instant mobile data bundles, storefront commerce, and agent network services across Ghana.
              </p>
            </div>

            {/* Verification Details Grid */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">
                  <Globe className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                  <span>Official Domains</span>
                </div>
                <p className="font-mono text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  nimohdollar.net &bull; dollargh.net
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">
                  <Smartphone className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                  <span>Supported Telecom Networks</span>
                </div>
                <p className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  MTN &bull; Telecel &bull; AirtelTigo
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">
                  <ShieldCheck className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24]" />
                  <span>Payment &amp; Security</span>
                </div>
                <p className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  SSL Encrypted &bull; Paystack &amp; MoMo Verified
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">
                  <CheckCircle2 className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                  <span>Certificate Reference</span>
                </div>
                <p className="font-mono text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  ND-DS-2026-GH (Active)
                </p>
              </div>
            </div>

            {/* Footer Seal */}
            <div className="mt-10 pt-6 border-t border-[#E6E1D8] dark:border-[#2A3441] flex flex-col sm:flex-row items-center justify-between gap-4">
              <BrandLogo size="md" />
              <div className="flex items-center gap-2 rounded-xl border border-[#0B6E4F]/30 dark:border-[#10B981]/30 bg-[#E8F5F0] dark:bg-[#10B981]/15 px-4 py-2 text-xs font-bold text-[#0B6E4F] dark:text-[#34D399]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Verified Digital Solutions Provider</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
