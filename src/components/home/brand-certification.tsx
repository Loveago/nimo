import React from "react";
import Link from "next/link";
import { Award, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export function BrandCertification() {
  return (
    <section className="border-t border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] px-4 sm:px-6 py-10 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <div className="relative overflow-hidden rounded-2xl border border-[#D97706]/30 dark:border-[#F59E0B]/30 bg-gradient-to-br from-[#FAF9F6] via-[#FFFFFF] to-[#FEF3C7]/35 dark:from-[#0D1117] dark:via-[#151B23] dark:to-[#1D2530] p-6 sm:p-8 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D97706]/30 bg-[#FEF3C7]/80 dark:bg-[#F59E0B]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#92400E] dark:text-[#FBBF24]">
                <Award className="h-3.5 w-3.5" />
                <span>Official Brand Certification</span>
              </div>

              <div className="pt-0.5">
                <BrandLogo size="lg" />
              </div>

              <p className="text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
                Certified digital telecom &amp; automated data solutions platform operating on{" "}
                <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">nimohdollar.net</span> and{" "}
                <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">dollargh.net</span>.
                Verified for instant MTN, Telecel, and AirtelTigo bundle delivery with encrypted Paystack &amp; MoMo checkout.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                  <span>Certificate ID: ND-DS-2026-GH</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24]" />
                  <span>Paystack &amp; SSL Verified</span>
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end gap-3 shrink-0">
              <Link
                href="/certificate"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-5 text-xs sm:text-sm font-semibold text-white dark:text-[#042419] shadow-xs transition-colors"
              >
                <Award className="h-4 w-4" />
                <span>View Official Certificate</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="text-[11px] font-mono text-[#5A6270] dark:text-[#98A2B3]">
                Active &bull; Verified Status
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
