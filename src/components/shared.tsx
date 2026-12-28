import * as React from "react";
import { cn } from "@/lib/utils";

export function StatCard({
  title,
  value,
  hint,
  icon: Icon,
  className,
}: {
  title: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-[#E6E1D8] bg-white p-5 transition-colors hover:border-[#D4CEC3] dark:border-[#2A3441] dark:bg-[#151B23] dark:hover:border-[#3A4656]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3]">
            {title}
          </p>
          <div className="mt-1.5 break-all font-mono text-2xl sm:text-3xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8] tabular-nums">
            {value}
          </div>
          {hint && (
            <div className="mt-2.5 flex items-center text-xs font-medium text-[#5A6270] dark:text-[#98A2B3]">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F2EFE9] px-2.5 py-0.5 text-[11px] font-medium text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                {hint}
              </span>
            </div>
          )}
        </div>
        {Icon && (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center rounded-2xl border border-dashed border-[#E6E1D8] bg-[#FAF9F6] p-6 dark:border-[#2A3441] dark:bg-[#151B23]/60">
      {Icon && (
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#E6E1D8] bg-[#F2EFE9] text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]">
          <Icon className="h-6 w-6" />
        </div>
      )}
      <p className="font-display text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">{title}</p>
      {description && (
        <p className="max-w-sm text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent",
        className
      )}
      role="status"
      aria-label="Loading"
    />
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 pb-1">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-xs sm:text-sm font-medium text-[#5A6270] dark:text-[#98A2B3]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2.5 flex-wrap">{actions}</div>}
    </div>
  );
}
