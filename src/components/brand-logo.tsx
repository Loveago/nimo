"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export interface BrandProps {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  showTagline?: boolean;
  href?: string;
  variant?: "default" | "dark" | "light";
  taglineClassName?: string;
}

/**
 * NimohDollar Geometric Crest
 * Rounded emerald emblem with clean N-pulse path and warm amber spark dot.
 */
export function BrandMark({
  className,
  size = "md",
  variant = "default",
}: {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  variant?: "default" | "dark" | "light";
}) {
  const sizeMap = {
    xs: "h-6 w-6",
    sm: "h-8 w-8 sm:h-9 sm:w-9",
    md: "h-9 w-9 sm:h-10 sm:w-10",
    lg: "h-11 w-11 sm:h-12 sm:w-12",
    xl: "h-14 w-14 sm:h-16 sm:w-16",
  };

  const sizePixels = {
    xs: 24,
    sm: 34,
    md: 38,
    lg: 46,
    xl: 60,
  };

  const px = sizePixels[size];

  const bgFillClass =
    variant === "dark"
      ? "fill-[#10B981]"
      : variant === "light"
      ? "fill-[#0B6E4F]"
      : "fill-[#0B6E4F] dark:fill-[#10B981]";

  const sparkFillClass =
    variant === "dark"
      ? "fill-[#FBBF24]"
      : variant === "light"
      ? "fill-[#F59E0B]"
      : "fill-[#F59E0B] dark:fill-[#FBBF24]";

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center transition-transform hover:scale-105 active:scale-95",
        sizeMap[size],
        className
      )}
      style={{ width: px, height: px, maxWidth: "100%" }}
      aria-label="NimohDollar"
    >
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        width={px}
        height={px}
        style={{ width: px, height: px, maxWidth: "100%" }}
      >
        <rect x="8" y="8" width="84" height="84" rx="24" className={bgFillClass} />
        <path
          d="M 30 70 L 30 32 L 54 66 L 54 32"
          stroke="#FFFFFF"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="72" cy="34" r="8" className={sparkFillClass} />
        <path
          d="M 72 52 L 72 70"
          stroke="#FFFFFF"
          strokeWidth="10"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

/**
 * Full Horizontal Brand Logo (NimohDollar Crest + "NimohDollar" + "Fast & Simple Data")
 */
export function BrandLogo({
  className,
  size = "md",
  showTagline = true,
  href,
  variant = "default",
  taglineClassName,
}: BrandProps) {
  const textSize =
    size === "xl"
      ? "text-2xl sm:text-3xl"
      : size === "lg"
      ? "text-xl sm:text-2xl"
      : size === "md"
      ? "text-lg sm:text-xl"
      : size === "xs"
      ? "text-xs sm:text-sm"
      : "text-lg sm:text-xl";

  const taglineSize =
    size === "xl"
      ? "text-[11px]"
      : size === "lg"
      ? "text-[10px]"
      : size === "md"
      ? "text-[9.5px]"
      : size === "xs"
      ? "text-[7px]"
      : "text-[8px] sm:text-[9px]";

  const primaryWordClass =
    variant === "dark"
      ? "text-[#F4F6F8]"
      : variant === "light"
      ? "text-[#14181F]"
      : "text-[#14181F] dark:text-[#F4F6F8]";

  const accentWordClass =
    variant === "dark"
      ? "text-[#10B981]"
      : variant === "light"
      ? "text-[#0B6E4F]"
      : "text-[#0B6E4F] dark:text-[#10B981]";

  const taglineColorClass =
    variant === "dark"
      ? "text-[#98A2B3]"
      : variant === "light"
      ? "text-[#5A6270]"
      : "text-[#5A6270] dark:text-[#98A2B3]";

  const content = (
    <div
      className={cn(
        "inline-flex shrink-0 items-center gap-2.5 select-none",
        className
      )}
    >
      <BrandMark size={size} variant={variant} />
      <div className="flex flex-col justify-center min-w-0">
        <div className="flex items-center leading-none">
          <span className={cn("font-display font-extrabold tracking-tight", primaryWordClass, textSize)}>
            Nimoh
          </span>
          <span className={cn("font-display font-extrabold tracking-tight", accentWordClass, textSize)}>
            Dollar
          </span>
        </div>
        {showTagline && (
          <span
            className={cn(
              "mt-0.5 font-semibold tracking-wide block truncate max-w-[140px] xs:max-w-[170px] sm:max-w-none leading-none",
              taglineColorClass,
              taglineSize,
              taglineClassName
            )}
          >
            Fast &amp; Simple Data
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="inline-flex transition-transform hover:scale-[1.01] active:scale-[0.99]">
        {content}
      </Link>
    );
  }

  return content;
}
