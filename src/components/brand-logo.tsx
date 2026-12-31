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
 * NimohDollar Digital Solutions Crest
 * Inspired by the 5 ascending connected screens & intertwined gold network nodes,
 * styled in NimohDollar's emerald, charcoal, crimson accent, and gold palette.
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
      ? "fill-[#0F172A]"
      : variant === "light"
      ? "fill-[#111827]"
      : "fill-[#111827] dark:fill-[#0B1120]";

  const borderStrokeClass =
    variant === "dark"
      ? "stroke-[#10B981]/50"
      : variant === "light"
      ? "stroke-[#0B6E4F]/40"
      : "stroke-[#0B6E4F]/40 dark:stroke-[#10B981]/50";

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center transition-transform hover:scale-105 active:scale-95",
        sizeMap[size],
        className
      )}
      style={{ width: px, height: px, maxWidth: "100%" }}
      aria-label="NimohDollar Digital Solutions"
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
        {/* Dark Emerald-Slate Emblem Backdrop */}
        <rect
          x="4"
          y="4"
          width="92"
          height="92"
          rx="22"
          className={cn(bgFillClass, borderStrokeClass)}
          strokeWidth="2.5"
        />

        {/* Intertwined Gold Network Connection Paths */}
        <path
          d="M 22 57 C 32 57, 40 49, 44 43"
          stroke="#F59E0B"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M 41 72 C 44 60, 50 48, 50 38"
          stroke="#FBBF24"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M 60 72 C 56 60, 48 51, 39 46"
          stroke="#F59E0B"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M 78 58 C 68 58, 60 51, 56 46"
          stroke="#FBBF24"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
        <path
          d="M 38 56 C 46 53, 54 53, 62 56"
          stroke="#D97706"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Gold Network Nodes */}
        <circle cx="50" cy="36" r="4.2" fill="#FBBF24" />
        <circle cx="38" cy="46" r="3.6" fill="#F59E0B" />
        <circle cx="62" cy="46" r="3.6" fill="#FBBF24" />
        <circle cx="40" cy="74" r="4.6" fill="#F59E0B" />
        <circle cx="60" cy="74" r="4.6" fill="#FBBF24" />

        {/* 5 Ascending Angled Display Screens */}
        {/* 1. Far Left Screen */}
        <polygon
          points="14,45 27,40 27,54 14,58"
          fill="#E5E7EB"
          stroke="#0B6E4F"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* 2. Mid Left Screen */}
        <polygon
          points="29,33 42,27 42,42 29,47"
          fill="#F3F4F6"
          stroke="#0B6E4F"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* 3. Top Center Crown Screen */}
        <polygon
          points="43,17 57,17 57,33 43,33"
          fill="#FFFFFF"
          stroke="#10B981"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* 4. Mid Right Crimson Highlight Screen */}
        <polygon
          points="58,27 71,33 71,47 58,42"
          fill="#EF4444"
          stroke="#FCA5A5"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* 5. Far Right Screen */}
        <polygon
          points="73,40 86,45 86,58 73,54"
          fill="#FFFFFF"
          stroke="#0B6E4F"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

/**
 * Full Horizontal Brand Logo (NimohDollar Crest + "NimohDollar" + "Digital Solutions")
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
              "mt-0.5 font-semibold uppercase tracking-[0.12em] block truncate max-w-[140px] xs:max-w-[170px] sm:max-w-none leading-none",
              taglineColorClass,
              taglineSize,
              taglineClassName
            )}
          >
            Digital Solutions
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
