"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, ShieldAlert, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ExcessAlert {
  tier: 30 | 50;
  feePercent: 1 | 2;
  severity: "caution" | "severe";
  title: string;
  message: string;
  balanceGHS: number;
  minWithdrawalGHS: number;
  excessPercent: number;
}

export function WithdrawalExcessAlertModal({
  source,
}: {
  source: "storefront" | "affiliate";
}) {
  const [alert, setAlert] = useState<ExcessAlert | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/wallet/excess-alert?source=${source}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.alert) {
          setAlert(json.alert);
        }
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [source]);

  if (!alert) return null;
  const isSevere = alert.severity === "severe";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1117]/70 backdrop-blur-xs p-4"
      onClick={() => setAlert(null)}
    >
      <div
        className={cn(
          "w-full max-w-md rounded-2xl border p-6 space-y-4 bg-[#FFFFFF] dark:bg-[#151B23]",
          isSevere
            ? "border-red-400/80 dark:border-red-500/50"
            : "border-amber-300/80 dark:border-amber-500/40"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                isSevere
                  ? "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-400"
                  : "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400"
              )}
            >
              {isSevere ? (
                <ShieldAlert className="h-6 w-6" />
              ) : (
                <AlertTriangle className="h-6 w-6" />
              )}
            </div>
            <div>
              <span
                className={cn(
                  "inline-block rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider",
                  isSevere
                    ? "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"
                    : "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"
                )}
              >
                {isSevere ? "High Fee Warning · 50%+ Above Min" : "Fee Notice · 30%+ Above Min"}
              </span>
              <h3 className="mt-1 text-base font-bold text-[#14181F] dark:text-[#F4F6F8] leading-snug">
                {alert.title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAlert(null)}
            aria-label="Close alert"
            className="text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p
          className={cn(
            "rounded-xl border px-3.5 py-3 text-xs leading-relaxed",
            isSevere
              ? "border-red-200 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-200"
              : "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200"
          )}
        >
          {alert.message}
        </p>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
          <div className="rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] px-3 py-2 dark:border-[#2A3441] dark:bg-[#1D2530]">
            <span className="block text-[10px] font-sans font-semibold text-[#5A6270] dark:text-[#98A2B3]">
              Min Cash Out
            </span>
            <strong className="text-[#14181F] dark:text-[#F4F6F8]">
              GHS {alert.minWithdrawalGHS.toFixed(2)}
            </strong>
          </div>
          <div className="rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] px-3 py-2 dark:border-[#2A3441] dark:bg-[#1D2530]">
            <span className="block text-[10px] font-sans font-semibold text-[#5A6270] dark:text-[#98A2B3]">
              Your Balance
            </span>
            <strong className={isSevere ? "text-red-600 dark:text-red-400" : "text-amber-700 dark:text-amber-300"}>
              GHS {alert.balanceGHS.toFixed(2)} (+{Math.floor(alert.excessPercent)}%)
            </strong>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setAlert(null)}
          className={cn(
            "w-full h-10 rounded-xl text-xs font-bold text-white cursor-pointer transition",
            isSevere
              ? "bg-red-600 hover:bg-red-700"
              : "bg-[#D97706] hover:bg-amber-700"
          )}
        >
          I Understand
        </button>
      </div>
    </div>
  );
}
