"use client";

import * as React from "react";
import { PageHeader, EmptyState, Spinner } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast";
import { formatGHS } from "@/lib/types";
import {
  Tag,
  Save,
  RotateCcw,
  Search,
  Users,
  X,
  Trash2,
  Check,
  Clock,
} from "lucide-react";

interface PackageRow {
  id: string;
  network: string;
  name: string;
  gbAmount: number;
  retailPriceGHS: number | null;
  active: boolean;
}

interface PromoEntry {
  packageId: string;
  network: string;
  gbAmount: number;
  promoPriceGHS: number;
  promoLabel: string | null;
  promoAudience: "ALL" | "SELECTED";
  promoRecipientIds: string[];
  promoEndsAt: string | null;
  enabled: boolean;
}

interface UserOption {
  id: string;
  name: string;
  email: string;
  username: string | null;
  phone: string | null;
}

interface DraftPromo {
  promoPrice: string;
  promoLabel: string;
  promoAudience: "ALL" | "SELECTED";
  promoRecipientIds: string[];
  promoEndsAt: string; // datetime-local string
  enabled: boolean;
}

function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function networkBadgeClass(net: string) {
  const n = net.toUpperCase();
  if (n.includes("MTN"))
    return "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30";
  if (n.includes("TELECEL"))
    return "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30";
  return "bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30";
}

function networkLabel(net: string) {
  const n = net.toUpperCase();
  if (n === "AIRTELTIGO_BIGTIME") return "AT Big Time";
  if (n === "AIRTELTIGO") return "AT iShare";
  if (n === "TELECEL") return "Telecel";
  return n;
}

