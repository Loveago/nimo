"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sliders, CheckCircle2, AlertCircle, RefreshCw, Calculator, Percent } from "lucide-react";
import { useToast } from "@/components/toast";

interface Pkg {
  id: string;
  network: string;
  gbAmount: number;
  name: string;
  cost: number; // GHS
}
interface Prod {
  packageId: string;
  sellingPrice: number; // GHS
  isActive: boolean;
}

const NETWORK_STYLES: Record<string, string> = {
  MTN: "border border-amber-500/30 bg-[#FEF3C7] text-[#D97706] dark:bg-amber-500/15 dark:text-[#F59E0B]",
  TELECEL: "border border-rose-500/30 bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300",
  AIRTELTIGO: "border border-sky-500/30 bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300",
};

export function PricingEditor({
  packages,
  products,
  minMarkup = 0,
  maxMarkup = null,
  disabled,
}: {
  packages: Pkg[];
  products: Prod[];
  minMarkup?: number;
  maxMarkup?: number | null;
  disabled: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [packageList, setPackageList] = React.useState<Pkg[]>(packages);
  const [productList, setProductList] = React.useState<Prod[]>(products);
  const byId = React.useMemo(() => new Map(productList.map((p) => [p.packageId, p])), [productList]);

  const [prices, setPrices] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(packages.map((p) => [p.id, byId.get(p.id)?.sellingPrice?.toFixed(2) ?? p.cost.toFixed(2)]))
  );

  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [bulkMarkup, setBulkMarkup] = React.useState("");
  const [filter, setFilter] = React.useState<string>("MTN");
  const [sizeFilter, setSizeFilter] = React.useState<"ALL" | "MICRO" | "STANDARD" | "LARGE">("ALL");
  const [estimatorOpen, setEstimatorOpen] = React.useState(false);
  const [estimatorPercent, setEstimatorPercent] = React.useState<number>(20);
  const [msg, setMsgState] = React.useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const setMsg = React.useCallback(
    (next: { kind: "ok" | "err"; text: string } | null) => {
      setMsgState(next);
      if (next) toast(next.text, next.kind === "ok" ? "success" : "error");
    },
    [toast]
  );
  const [bulkBusy, setBulkBusy] = React.useState(false);
  const [syncing, setSyncing] = React.useState(false);

  // Sync state if props change
  React.useEffect(() => {
    setPackageList(packages);
  }, [packages]);

  React.useEffect(() => {
    setProductList(products);
    const map = new Map(products.map((p) => [p.packageId, p]));
    setPrices((prev) => {
      const next: Record<string, string> = { ...prev };
      for (const pkg of packages) {
        if (next[pkg.id] !== undefined) continue;
        const prod = map.get(pkg.id);
        next[pkg.id] = prod ? prod.sellingPrice.toFixed(2) : pkg.cost.toFixed(2);
      }
      return next;
    });
  }, [products, packages]);

  // Non-blocking auto-sync on mount (runs once, never in a loop)
  const refreshData = React.useCallback(async (overwritePrices = false) => {
    try {
      const res = await fetch("/api/storefront/products");
      if (!res.ok) return;
      const data = await res.json();
      const pkgs: Pkg[] = Array.isArray(data.packages) ? data.packages : [];
      if (pkgs.length > 0) {
        setPackageList(pkgs);
      }
      if (Array.isArray(data.products)) {
        const prods: Prod[] = data.products.map((p: any) => ({
          packageId: p.packageId,
          sellingPrice: p.sellingPrice / 100,
          isActive: p.isActive,
        }));
        setProductList(prods);
        const pMap = new Map(prods.map((p) => [p.packageId, p]));
        setPrices((prev) => {
          const next: Record<string, string> = { ...prev };
          for (const pkg of pkgs) {
            if (!overwritePrices && next[pkg.id] !== undefined) continue;
            const match = pMap.get(pkg.id);
            next[pkg.id] = match ? match.sellingPrice.toFixed(2) : pkg.cost.toFixed(2);
          }
          return next;
        });
      }
    } catch {
      // non-blocking
    }
  }, []);

  React.useEffect(() => {
    refreshData(false);
  }, [refreshData]);

  const networkFiltered = React.useMemo(() => {
    return packageList.filter((p) => filter === "ALL" || p.network === filter);
  }, [packageList, filter]);

  const sizeCounts = React.useMemo(() => {
    let micro = 0;
    let standard = 0;
    let large = 0;
    for (const p of networkFiltered) {
      if (p.gbAmount <= 2) micro += 1;
      else if (p.gbAmount <= 10) standard += 1;
      else large += 1;
    }
    return { all: networkFiltered.length, micro, standard, large };
  }, [networkFiltered]);

  const visible = React.useMemo(() => {
    return [...networkFiltered]
      .filter((p) => {
        if (sizeFilter === "MICRO") return p.gbAmount <= 2;
        if (sizeFilter === "STANDARD") return p.gbAmount >= 3 && p.gbAmount <= 10;
        if (sizeFilter === "LARGE") return p.gbAmount > 10;
        return true;
      })
      .sort((a, b) => {
        if (filter === "ALL" && a.network !== b.network) {
          return a.network.localeCompare(b.network);
        }
        return a.gbAmount - b.gbAmount;
      });
  }, [networkFiltered, filter, sizeFilter]);

  function applyEstimateToVisibleInputs() {
    if (visible.length === 0) return;
    setPrices((prev) => {
      const next = { ...prev };
      for (const p of visible) {
        const simulated = p.cost * (1 + estimatorPercent / 100);
        next[p.id] = simulated.toFixed(2);
      }
      return next;
    });
    setMsg({
      kind: "ok",
      text: `Filled +${estimatorPercent}% estimated price into ${visible.length} visible bundle input${visible.length === 1 ? "" : "s"}. Click Save on a card to publish.`,
    });
  }

  const toggle = (id: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  async function syncPricesWithProfile() {
    setSyncing(true);
    setMsg(null);
    try {
      const res = await fetch("/api/storefront/products/sync", {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to sync storefront prices");
      setMsg({ kind: "ok", text: data.message || "Storefront package prices synced with your pricing profile!" });
      await refreshData(true);
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Failed to sync storefront prices" });
    } finally {
      setSyncing(false);
    }
  }

  async function savePrice(packageId: string) {
    const val = parseFloat(prices[packageId] || "0");
    if (isNaN(val) || val <= 0) {
      setMsg({ kind: "err", text: "Please enter a valid retail price" });
      return;
    }
    setSavingId(packageId);
    setMsg(null);
    try {
      const currentProd = byId.get(packageId);
      const res = await fetch("/api/storefront/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          sellingPrice: val,
          isActive: currentProd?.isActive ?? true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save retail price");
      setMsg({ kind: "ok", text: "Price saved and live." });
      setProductList((prev) => {
        const next = prev.filter((p) => p.packageId !== packageId);
        next.push({
          packageId,
          sellingPrice: data.product.sellingPrice / 100,
          isActive: data.product.isActive,
        });
        return next;
      });
      setPrices((prev) => ({ ...prev, [packageId]: (data.product.sellingPrice / 100).toFixed(2) }));
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Failed to save retail price" });
    } finally {
      setSavingId(null);
    }
  }

  async function toggleActive(packageId: string, isActive: boolean) {
    const currentPrice = parseFloat(prices[packageId] || "0") || (byId.get(packageId)?.sellingPrice ?? 0);
    setTogglingId(packageId);
    setMsg(null);
    try {
      const res = await fetch("/api/storefront/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId,
          sellingPrice: currentPrice,
          isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to update package state");
      setProductList((prev) => {
        const next = prev.filter((p) => p.packageId !== packageId);
        next.push({
          packageId,
          sellingPrice: data.product.sellingPrice / 100,
          isActive: data.product.isActive,
        });
        return next;
      });
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Failed to update package state" });
    } finally {
      setTogglingId(null);
    }
  }

  async function applyBulk() {
    setBulkBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/storefront/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageIds: [...selected], markupPercent: parseFloat(bulkMarkup || "0") }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Bulk calibration failed");
      setMsg({ kind: "ok", text: `Updated ${data.updated} plans in your shop` });
      setSelected(new Set());
      await refreshData(true);
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Bulk calibration failed" });
    } finally {
      setBulkBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border p-4 text-xs font-bold ${
            msg.kind === "ok"
              ? "border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981]"
              : "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
          }`}
        >
          {msg.kind === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          <span>{msg.text}</span>
        </div>
      )}
      {disabled && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/30 bg-[#FEF3C7] dark:bg-amber-500/10 p-4 text-xs font-bold text-[#D97706] dark:text-[#F59E0B]">
          <AlertCircle className="h-4 w-4" />
          <span>Your shop is paused — you can view prices, but cannot edit them right now.</span>
        </div>
      )}

      {/* Bulk Price Update */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 p-2.5 text-[#0B6E4F] dark:text-[#10B981]">
              <Sliders className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-wider text-[#14181F] dark:text-[#F4F6F8]">Bulk Price Update</p>
              <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                Add the same profit to all selected data plans.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={syncPricesWithProfile}
              disabled={syncing || disabled}
              type="button"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#0B6E4F]/30 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 px-4 text-xs font-black text-[#0B6E4F] dark:text-[#10B981] hover:bg-[#0B6E4F]/20 dark:hover:bg-[#10B981]/25 disabled:opacity-40 transition cursor-pointer"
              title="Sync all shop prices with your current pricing profile"
            >
              {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
              <span>Sync Prices</span>
            </button>
            <div className="relative flex-1 sm:flex-none">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#5A6270] dark:text-[#98A2B3]">GHS</span>
              <input
                value={bulkMarkup}
                onChange={(e) => setBulkMarkup(e.target.value)}
                placeholder="2.00"
                inputMode="decimal"
                className="h-10 w-full sm:w-28 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] pl-11 pr-3 text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/60 focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none"
              />
            </div>
            <button
              onClick={applyBulk}
              disabled={bulkBusy || selected.size === 0 || disabled}
              className="inline-flex h-10 flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-4 text-xs font-semibold text-white dark:text-[#0D1117] shadow-xs disabled:opacity-40 transition cursor-pointer"
            >
              {bulkBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Apply to ({selected.size}) Selected</span>
            </button>
          </div>
        </div>
      </div>

      {/* Network Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1 sm:mx-0 sm:px-0">
        {Array.from(
          new Set([
            "MTN",
            "TELECEL",
            "AIRTELTIGO",
            ...packageList.map((p) => p.network),
          ])
        ).map((n) => {
          const isActive = filter === n;
          return (
            <button
              key={n}
              onClick={() => setFilter(n)}
              className={`rounded-xl px-4 py-2 text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117] shadow-xs"
                  : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40"
              }`}
            >
              {n}
            </button>
          );
        })}
      </div>

      {/* Size Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1 sm:mx-0 sm:px-0">
        {(
          [
            { key: "ALL", label: `All Sizes (${sizeCounts.all})` },
            { key: "MICRO", label: "Small (≤ 2GB)" },
            { key: "STANDARD", label: "Medium (3GB–10GB)" },
            { key: "LARGE", label: "Large (> 10GB)" },
          ] as const
        ).map((tab) => {
          const isActive = sizeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSizeFilter(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117] shadow-xs"
                  : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Profit Calculator Toggle & Simulator */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => setEstimatorOpen((prev) => !prev)}
          className={`flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold transition-all cursor-pointer ${
            estimatorOpen
              ? "border-[#0B6E4F]/60 dark:border-[#10B981]/60 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981] shadow-xs"
              : "border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] hover:border-[#0B6E4F]/50 dark:hover:border-[#10B981]/50"
          }`}
        >
          <Calculator className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
          <span>Profit Calculator</span>
          <span className="font-mono text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
            {estimatorOpen ? `Active (+${estimatorPercent}%)` : `(+${estimatorPercent}%)`}
          </span>
        </button>

        {estimatorOpen && (
          <div className="rounded-2xl border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/5 dark:bg-[#10B981]/10 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div className="space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#14181F] dark:text-[#F4F6F8]">
                  <Percent className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                  <span>Test Your Profit</span>
                </p>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
                  Move the slider to see how much you will earn on each plan.
                </p>
              </div>
              <span className="self-start rounded-full bg-[#0B6E4F] dark:bg-[#10B981] px-3 py-1 font-mono text-xs font-bold text-white dark:text-[#0D1117] shrink-0">
                +{estimatorPercent}% Profit
              </span>
            </div>

            <div className="space-y-2">
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={estimatorPercent}
                onChange={(e) => setEstimatorPercent(Number(e.target.value))}
                aria-label="Simulate profit margin percentage"
                className="w-full accent-[#0B6E4F] dark:accent-[#10B981] cursor-pointer"
              />
              <div className="flex items-center justify-between font-mono text-[10px] font-semibold text-[#5A6270] dark:text-[#98A2B3]">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[10, 15, 20, 25, 30].map((pct) => {
                  const isActive = estimatorPercent === pct;
                  return (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setEstimatorPercent(pct)}
                      className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117] shadow-xs"
                          : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] hover:border-[#0B6E4F] dark:hover:border-[#10B981]"
                      }`}
                    >
                      +{pct}%
                    </button>
                  );
                })}
              </div>

              {!disabled && visible.length > 0 && (
                <button
                  type="button"
                  onClick={applyEstimateToVisibleInputs}
                  className="rounded-xl border border-[#0B6E4F]/30 dark:border-[#10B981]/30 bg-white dark:bg-[#151B23] px-3.5 py-2 text-xs font-bold text-[#0B6E4F] dark:text-[#10B981] hover:bg-[#0B6E4F] hover:text-white dark:hover:bg-[#10B981] dark:hover:text-[#0D1117] transition-all cursor-pointer"
                >
                  Apply +{estimatorPercent}% to Shown ({visible.length})
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Product Cards Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((p) => {
          const prod = byId.get(p.id);
          const price = parseFloat(prices[p.id] || "0");
          const markup = prod || price > 0 ? (price || prod?.sellingPrice || 0) - p.cost : null;
          const estimatedPrice = estimatorOpen ? p.cost * (1 + estimatorPercent / 100) : null;
          const estimatedProfit = estimatedPrice != null ? estimatedPrice - p.cost : null;
          return (
            <ProductCard
              key={p.id}
              pkg={p}
              prod={prod}
              price={prices[p.id]}
              onPriceChange={(v) => setPrices((s) => ({ ...s, [p.id]: v }))}
              onSave={() => savePrice(p.id)}
              onToggleActive={() => prod && toggleActive(p.id, !prod.isActive)}
              checked={selected.has(p.id)}
              onSelect={() => toggle(p.id)}
              markup={markup}
              estimatorPercent={estimatorOpen ? estimatorPercent : null}
              estimatedPrice={estimatedPrice}
              estimatedProfit={estimatedProfit}
              onApplyEstimate={
                estimatedPrice != null
                  ? () => setPrices((s) => ({ ...s, [p.id]: estimatedPrice.toFixed(2) }))
                  : undefined
              }
              minMarkup={minMarkup}
              maxMarkup={maxMarkup}
              isSaving={savingId === p.id}
              isToggling={togglingId === p.id}
              disabled={disabled}
            />
          );
        })}
      </div>
    </div>
  );
}

