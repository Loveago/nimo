"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] flex flex-col justify-center items-center p-6 selection:bg-[#0B6E4F] selection:text-white">
      <div className="w-full max-w-md rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-8 text-center space-y-6">
        <div className="flex justify-center">
          <BrandLogo size="sm" showTagline={false} />
        </div>

        <div className="h-14 w-14 mx-auto rounded-xl bg-[#FEF3C7] dark:bg-[#F59E0B]/15 border border-[#D97706]/30 dark:border-[#F59E0B]/30 flex items-center justify-center text-[#D97706] dark:text-[#F59E0B]">
          <AlertTriangle className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h2 className="font-display text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
            Something went wrong
          </h2>
          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
            {error?.message || "We hit a small snag loading this page. Please try again."}
          </p>
          {error?.digest && (
            <p className="text-[10px] font-mono text-[#5A6270] dark:text-[#98A2B3]">
              Error ID: {error.digest}
            </p>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-5 py-2.5 text-xs font-semibold text-white dark:text-[#0D1117] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Try Again</span>
          </button>
          <Link
            href="/login"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] px-5 py-2.5 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#E6E1D8] dark:hover:bg-[#2A3441] transition-colors"
          >
            <Home className="h-3.5 w-3.5" />
            <span>Go to Log In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
