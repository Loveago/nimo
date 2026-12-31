"use client";

import React from "react";
import { Printer } from "lucide-react";

export function PrintCertificateButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-4 text-xs sm:text-sm font-semibold text-white dark:text-[#042419] transition-colors cursor-pointer print:hidden"
    >
      <Printer className="h-4 w-4" />
      <span>Print / Save PDF</span>
    </button>
  );
}
