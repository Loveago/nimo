import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { TrackForm } from "./track-form";
import { ArrowLeft, Clock, ShieldCheck, Zap, HelpCircle } from "lucide-react";
import { storeHref } from "@/components/store/brands";

export const dynamic = "force-dynamic";

export default async function TrackPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const storefront = await prisma.storefront.findUnique({
    where: { slug },
    select: { name: true, status: true },
  });
  const enabled = storefront?.status === "ENABLED";

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      {/* Breadcrumb Navigation */}
      <div className="py-4 text-xs font-mono">
        <Link
          href={storeHref(slug)}
          className="inline-flex items-center gap-1.5 font-semibold text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
          Back to {storefront?.name || "Shop"}
        </Link>
      </div>

      {/* Hero Tracking Header */}
      <div className="text-center pt-4 pb-8 space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/10 px-3.5 py-1 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
          <Clock className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
          Order Lookup
        </div>
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
          Track Your Data Order
        </h1>
        <p className="mx-auto max-w-lg text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3]">
          Check your order status with your phone number, order ID, or payment reference.
        </p>
      </div>

      {/* Main Terminal Frame */}
      {enabled ? (
        <div className="relative overflow-hidden rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6 sm:p-8 shadow-xs">
          <TrackForm slug={slug} />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-12 text-center text-sm text-[#5A6270] dark:text-[#98A2B3]">
          This shop is not taking orders right now.
        </div>
      )}

      {/* USSD Network Verification Guidelines */}
      <div className="mt-6 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <HelpCircle className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#14181F] dark:text-[#F4F6F8]">
            How to check your data balance
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] p-3.5">
            <span className="font-bold text-[#D97706] dark:text-[#F59E0B] block mb-1">MTN Ghana</span>
            <span className="text-[#5A6270] dark:text-[#98A2B3]">Dial <code className="font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8] bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] px-1.5 py-0.5 rounded">*124#</code> to check your data balance.</span>
          </div>
          <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] p-3.5">
            <span className="font-bold text-rose-600 dark:text-rose-400 block mb-1">Telecel Ghana</span>
            <span className="text-[#5A6270] dark:text-[#98A2B3]">Dial <code className="font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8] bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] px-1.5 py-0.5 rounded">*126#</code> or open the Telecel Play app.</span>
          </div>
          <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] p-3.5">
            <span className="font-bold text-[#0B6E4F] dark:text-[#10B981] block mb-1">AT Ghana</span>
            <span className="text-[#5A6270] dark:text-[#98A2B3]">Dial <code className="font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8] bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] px-1.5 py-0.5 rounded">*504#</code> to check your data balance.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
