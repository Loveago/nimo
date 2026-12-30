"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";
import { formatGHS } from "@/lib/types";
import { Eye, EyeOff, RotateCcw, Save, ShoppingBag } from "lucide-react";

interface GuestPkg {
  id: string;
  network: string;
  name: string;
  gbAmount: number;
  retailPriceGHS: number | null;
  active: boolean;
}

interface OverrideEntry {
  priceGHS?: number | null;
  hidden?: boolean;
}

export function GuestStorePricingPanel() {
  const { toast } = useToast();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [packages, setPackages] = React.useState<GuestPkg[]>([]);
  const [drafts, setDrafts] = React.useState<Record<string, { priceInput: string; hidden: boolean }>>({});
  const [networkFilter, setNetworkFilter] = React.useState<string>("ALL");

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/guest-store-prices", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        toast(data?.error || "Could not load Guest Store prices", "error");
        return;
      }
      const pkgs: GuestPkg[] = Array.isArray(data.packages) ? data.packages : [];
      const overrides: Record<string, OverrideEntry> = data.overrides || {};
      setPackages(pkgs);

      const nextDrafts: Record<string, { priceInput: string; hidden: boolean }> = {};
      for (const p of pkgs) {
        const ov = overrides[p.id];
        nextDrafts[p.id] = {
          priceInput:
            typeof ov?.priceGHS === "number" && ov.priceGHS > 0 ? String(ov.priceGHS) : "",
          hidden: Boolean(ov?.hidden),
        };
      }
      setDrafts(nextDrafts);
    } catch {
      toast("Network error loading Guest Store prices", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const overrides: Record<string, OverrideEntry> = {};
      for (const p of packages) {
        const d = drafts[p.id];
        if (!d) continue;
        const trimmed = d.priceInput.trim();
        const num = trimmed === "" ? null : Number(trimmed);
        if (num !== null && (!Number.isFinite(num) || num < 0)) {
          toast(`Invalid price for ${p.name}`, "error");
          setSaving(false);
          return;
        }
        if (d.hidden || (num !== null && num > 0)) {
          overrides[p.id] = {
            ...(num !== null && num > 0 ? { priceGHS: num } : {}),
            ...(d.hidden ? { hidden: true } : {}),
          };
        }
      }

      const res = await fetch("/api/admin/guest-store-prices", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overrides }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data?.error || "Failed to save Guest Store prices", "error");
        return;
      }
      toast("Guest Store prices saved!", "success");
      await load();
    } catch {
      toast("Network error saving Guest Store prices", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = () => {
    const next: Record<string, { priceInput: string; hidden: boolean }> = {};
    for (const p of packages) {
      next[p.id] = { priceInput: "", hidden: false };
    }
    setDrafts(next);
    toast("Reset to base retail prices (click Save to apply)", "info");
  };

  const filtered = React.useMemo(() => {
    const activeOnly = packages.filter((p) => p.active);
    const list =
      networkFilter === "ALL"
        ? activeOnly
        : activeOnly.filter((p) => p.network === networkFilter);
    return [...list].sort((a, b) => {
      if (networkFilter === "ALL" && a.network !== b.network) {
        return a.network.localeCompare(b.network);
      }
      return a.gbAmount - b.gbAmount;
    });
  }, [packages, networkFilter]);

  if (loading) {
    return (
      <div className="flex justify-center py-14">
        <Spinner className="h-7 w-7 text-[#0B6E4F] dark:text-[#10B981]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
            <h3 className="font-display text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
              Homepage Guest Store Prices
            </h3>
          </div>
          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
            Set custom prices or hide plans on the public homepage Buy Now store. Leave blank to use the package&apos;s base retail price.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={handleResetAll} disabled={saving}>
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset to Base
          </Button>
          <Button onClick={handleSave} disabled={saving} className="cursor-pointer">
            <Save className="h-4 w-4 mr-1.5" />
            {saving ? "Saving..." : "Save Guest Prices"}
          </Button>
        </div>
      </div>

      {/* Network Filter */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "ALL", label: "All Networks" },
          { id: "MTN", label: "MTN" },
          { id: "TELECEL", label: "Telecel" },
          { id: "AIRTELTIGO", label: "AT iShare" },
          { id: "AIRTELTIGO_BIGTIME", label: "AT Big Time" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setNetworkFilter(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
              networkFilter === tab.id
                ? "bg-[#0B6E4F] text-white border-[#0B6E4F] dark:bg-[#10B981] dark:text-[#042419] dark:border-[#10B981]"
                : "bg-[#FFFFFF] text-[#5A6270] border-[#E6E1D8] hover:bg-[#F2EFE9] dark:bg-[#151B23] dark:text-[#98A2B3] dark:border-[#2A3441] dark:hover:bg-[#1D2530]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                <th className="px-4 py-3">Network</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Base Price</th>
                <th className="px-4 py-3">Guest Store Price (GHS)</th>
                <th className="px-4 py-3 text-right">Homepage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
              {filtered.map((pkg) => {
                const draft = drafts[pkg.id] ?? { priceInput: "", hidden: false };
                return (
                  <tr
                    key={pkg.id}
                    className={`hover:bg-[#FAF9F6]/70 dark:hover:bg-[#1D2530]/50 ${
                      draft.hidden ? "opacity-60" : ""
                    }`}
                  >
                    <td className="px-4 py-3 font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      {pkg.network}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono font-bold text-[#14181F] dark:text-[#F4F6F8]">
                        {pkg.gbAmount}GB
                      </span>{" "}
                      <span className="text-[#5A6270] dark:text-[#98A2B3]">· {pkg.name}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[#5A6270] dark:text-[#98A2B3]">
                      {pkg.retailPriceGHS != null ? formatGHS(pkg.retailPriceGHS) : "Not set"}
                    </td>
                    <td className="px-4 py-2.5 w-48">
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        value={draft.priceInput}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [pkg.id]: { ...draft, priceInput: e.target.value },
                          }))
                        }
                        placeholder={
                          pkg.retailPriceGHS != null
                            ? pkg.retailPriceGHS.toFixed(2)
                            : "Enter price"
                        }
                        className="h-9 font-mono text-xs"
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setDrafts((prev) => ({
                            ...prev,
                            [pkg.id]: { ...draft, hidden: !draft.hidden },
                          }))
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                          draft.hidden
                            ? "border-[#E6E1D8] bg-[#F2EFE9] text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                            : "border-[#0B6E4F]/30 bg-[#E8F5F0] text-[#0B6E4F] dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399]"
                        }`}
                      >
                        {draft.hidden ? (
                          <>
                            <EyeOff className="h-3 w-3" /> Hidden
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" /> Visible
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
