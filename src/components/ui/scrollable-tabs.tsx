"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ScrollableTabItem<T extends string = string> {
  key: T;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  badgeCls?: string;
}

export function ScrollableTabs<T extends string = string>({
  tabs,
  activeTab,
  onChange,
  className,
  variant = "pill",
}: {
  tabs: ScrollableTabItem<T>[];
  activeTab: T;
  onChange: (key: T) => void;
  className?: string;
  variant?: "pill" | "subtle";
}) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  const checkScroll = React.useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const canLeft = el.scrollLeft > 6;
    const canRight = el.scrollLeft < el.scrollWidth - el.clientWidth - 6;
    setCanScrollLeft(canLeft);
    setCanScrollRight(canRight);
  }, []);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    checkScroll();

    const ro = new ResizeObserver(() => checkScroll());
    ro.observe(el);

    return () => ro.disconnect();
  }, [checkScroll, tabs]);

  // Center active tab automatically whenever activeTab changes
  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const activeEl = el.querySelector<HTMLElement>('[data-active="true"]');
    if (activeEl) {
      activeEl.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
    // Give animation time to finish before rechecking scroll bounds
    const timer = setTimeout(checkScroll, 350);
    return () => clearTimeout(timer);
  }, [activeTab, checkScroll]);

  // Translate vertical wheel scroll to horizontal scroll when hovering over the bar
  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    if (el.scrollWidth > el.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      el.scrollLeft += e.deltaY;
      checkScroll();
    }
  };

  const scroll = (direction: "left" | "right") => {
    const el = containerRef.current;
    if (!el) return;
    const distance = Math.max(180, el.clientWidth * 0.6);
    el.scrollBy({ left: direction === "left" ? -distance : distance, behavior: "smooth" });
    setTimeout(checkScroll, 250);
  };

  return (
    <div className={cn("relative flex w-full min-w-0 max-w-full items-center", className)}>
      {/* Left scroll chevron with gradient fade */}
      {canScrollLeft && (
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 z-20 flex items-center pr-4 bg-gradient-to-r from-[#FAF9F6] via-[#FAF9F6]/95 to-transparent dark:from-[#0D1117] dark:via-[#0D1117]/95 dark:to-transparent">
          <button
            type="button"
            onClick={() => scroll("left")}
            aria-label="Scroll options left"
            className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#E6E1D8] bg-[#FFFFFF] text-[#14181F] shadow-sm transition-all hover:bg-[#F2EFE9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] active:scale-90 dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530] dark:focus-visible:ring-[#10B981]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Horizontal tabs scrollable track */}
      <div
        ref={containerRef}
        onScroll={checkScroll}
        onWheel={onWheel}
        className="no-scrollbar flex w-full min-w-0 flex-1 items-center gap-1.5 overflow-x-auto scroll-smooth py-1.5 px-0.5 touch-pan-x"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              data-active={active}
              onClick={() => onChange(tab.key)}
              className={cn(
                "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] dark:focus-visible:ring-[#10B981] active:scale-95 cursor-pointer",
                active
                  ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117] font-bold"
                  : variant === "pill"
                  ? "bg-[#F2EFE9] text-[#5A6270] hover:bg-[#E6E1D8] hover:text-[#14181F] dark:bg-[#151B23] dark:border dark:border-[#2A3441] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8]"
                  : "border border-[#E6E1D8] bg-[#FFFFFF] text-[#5A6270] hover:border-[#0B6E4F]/50 hover:text-[#14181F] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3] dark:hover:border-[#10B981]/50 dark:hover:text-[#F4F6F8]"
              )}
            >
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                    tab.badgeCls || (active ? "bg-white/20 text-white dark:bg-[#0D1117]/15 dark:text-[#0D1117] font-bold" : "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]")
                  )}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Right scroll chevron with gradient fade */}
      {canScrollRight && (
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 z-20 flex items-center pl-4 bg-gradient-to-l from-[#FAF9F6] via-[#FAF9F6]/95 to-transparent dark:from-[#0D1117] dark:via-[#0D1117]/95 dark:to-transparent">
          <button
            type="button"
            onClick={() => scroll("right")}
            aria-label="Scroll options right"
            className="pointer-events-auto flex h-7 w-7 items-center justify-center rounded-full border border-[#E6E1D8] bg-[#FFFFFF] text-[#14181F] shadow-sm transition-all hover:bg-[#F2EFE9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] active:scale-90 dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530] dark:focus-visible:ring-[#10B981]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

