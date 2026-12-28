import { BrandLogo } from "@/components/brand-logo";
import { Wrench } from "lucide-react";

export default function MaintenancePage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] dark:bg-[#0D1117] p-6 text-center text-[#14181F] dark:text-[#F4F6F8] selection:bg-[#0B6E4F] selection:text-white">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-8 space-y-6">
        <div className="flex justify-center">
          <BrandLogo size="sm" showTagline={false} />
        </div>

        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#0B6E4F]/20 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981]">
          <Wrench className="h-6 w-6" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
            We&apos;ll be right back
          </h1>
          <p className="text-sm text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
            NimohDollar is getting a quick update right now. Please check back in a
            few minutes.
          </p>
        </div>

        <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#2A3441] flex items-center justify-center gap-2 text-xs text-[#5A6270] dark:text-[#98A2B3]">
          <span className="h-2 w-2 rounded-full bg-[#D97706] dark:bg-[#F59E0B]" />
          <span>NimohDollar Support</span>
        </div>
      </div>
    </div>
  );
}
