"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function Dialog({ open, onClose, title, description, children, className }: DialogProps) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-hidden">
      <div
        className="fixed inset-0 bg-[#14181F]/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] shadow-lg dark:border-[#2A3441] dark:bg-[#151B23]",
          className
        )}
      >
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-[#E6E1D8] p-4 sm:p-5 dark:border-[#2A3441]">
          <div>
            {title && (
              <h2 className="font-display text-base font-semibold leading-none text-[#14181F] dark:text-[#F4F6F8]">{title}</h2>
            )}
            {description && (
              <p className="mt-1.5 text-sm text-[#5A6270] dark:text-[#98A2B3]">
                {description}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-[#5A6270] hover:bg-[#F2EFE9] hover:text-[#14181F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8] dark:focus-visible:ring-[#10B981]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">{children}</div>
      </div>
    </div>
  );
}
