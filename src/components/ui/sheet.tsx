"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

/** Right-side drawer panel, styled consistently with the Dialog primitive. */
export function Sheet({ open, onClose, title, description, children, footer, className }: SheetProps) {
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
    <div className="fixed inset-0 z-50">
      <div
        className="fixed inset-0 bg-[#14181F]/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "fixed inset-y-0 right-0 z-10 flex w-full max-w-2xl flex-col border-l border-[#E6E1D8] bg-[#FFFFFF] shadow-lg dark:border-[#2A3441] dark:bg-[#151B23]",
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E6E1D8] p-5 dark:border-[#2A3441]">
          <div className="min-w-0">
            {title && <h2 className="font-display text-base font-semibold leading-none text-[#14181F] dark:text-[#F4F6F8]">{title}</h2>}
            {description && (
              <p className="mt-1.5 text-sm text-[#5A6270] dark:text-[#98A2B3]">{description}</p>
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
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && (
          <div className="border-t border-[#E6E1D8] p-4 dark:border-[#2A3441]">{footer}</div>
        )}
      </div>
    </div>
  );
}