function ProductCard({
  pkg,
  prod,
  price,
  onPriceChange,
  onSave,
  onToggleActive,
  checked,
  onSelect,
  markup,
  estimatorPercent,
  estimatedPrice,
  estimatedProfit,
  onApplyEstimate,
  minMarkup,
  maxMarkup,
  isSaving,
  isToggling,
  disabled,
}: {
  pkg: Pkg;
  prod?: Prod;
  price: string;
  onPriceChange: (v: string) => void;
  onSave: () => void;
  onToggleActive: () => void;
  checked: boolean;
  onSelect: () => void;
  markup: number | null;
  estimatorPercent: number | null;
  estimatedPrice: number | null;
  estimatedProfit: number | null;
  onApplyEstimate?: () => void;
  minMarkup: number;
  maxMarkup: number | null;
  isSaving: boolean;
  isToggling: boolean;
  disabled: boolean;
}) {
  const isBusy = disabled || isSaving || isToggling;

  return (
    <div
      className={`rounded-2xl border p-5 transition-all duration-200 shadow-xs ${
        checked
          ? "border-[#0B6E4F] dark:border-[#10B981] bg-white dark:bg-[#151B23] ring-1 ring-[#0B6E4F]/25 dark:ring-[#10B981]/25"
          : "border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40"
      }`}
    >
      <div className="flex items-center justify-between">
        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${NETWORK_STYLES[pkg.network] ?? "border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3]"}`}>
          {pkg.network}
        </span>
        <label className="flex items-center gap-1.5 text-xs font-bold text-[#5A6270] dark:text-[#98A2B3] cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            onChange={onSelect}
            disabled={isBusy}
            className="rounded border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] text-[#0B6E4F] dark:text-[#10B981] focus:ring-0"
          />
          <span className="text-[11px] uppercase tracking-wider">Select</span>
        </label>
      </div>

      <div className="mt-3 flex items-baseline justify-between">
        <p className="text-2xl font-black text-[#14181F] dark:text-[#F4F6F8] tracking-tight">{pkg.gbAmount} GB</p>
        <span className="font-mono text-xs text-[#5A6270] dark:text-[#98A2B3]">
          Cost: <strong className="text-[#14181F] dark:text-[#F4F6F8]">GHS {pkg.cost.toFixed(2)}</strong>
        </span>
      </div>

      {estimatorPercent != null && estimatedPrice != null && estimatedProfit != null && (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/5 dark:bg-[#10B981]/10 px-3 py-2 text-[11px]">
          <div className="min-w-0">
            <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              Preview (+{estimatorPercent}%):{" "}
              <strong className="font-mono">GHS {estimatedPrice.toFixed(2)}</strong>
            </span>
            <span className="ml-2 font-mono font-bold text-[#0B6E4F] dark:text-[#10B981]">
              +GHS {estimatedProfit.toFixed(2)}
            </span>
          </div>
          {!disabled && onApplyEstimate && (
            <button
              type="button"
              onClick={onApplyEstimate}
              className="shrink-0 rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] px-2.5 py-1 text-[10px] font-bold text-white dark:text-[#0D1117] hover:bg-[#08563D] dark:hover:bg-[#34D399] transition cursor-pointer"
            >
              Use
            </button>
          )}
        </div>
      )}

      <div className="mt-4 flex items-center gap-2">
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-bold text-[#5A6270] dark:text-[#98A2B3]">GHS</span>
          <input
            value={price}
            onChange={(e) => onPriceChange(e.target.value)}
            placeholder="0.00"
            inputMode="decimal"
            disabled={isBusy}
            className="h-10 w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] pl-12 pr-3 font-mono text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/60 focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none"
          />
        </div>
        <button
          onClick={onSave}
          disabled={isBusy}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-4 text-xs font-semibold text-white dark:text-[#0D1117] disabled:opacity-40 transition shadow-xs cursor-pointer"
        >
          {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>Save</span>
        </button>
      </div>

      <div className="mt-3.5 flex items-center justify-between border-t border-[#E6E1D8] dark:border-[#2A3441] pt-3 text-xs">
        <span
          className={`font-mono text-xs font-bold ${
            markup != null && markup < 0
              ? "text-rose-600 dark:text-rose-400"
              : "text-[#0B6E4F] dark:text-[#10B981]"
          }`}
        >
          {markup != null
            ? markup < 0
              ? `Below cost: -GHS ${Math.abs(markup).toFixed(2)}`
              : `Profit: +GHS ${markup.toFixed(2)}`
            : "Not set"}
        </span>
        {prod && (
          <button
            onClick={onToggleActive}
            disabled={isBusy}
            title={prod.isActive ? "Hide this plan from your shop" : "Show this plan in your shop"}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider transition cursor-pointer ${
              prod.isActive
                ? "border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981] hover:bg-rose-50 hover:text-rose-600 hover:border-rose-300 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                : "border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 hover:bg-[#0B6E4F]/10 hover:text-[#0B6E4F] dark:hover:bg-[#10B981]/15 dark:hover:text-[#10B981]"
            }`}
          >
            {isToggling && <Loader2 className="h-3 w-3 animate-spin" />}
            <span>{prod.isActive ? "Visible · Hide" : "Hidden · Show"}</span>
          </button>
        )}
      </div>
    </div>
  );
}
