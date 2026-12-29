"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Tag, Save, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";

interface PromoPkg {
  id: string;
  network: string;
  gbAmount: number;
  name: string;
  cost: number; // GHS
}

export function PromoPricingCard({ packages }: { packages: PromoPkg[] }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [network, setNetwork] = useState("MTN");
  const [saving, setSaving] = useState(false);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    fetch("/api/storefront/promo-pricing", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) {
          setEnabled(Boolean(json.enabled));
          const map: Record<string, string> = {};
          if (json.pricesGHS && typeof json.pricesGHS === "object") {
            for (const [k, v] of Object.entries(json.pricesGHS)) {
              map[k] = Number(v).toFixed(2);
            }
          }
          setDrafts(map);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleToggle = async () => {
    const next = !enabled;
    setToggling(true);
    try {
      const res = await fetch("/api/storefront/promo-pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      if (!res.ok) {
        toast("Could not update promo prices.", "error");
        return;
      }
      setEnabled(next);
      toast(
        next
          ? "Promo prices are now ON for your shop!"
          : "Promo prices are now OFF. Regular prices are back.",
        "success"
      );
      if (next) setExpanded(true);
    } finally {
      setToggling(false);
    }
  };

  const handleSavePrices = async () => {
    setSaving(true);
    try {
      const pricesGHS: Record<string, number | null> = {};
      for (const pkg of packages) {
        const raw = (drafts[pkg.id] || "").trim();
        if (!raw) {
          pricesGHS[pkg.id] = null;
          continue;
        }
        const num = parseFloat(raw);
        if (isNaN(num) || num < 0) continue;
        if (num > 0 && num < pkg.cost) {
          toast(`${pkg.name}: promo price cannot be below your cost (GHS ${pkg.cost.toFixed(2)}).`, "error");
          setSaving(false);
          return;
        }
        pricesGHS[pkg.id] = num === 0 ? null : num;
      }

      const res = await fetch("/api/storefront/promo-pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, pricesGHS }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not save promo prices.", "error");
        return;
      }
      toast("Promo prices saved!", "success");
    } finally {
      setSaving(false);
    }
  };

  const networks = useMemo(
    () => Array.from(new Set(packages.map((p) => p.network.toUpperCase()))),
    [packages]
  );

  const visiblePackages = useMemo(
    () =>
      packages
        .filter((p) => p.network.toUpperCase() === network)
        .sort((a, b) => a.gbAmount - b.gbAmount),
    [packages, network]
  );

  const configuredCount = useMemo(
    () => Object.values(drafts).filter((v) => v && parseFloat(v) > 0).length,
    [drafts]
  );

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white dark:bg-[#151B23] overflow-hidden transition-colors",
        enabled
          ? "border-[#0B6E4F] dark:border-[#10B981]"
          : "border-[#E6E1D8] dark:border-[#2A3441]"
      )}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              enabled
                ? "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                : "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]"
            )}
          >
            <Tag className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8] tracking-tight">
                Promo Prices
              </h2>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                  enabled
                    ? "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/20 dark:text-[#10B981]"
                    : "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                )}
              >
                {enabled ? "Active on Shop" : "Off"}
              </span>
              {configuredCount > 0 && (
                <span className="text-[11px] font-mono text-[#5A6270] dark:text-[#98A2B3]">
                  {configuredCount} set
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#5A6270] dark:text-[#98A2B3]">
              Set sale prices for your shop. Turn <strong>ON</strong> when running a promo, and turn <strong>OFF</strong> anytime to go back to normal prices.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loading || toggling}
            role="switch"
            aria-checked={enabled}
            onClick={handleToggle}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-50",
              enabled
                ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                : "border-[#E6E1D8] bg-[#F2EFE9] text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]"
            )}
          >
            <span
              className={cn(
                "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                enabled ? "bg-[#0B6E4F] dark:bg-[#10B981]" : "bg-[#5A6270]/40 dark:bg-[#2A3441]"
              )}
            >
              <span
                className={cn(
                  "inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform",
                  enabled ? "translate-x-4.5" : "translate-x-1"
                )}
              />
            </span>
            <span>{enabled ? "ON" : "OFF"}</span>
          </button>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] px-3 text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] cursor-pointer"
          >
            <span>{expanded ? "Hide" : "Edit Prices"}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable Simple Price Grid */}
      {expanded && (
        <div className="border-t border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117]/60 p-5 space-y-4">
          {loading ? (
            <div className="flex justify-center py-8">
              <Spinner className="h-6 w-6 text-[#0B6E4F] dark:text-[#10B981]" />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {networks.map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => setNetwork(net)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer",
                        network === net
                          ? "border-[#0B6E4F] bg-[#0B6E4F] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#0D1117]"
                          : "border-[#E6E1D8] bg-white text-[#5A6270] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3]"
                      )}
                    >
                      {net}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSavePrices}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] px-4 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Saving..." : "Save Promo Prices"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {visiblePackages.map((pkg) => {
                  const val = drafts[pkg.id] ?? "";
                  const num = parseFloat(val);
                  const profit =
                    val && Number.isFinite(num)
                      ? Math.round((num - pkg.cost) * 100) / 100
                      : null;

                  return (
                    <div
                      key={pkg.id}
                      className="rounded-2xl border border-[#E6E1D8] bg-white p-3.5 space-y-2 dark:border-[#2A3441] dark:bg-[#151B23]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] truncate">
                          {pkg.gbAmount} GB
                        </span>
                        <span className="font-mono text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                          Cost: {pkg.cost.toFixed(2)}
                        </span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-[11px] font-bold text-[#5A6270] dark:text-[#98A2B3]">
                          GHS
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          min={pkg.cost}
                          value={val}
                          onChange={(e) =>
                            setDrafts((prev) => ({ ...prev, [pkg.id]: e.target.value }))
                          }
                          placeholder="Leave blank"
                          className="h-9 w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] pl-11 pr-2.5 font-mono text-xs font-bold text-[#14181F] outline-none focus:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#F4F6F8] dark:focus:border-[#10B981]"
                        />
                      </div>
                      {profit !== null && (
                        <p
                          className={cn(
                            "text-[10px] font-mono font-bold",
                            profit < 0 ? "text-rose-500" : "text-[#0B6E4F] dark:text-[#10B981]"
                          )}
                        >
                          {profit < 0
                            ? `Below cost: -${Math.abs(profit).toFixed(2)}`
                            : `Profit: +GHS ${profit.toFixed(2)}`}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                <Sparkles className="h-3 w-3 shrink-0 text-[#D97706]" />
                Leave a plan blank to keep its regular price even when Promo Prices are ON.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
