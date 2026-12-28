import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "default" | "success" | "warning" | "danger" | "info" | "muted" | "brand";

const variants: Record<Variant, string> = {
  default:
    "bg-[#F2EFE9] text-[#14181F] border-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:border-[#2A3441]",
  success:
    "bg-[#0B6E4F]/10 text-[#0B6E4F] border-[#0B6E4F]/25 dark:text-[#34D399] dark:bg-[#10B981]/15 dark:border-[#10B981]/30",
  warning:
    "bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25 dark:text-[#FBBF24] dark:bg-[#F59E0B]/15 dark:border-[#F59E0B]/30",
  danger:
    "bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25 dark:text-[#F87171] dark:bg-[#EF4444]/15 dark:border-[#EF4444]/30",
  info:
    "bg-[#0284C7]/10 text-[#0369A1] border-[#0284C7]/25 dark:text-[#38BDF8] dark:bg-[#0EA5E9]/15 dark:border-[#0EA5E9]/30",
  muted:
    "bg-[#F2EFE9] text-[#5A6270] border-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3] dark:border-[#2A3441]",
  brand:
    "bg-[#0B6E4F]/10 text-[#0B6E4F] border-[#0B6E4F]/25 dark:text-[#34D399] dark:bg-[#10B981]/15 dark:border-[#10B981]/30",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: Variant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors",
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