export default function AdminPromoPricingPage() {
  const { toast } = useToast();
  const [packages, setPackages] = React.useState<PackageRow[]>([]);
  const [savedPromos, setSavedPromos] = React.useState<Record<string, PromoEntry>>({});
  const [drafts, setDrafts] = React.useState<Record<string, DraftPromo>>({});
  const [knownUsers, setKnownUsers] = React.useState<Record<string, UserOption>>({});
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [networkFilter, setNetworkFilter] = React.useState("ALL");
  const [query, setQuery] = React.useState("");

  // Audience picker modal state
  const [pickerPkgId, setPickerPkgId] = React.useState<string | null>(null);
  const [userSearch, setUserSearch] = React.useState("");
  const [userResults, setUserResults] = React.useState<UserOption[]>([]);
  const [searchingUsers, setSearchingUsers] = React.useState(false);

  const hydrateDrafts = React.useCallback(
    (rows: PackageRow[], promoMap: Record<string, PromoEntry>) => {
      const next: Record<string, DraftPromo> = {};
      for (const pkg of rows) {
        const p = promoMap[pkg.id];
        next[pkg.id] = {
          promoPrice: p && p.promoPriceGHS > 0 ? String(p.promoPriceGHS) : "",
          promoLabel: p?.promoLabel ?? "",
          promoAudience: p?.promoAudience === "SELECTED" ? "SELECTED" : "ALL",
          promoRecipientIds: Array.isArray(p?.promoRecipientIds) ? p.promoRecipientIds : [],
          promoEndsAt: toDatetimeLocal(p?.promoEndsAt ?? null),
          enabled: p ? p.enabled !== false : true,
        };
      }
      setDrafts(next);
    },
    []
  );

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/promo-pricing", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load promo pricing");
      const rows: PackageRow[] = data.packages ?? [];
      const promos: Record<string, PromoEntry> = data.promos ?? {};
      const users: UserOption[] = data.users ?? [];

      const uMap: Record<string, UserOption> = {};
      for (const u of users) uMap[u.id] = u;

      setPackages(rows);
      setSavedPromos(promos);
      setKnownUsers(uMap);
      setUserResults(users);
      hydrateDrafts(rows, promos);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to load promo pricing", "error");
    } finally {
      setLoading(false);
    }
  }, [toast, hydrateDrafts]);

  React.useEffect(() => {
    load();
  }, [load]);

  // Search users inside picker modal
  React.useEffect(() => {
    if (!pickerPkgId) return;
    const trimmed = userSearch.trim();
    if (!trimmed) {
      setUserResults(Object.values(knownUsers));
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingUsers(true);
      try {
        const res = await fetch(
          `/api/admin/promo-pricing?usersOnly=1&q=${encodeURIComponent(trimmed)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (res.ok && Array.isArray(data.users)) {
          setUserResults(data.users);
          setKnownUsers((prev) => {
            const copy = { ...prev };
            for (const u of data.users as UserOption[]) copy[u.id] = u;
            return copy;
          });
        }
      } finally {
        setSearchingUsers(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [pickerPkgId, userSearch, knownUsers]);

  const updateDraft = (pkgId: string, patch: Partial<DraftPromo>) => {
    setDrafts((prev) => ({
      ...prev,
      [pkgId]: { ...prev[pkgId], ...patch },
    }));
  };

  const clearPromo = (pkgId: string) => {
    updateDraft(pkgId, {
      promoPrice: "",
      promoLabel: "",
      promoAudience: "ALL",
      promoRecipientIds: [],
      promoEndsAt: "",
      enabled: true,
    });
  };

  const changedIds = React.useMemo(() => {
    return packages
      .filter((pkg) => {
        const d = drafts[pkg.id];
        if (!d) return false;
        const s = savedPromos[pkg.id];
        const savedPrice = s && s.promoPriceGHS > 0 ? String(s.promoPriceGHS) : "";
        const savedLabel = s?.promoLabel ?? "";
        const savedAudience = s?.promoAudience === "SELECTED" ? "SELECTED" : "ALL";
        const savedRecipients = (s?.promoRecipientIds ?? []).slice().sort().join(",");
        const draftRecipients = d.promoRecipientIds.slice().sort().join(",");
        const savedEndsAt = toDatetimeLocal(s?.promoEndsAt ?? null);
        const savedEnabled = s ? s.enabled !== false : true;

        return (
          d.promoPrice.trim() !== savedPrice ||
          d.promoLabel.trim() !== savedLabel ||
          d.promoAudience !== savedAudience ||
          draftRecipients !== savedRecipients ||
          d.promoEndsAt !== savedEndsAt ||
          d.enabled !== savedEnabled
        );
      })
      .map((p) => p.id);
  }, [packages, drafts, savedPromos]);

  const handleSave = async () => {
    if (changedIds.length === 0) return;
    setSaving(true);
    try {
      const items = changedIds.map((id) => {
        const d = drafts[id];
        return {
          packageId: id,
          promoPriceGHS: d.promoPrice.trim() ? Number(d.promoPrice.trim()) : null,
          promoLabel: d.promoLabel.trim() || null,
          promoAudience: d.promoAudience,
          promoRecipientIds: d.promoAudience === "SELECTED" ? d.promoRecipientIds : [],
          promoEndsAt: d.promoEndsAt ? new Date(d.promoEndsAt).toISOString() : null,
          enabled: d.enabled,
        };
      });

      const res = await fetch("/api/admin/promo-pricing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save promo pricing");
      const promos: Record<string, PromoEntry> = data.promos ?? {};
      setSavedPromos(promos);
      hydrateDrafts(packages, promos);
      toast(`Saved promo pricing (${items.length} updated)`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Failed to save promo pricing", "error");
    } finally {
      setSaving(false);
    }
  };

  const activePromoCount = Object.values(savedPromos).filter((p) => {
    if (!p.enabled || p.promoPriceGHS <= 0) return false;
    if (p.promoEndsAt && new Date(p.promoEndsAt) < new Date()) return false;
    return true;
  }).length;

  const filteredPackages = packages.filter((pkg) => {
    if (networkFilter !== "ALL" && pkg.network.toUpperCase() !== networkFilter) {
      return false;
    }
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      return (
        pkg.name.toLowerCase().includes(q) ||
        pkg.network.toLowerCase().includes(q) ||
        `${pkg.gbAmount}gb`.includes(q)
      );
    }
    return true;
  });

  const networks = ["ALL", "MTN", "TELECEL", "AIRTELTIGO", "AIRTELTIGO_BIGTIME"];

  const toggleRecipient = (pkgId: string, userId: string) => {
    const current = drafts[pkgId]?.promoRecipientIds ?? [];
    const exists = current.includes(userId);
    updateDraft(pkgId, {
      promoRecipientIds: exists
        ? current.filter((id) => id !== userId)
        : [...current, userId],
      promoAudience: "SELECTED",
    });
  };

  const pickerPkg = pickerPkgId ? packages.find((p) => p.id === pickerPkgId) : null;
  const pickerDraft = pickerPkgId ? drafts[pickerPkgId] : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Promo Pricing"
        description="Set time-limited or audience-targeted promo prices for direct users — just like sub-agent promos (ALL users or SELECTED users with optional expiry)."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading || saving}>
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving || changedIds.length === 0}
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />
              {saving
                ? "Saving..."
                : changedIds.length > 0
                  ? `Save Changes (${changedIds.length})`
                  : "All Saved"}
            </Button>
          </div>
        }
      />

      {/* Stats + Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {networks.map((net) => {
            const active = networkFilter === net;
            return (
              <button
                key={net}
                type="button"
                onClick={() => setNetworkFilter(net)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
                }`}
              >
                {net === "ALL" ? "All Networks" : networkLabel(net)}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            <Tag className="h-3 w-3" />
            {activePromoCount} Active Promo{activePromoCount === 1 ? "" : "s"}
          </span>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plan..."
              className="h-9 rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Spinner className="h-6 w-6 text-emerald-600" />
          </div>
        ) : filteredPackages.length === 0 ? (
          <EmptyState
            icon={Tag}
            title="No packages found"
            description="Adjust your network filter or search query."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40">
                <tr>
                  <th className="px-4 py-3">Package</th>
                  <th className="px-3 py-3">Base Price</th>
                  <th className="px-3 py-3">Promo Price (GHS)</th>
                  <th className="px-3 py-3">Promo Label</th>
                  <th className="px-3 py-3">Audience</th>
                  <th className="px-3 py-3">Expiry (Optional)</th>
                  <th className="px-3 py-3 text-center">Active</th>
                  <th className="px-3 py-3 text-right">Clear</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredPackages.map((pkg) => {
                  const d = drafts[pkg.id] ?? {
                    promoPrice: "",
                    promoLabel: "",
                    promoAudience: "ALL",
                    promoRecipientIds: [],
                    promoEndsAt: "",
                    enabled: true,
                  };
                  const hasPromo = Boolean(d.promoPrice.trim() && Number(d.promoPrice) > 0);
                  const isDirty = changedIds.includes(pkg.id);
                  const isExpired = Boolean(
                    d.promoEndsAt && new Date(d.promoEndsAt) < new Date()
                  );

                  return (
                    <tr
                      key={pkg.id}
                      className={`transition-colors ${
                        isDirty
                          ? "bg-amber-50/50 dark:bg-amber-500/5"
                          : "hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${networkBadgeClass(pkg.network)}`}
                          >
                            {networkLabel(pkg.network)}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">
                              {pkg.gbAmount} GB
                            </div>
                            <div className="text-[10px] text-slate-400">{pkg.name}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {pkg.retailPriceGHS != null ? formatGHS(pkg.retailPriceGHS) : "—"}
                      </td>

                      <td className="px-3 py-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={d.promoPrice}
                          onChange={(e) => updateDraft(pkg.id, { promoPrice: e.target.value })}
                          placeholder="No promo"
                          className="h-8 w-28 rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs font-bold text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </td>

                      <td className="px-3 py-3">
                        <input
                          type="text"
                          maxLength={40}
                          value={d.promoLabel}
                          onChange={(e) => updateDraft(pkg.id, { promoLabel: e.target.value })}
                          placeholder="e.g. Weekend Flash"
                          className="h-8 w-36 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={d.promoAudience}
                            onChange={(e) => {
                              const val = e.target.value as "ALL" | "SELECTED";
                              updateDraft(pkg.id, { promoAudience: val });
                              if (val === "SELECTED") {
                                setPickerPkgId(pkg.id);
                                setUserSearch("");
                              }
                            }}
                            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-semibold text-slate-800 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="ALL">All Users</option>
                            <option value="SELECTED">Selected Users</option>
                          </select>
                          {d.promoAudience === "SELECTED" && (
                            <button
                              type="button"
                              onClick={() => {
                                setPickerPkgId(pkg.id);
                                setUserSearch("");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 cursor-pointer whitespace-nowrap"
                            >
                              <Users className="h-3 w-3" />
                              {d.promoRecipientIds.length}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-col gap-0.5">
                          <input
                            type="datetime-local"
                            value={d.promoEndsAt}
                            onChange={(e) => updateDraft(pkg.id, { promoEndsAt: e.target.value })}
                            className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] text-slate-800 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          {isExpired && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-500">
                              <Clock className="h-2.5 w-2.5" /> Expired
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          disabled={!hasPromo}
                          onClick={() => updateDraft(pkg.id, { enabled: !d.enabled })}
                          className={`relative h-5 w-9 rounded-full transition-colors disabled:opacity-40 cursor-pointer ${
                            hasPromo && d.enabled
                              ? "bg-emerald-600"
                              : "bg-slate-300 dark:bg-slate-700"
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
                              hasPromo && d.enabled ? "left-[18px]" : "left-0.5"
                            }`}
                          />
                        </button>
                      </td>

                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => clearPromo(pkg.id)}
                          disabled={!hasPromo && !d.promoLabel && !d.promoEndsAt}
                          title="Clear promo"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-500 disabled:opacity-30 dark:hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Selected Users Picker Modal */}
      {pickerPkg && pickerDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Select Promo Recipients
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {networkLabel(pickerPkg.network)} {pickerPkg.gbAmount} GB ·{" "}
                  {pickerDraft.promoRecipientIds.length} selected
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerPkgId(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, email, username, or phone..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {searchingUsers ? (
                <div className="flex justify-center py-8">
                  <Spinner className="h-5 w-5 text-emerald-600" />
                </div>
              ) : userResults.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No users found.</p>
              ) : (
                userResults.map((u) => {
                  const selected = pickerDraft.promoRecipientIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleRecipient(pickerPkg.id, u.id)}
                      className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition cursor-pointer ${
                        selected
                          ? "bg-emerald-50/70 dark:bg-emerald-500/10"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                          {u.name} {u.username ? `(@${u.username})` : ""}
                        </div>
                        <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {u.email}
                          {u.phone ? ` · ${u.phone}` : ""}
                        </div>
                      </div>
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 dark:border-slate-600"
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button size="sm" onClick={() => setPickerPkgId(null)}>
                Done
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
