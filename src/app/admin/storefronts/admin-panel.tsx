"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { cleanDomain, buildStorefrontUrl } from "@/lib/storefront-utils";
import { useToast } from "@/components/toast";
import { Store, Wallet, Banknote, Search, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { EditStorefrontModal } from "@/components/admin/edit-storefront-modal";

interface StorefrontRow {
  id: string;
  userId: string;
  slug: string;
  name: string;
  status: string;
  isActive?: boolean;
  owner: string;
  availableBalance?: number;
  pendingBalance?: number;
  totalOrders?: number;
}
interface Candidate {
  id: string;
  label: string;
  name?: string;
  email?: string;
  username?: string | null;
  phone?: string | null;
  storeSlug?: string | null;
  storeStatus?: string | null;
}
interface WithdrawalRow {
  id: string;
  owner: string;
  amount: number; // GHS
  fee?: number;
  netAmount?: number;
  network: string;
  momoNumber: string;
  accountName: string;
  reference: string;
  status?: string;
  adminNote?: string | null;
  requestedAt?: string;
}
interface ApplicationRow {
  id: string;
  userId: string;
  name: string;
  slug: string;
  phone?: string | null;
  whatsappGroupLink?: string | null;
  owner: string;
  status: string;
  rejectionNote: string | null;
  requestedAt: string;
}

export function AdminStorefrontPanel({
  storefronts,
  candidates,
  pendingWithdrawals,
  recentWithdrawals = [],
  applications,
  initialStorefrontEnabled = true,
  initialAutoApprove = false,
}: {
  storefronts: StorefrontRow[];
  candidates: Candidate[];
  pendingWithdrawals: WithdrawalRow[];
  recentWithdrawals?: WithdrawalRow[];
  applications: ApplicationRow[];
  initialStorefrontEnabled?: boolean;
  initialAutoApprove?: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = React.useState<"storefronts" | "balances" | "withdrawals">("storefronts");
  const [balanceSearch, setBalanceSearch] = React.useState("");
  const storefrontDomain = cleanDomain(process.env.NEXT_PUBLIC_STOREFRONT_DOMAIN, "localhost:3000");
  const [storefrontsActive, setStorefrontsActive] = React.useState(initialStorefrontEnabled);
  const [togglingMaster, setTogglingMaster] = React.useState(false);
  const [autoApprove, setAutoApprove] = React.useState(initialAutoApprove);
  const [togglingAutoApprove, setTogglingAutoApprove] = React.useState(false);
  const [statusFilter, setStatusFilter] = React.useState<
    "ALL" | "ENABLED" | "PAUSED" | "SUSPENDED" | "PENDING" | "REJECTED" | "NOT_ENABLED"
  >("ALL");
  const [storeSearch, setStoreSearch] = React.useState("");
  const [selectedStoreIds, setSelectedStoreIds] = React.useState<Set<string>>(new Set());
  const [bulkStoreBusy, setBulkStoreBusy] = React.useState(false);
  const [editingStorefrontId, setEditingStorefrontId] = React.useState<string | null>(null);

  const statusCounts = React.useMemo(() => {
    const counts = {
      ALL: storefronts.length,
      ENABLED: 0,
      PAUSED: 0,
      SUSPENDED: 0,
      PENDING: 0,
      REJECTED: 0,
      NOT_ENABLED: 0,
    };
    for (const s of storefronts) {
      if (s.status === "ENABLED") {
        if (s.isActive === false) counts.PAUSED += 1;
        else counts.ENABLED += 1;
      } else if (s.status === "SUSPENDED") counts.SUSPENDED += 1;
      else if (s.status === "PENDING") counts.PENDING += 1;
      else if (s.status === "REJECTED") counts.REJECTED += 1;
      else if (s.status === "NOT_ENABLED") counts.NOT_ENABLED += 1;
    }
    return counts;
  }, [storefronts]);

  const [storeSort, setStoreSort] = React.useState<
    "default" | "available_desc" | "available_asc" | "pending_desc" | "pending_asc"
  >("default");

  const filteredStorefronts = React.useMemo(() => {
    const q = storeSearch.trim().toLowerCase();
    const list = storefronts.filter((s) => {
      if (statusFilter === "ENABLED" && !(s.status === "ENABLED" && s.isActive !== false)) return false;
      if (statusFilter === "PAUSED" && !(s.status === "ENABLED" && s.isActive === false)) return false;
      if (statusFilter === "SUSPENDED" && s.status !== "SUSPENDED") return false;
      if (statusFilter === "PENDING" && s.status !== "PENDING") return false;
      if (statusFilter === "REJECTED" && s.status !== "REJECTED") return false;
      if (statusFilter === "NOT_ENABLED" && s.status !== "NOT_ENABLED") return false;
      if (q) {
        const hay = `${s.name} ${s.slug} ${s.owner}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (storeSort === "available_desc") {
      return [...list].sort((a, b) => (b.availableBalance ?? 0) - (a.availableBalance ?? 0));
    }
    if (storeSort === "available_asc") {
      return [...list].sort((a, b) => (a.availableBalance ?? 0) - (b.availableBalance ?? 0));
    }
    if (storeSort === "pending_desc") {
      return [...list].sort((a, b) => (b.pendingBalance ?? 0) - (a.pendingBalance ?? 0));
    }
    if (storeSort === "pending_asc") {
      return [...list].sort((a, b) => (a.pendingBalance ?? 0) - (b.pendingBalance ?? 0));
    }
    return list;
  }, [storefronts, statusFilter, storeSearch, storeSort]);

  const allVisibleSelected =
    filteredStorefronts.length > 0 &&
    filteredStorefronts.every((s) => selectedStoreIds.has(s.id));

  const toggleSelectStore = (id: string) => {
    setSelectedStoreIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllStores = () => {
    if (allVisibleSelected) {
      setSelectedStoreIds((prev) => {
        const next = new Set(prev);
        for (const s of filteredStorefronts) next.delete(s.id);
        return next;
      });
    } else {
      setSelectedStoreIds((prev) => {
        const next = new Set(prev);
        for (const s of filteredStorefronts) next.add(s.id);
        return next;
      });
    }
  };

  const runBulkStoreAction = async (action: "SUSPEND" | "REACTIVATE" | "REMOVE") => {
    const ids = Array.from(selectedStoreIds);
    if (ids.length === 0) return;
    if (action === "REMOVE") {
      const ok = window.confirm(
        `Are you sure you want to permanently remove ${ids.length} storefront(s)? This deletes the storefront records, products, and reviews.`
      );
      if (!ok) return;
    }
    setBulkStoreBusy(true);
    try {
      const res = await fetch("/api/admin/storefronts/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids, action }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(d?.error || `Bulk ${action.toLowerCase()} failed`, "error");
        return;
      }
      const label =
        action === "SUSPEND"
          ? "suspended"
          : action === "REACTIVATE"
          ? "re-enabled"
          : "removed";
      toast(`${d.count ?? ids.length} storefront(s) ${label}.`, "success");
      setSelectedStoreIds(new Set());
      router.refresh();
    } catch {
      toast("Network error running bulk action", "error");
    } finally {
      setBulkStoreBusy(false);
    }
  };
  const [userId, setUserId] = React.useState("");
  const [userQuery, setUserQuery] = React.useState("");
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [selectedCandidate, setSelectedCandidate] = React.useState<Candidate | null>(null);
  const [slug, setSlug] = React.useState("");
  const pickerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  const filteredCandidates = React.useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    if (!q) return candidates.slice(0, 15);
    return candidates
      .filter((c) =>
        [c.name, c.email, c.username, c.phone, c.storeSlug, c.label]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      )
      .slice(0, 20);
  }, [candidates, userQuery]);

  const pickCandidate = (c: Candidate) => {
    setSelectedCandidate(c);
    setUserId(c.id);
    setUserQuery(`${c.name || c.label}${c.email ? ` (${c.email})` : ""}`);
    setSlug(c.storeSlug || "");
    setDropdownOpen(false);
  };
  const [notes, setNotes] = React.useState<Record<string, string>>({});
  const [approveSlugs, setApproveSlugs] = React.useState<Record<string, string>>({});
  const [msg, setMsgState] = React.useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const setMsg = React.useCallback(
    (next: { kind: "ok" | "err"; text: string } | null) => {
      setMsgState(next);
      if (next) toast(next.text, next.kind === "ok" ? "success" : "error");
    },
    [toast]
  );
  const [busy, setBusy] = React.useState(false);
  const [approvingAppId, setApprovingAppId] = React.useState<string | null>(null);
  const [bulkApproving, setBulkApproving] = React.useState(false);
  const [selectedAppIds, setSelectedAppIds] = React.useState<Set<string>>(new Set());

  const [appFilter, setAppFilter] = React.useState<"ALL" | "PENDING" | "REJECTED">("ALL");

  const pendingApps = React.useMemo(
    () => applications.filter((a) => a.status === "PENDING"),
    [applications]
  );
  const allPendingSelected =
    pendingApps.length > 0 && pendingApps.every((a) => selectedAppIds.has(a.id));

  const toggleAppSelection = (id: string) => {
    setSelectedAppIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllPending = () => {
    if (allPendingSelected) {
      setSelectedAppIds(new Set());
    } else {
      setSelectedAppIds(new Set(pendingApps.map((a) => a.id)));
    }
  };

  async function approveSingleApp(a: ApplicationRow) {
    setApprovingAppId(a.id);
    toast(`Approving ${a.name}…`, "info");
    try {
      const ok = await call(
        "/api/admin/storefronts",
        { userId: a.userId, action: "APPROVE", slug: approveSlugs[a.id] ?? a.slug },
        `Approved ${a.name} — store is live.`
      );
      if (ok) {
        setSelectedAppIds((prev) => {
          const next = new Set(prev);
          next.delete(a.id);
          return next;
        });
      }
    } finally {
      setApprovingAppId(null);
    }
  }

  async function bulkApproveApps(targets: ApplicationRow[]) {
    if (targets.length === 0) return;
    setBulkApproving(true);
    setBusy(true);
    setMsgState(null);
    toast(`Approving ${targets.length} storefront${targets.length === 1 ? "" : "s"}…`, "info");
    let okCount = 0;
    const errors: string[] = [];
    try {
      for (const a of targets) {
        try {
          const res = await fetch("/api/admin/storefronts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              userId: a.userId,
              action: "APPROVE",
              slug: approveSlugs[a.id] ?? a.slug,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            errors.push(`${a.name}: ${data?.error || "failed"}`);
          } else {
            okCount += 1;
          }
        } catch {
          errors.push(`${a.name}: network error`);
        }
      }
      setSelectedAppIds(new Set());
      if (errors.length === 0) {
        setMsg({
          kind: "ok",
          text: `Approved ${okCount} storefront${okCount === 1 ? "" : "s"} — stores are live.`,
        });
      } else if (okCount > 0) {
        setMsg({
          kind: "ok",
          text: `Approved ${okCount} storefront${okCount === 1 ? "" : "s"}. ${errors.length} failed: ${errors.join("; ")}`,
        });
      } else {
        setMsg({
          kind: "err",
          text: `Bulk approve failed: ${errors.join("; ")}`,
        });
      }
      router.refresh();
    } finally {
      setBulkApproving(false);
      setBusy(false);
    }
  }

  const totalAvailableBalance = React.useMemo(
    () => storefronts.reduce((sum, s) => sum + (s.availableBalance ?? 0), 0),
    [storefronts]
  );
  const totalPendingBalance = React.useMemo(
    () => storefronts.reduce((sum, s) => sum + (s.pendingBalance ?? 0), 0),
    [storefronts]
  );
  const activeStorefrontsCount = React.useMemo(
    () => storefronts.filter((s) => s.status === "ENABLED").length,
    [storefronts]
  );
  const filteredBalances = React.useMemo(() => {
    const q = balanceSearch.trim().toLowerCase();
    const list = q
      ? storefronts.filter((s) =>
          [s.name, s.slug, s.owner, s.status].some((v) => v.toLowerCase().includes(q))
        )
      : [...storefronts];
    return list.sort((a, b) => (b.availableBalance ?? 0) - (a.availableBalance ?? 0));
  }, [storefronts, balanceSearch]);

  async function toggleMasterStorefronts() {
    setTogglingMaster(true);
    setMsg(null);
    try {
      const nextVal = !storefrontsActive;
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storefront_feature_enabled: nextVal ? "true" : "false" }),
      });
      if (!res.ok) throw new Error("Failed to update master storefront status");
      setStorefrontsActive(nextVal);
      setMsg({
        kind: "ok",
        text: nextVal
          ? "All storefronts have been enabled successfully."
          : "All storefronts have been disabled (maintenance mode active).",
      });
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Failed to update storefronts" });
    } finally {
      setTogglingMaster(false);
    }
  }

  async function toggleAutoApprove() {
    setTogglingAutoApprove(true);
    setMsg(null);
    try {
      const nextVal = !autoApprove;
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storefront_auto_approve: nextVal ? "true" : "false" }),
      });
      if (!res.ok) throw new Error("Failed to update auto-approve setting");
      setAutoApprove(nextVal);
      const text = nextVal
        ? "Auto-approve enabled — new storefront requests will be approved immediately."
        : "Auto-approve disabled — new storefront requests require manual admin approval.";
      toast(text, "success");
      setMsg({ kind: "ok", text });
      router.refresh();
    } catch (e) {
      const text = e instanceof Error ? e.message : "Failed to update auto-approve setting";
      toast(text, "error");
      setMsg({ kind: "err", text });
    } finally {
      setTogglingAutoApprove(false);
    }
  }

  async function call(url: string, body: unknown, okText: string) {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed");
      setMsg({ kind: "ok", text: okText });
      router.refresh();
      return true;
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Action failed" });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function enable(e: React.FormEvent) {
    e.preventDefault();
    if (!userId) {
      setMsg({ kind: "err", text: "Search and select a customer first." });
      return;
    }
    const ok = await call(
      "/api/admin/storefronts",
      { userId, action: "ENABLE", slug: slug || undefined },
      selectedCandidate?.storeSlug ? "Storefront re-enabled." : "Storefront enabled."
    );
    if (ok) {
      setSlug("");
      setUserId("");
      setUserQuery("");
      setSelectedCandidate(null);
    }
  }

  async function setStatus(sf: StorefrontRow, action: "SUSPEND" | "REVOKE" | "REACTIVATE") {
    await call(
      "/api/admin/storefronts",
      { userId: sf.userId, action },
      `Storefront ${
        action === "SUSPEND"
          ? "suspended"
          : action === "REACTIVATE"
          ? "re-enabled"
          : "revoked"
      }.`
    );
  }

  async function reviewWithdrawal(id: string, action: "APPROVE" | "REJECT") {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/storefront/withdrawals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action, adminNote: notes[id] ?? "" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Action failed");
      setMsg({ kind: "ok", text: `Withdrawal ${action === "APPROVE" ? "approved — wallet debited" : "rejected"}.` });
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Action failed" });
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "h-10 w-full rounded-xl border border-[#E6E1D8] px-3 text-sm text-[#14181F] placeholder:text-[#5A6270] dark:border-[#2A3441] dark:bg-transparent dark:text-[#F4F6F8] dark:placeholder:text-[#98A2B3]";

  return (
    <div className="space-y-6">
      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[#E6E1D8] bg-white p-4 dark:border-[#2A3441] dark:bg-[#151B23]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Total Balance</p>
          <p className="mt-1 font-mono text-xl font-black text-[#0B6E4F] dark:text-[#10B981]">
            GHS {totalAvailableBalance.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E1D8] bg-white p-4 dark:border-[#2A3441] dark:bg-[#151B23]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Pending Balance</p>
          <p className="mt-1 font-mono text-xl font-black text-[#D97706] dark:text-[#F59E0B]">
            GHS {totalPendingBalance.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E1D8] bg-white p-4 dark:border-[#2A3441] dark:bg-[#151B23]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Active Shops</p>
          <p className="mt-1 font-mono text-xl font-black text-[#14181F] dark:text-[#F4F6F8]">
            {activeStorefrontsCount} <span className="text-xs font-normal text-[#5A6270] dark:text-[#98A2B3]">/ {storefronts.length}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-[#E6E1D8] bg-white p-4 dark:border-[#2A3441] dark:bg-[#151B23]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">Pending Payouts</p>
          <p className="mt-1 font-mono text-xl font-black text-[#0B6E4F] dark:text-[#10B981]">
            {pendingWithdrawals.length}
          </p>
        </div>
      </div>

      {/* Sub-Tabs: Storefronts | Balances | Withdrawals */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#E6E1D8] pb-3 dark:border-[#2A3441]">
        {(
          [
            { id: "storefronts", label: "Shops", icon: Store, count: storefronts.length },
            { id: "balances", label: "Balances", icon: Wallet, count: storefronts.length },
            { id: "withdrawals", label: "Payouts", icon: Banknote, count: pendingWithdrawals.length },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                isActive
                  ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                  : "border border-[#E6E1D8] bg-white text-[#5A6270] hover:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isActive
                    ? "bg-white/20 text-white dark:text-[#0D1117]"
                    : tab.id === "withdrawals" && tab.count > 0
                      ? "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/20 dark:text-[#F59E0B]"
                      : "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {activeTab === "balances" && (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A6270] dark:text-[#98A2B3]" />
            <input
              value={balanceSearch}
              onChange={(e) => setBalanceSearch(e.target.value)}
              placeholder="Search shop, link, owner..."
              className={`${inputCls} pl-9`}
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#E6E1D8] bg-white dark:border-[#2A3441] dark:bg-[#151B23]">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F2EFE9] text-xs uppercase text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                <tr>
                  <th className="px-4 py-2.5">Shop</th>
                  <th className="px-4 py-2.5">Owner</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Available</th>
                  <th className="px-4 py-2.5 text-right">Pending</th>
                  <th className="px-4 py-2.5 text-right">Orders</th>
                </tr>
              </thead>
              <tbody>
                {filteredBalances.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[#5A6270] dark:text-[#98A2B3]">
                      No matching shops found.
                    </td>
                  </tr>
                )}
                {filteredBalances.map((s) => (
                  <tr key={s.id} className="border-t border-[#E6E1D8] dark:border-[#2A3441]">
                    <td className="px-4 py-2.5">
                      <a
                        href={buildStorefrontUrl(s.slug, storefrontDomain)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-[#0B6E4F] hover:underline dark:text-[#10B981]"
                      >
                        <span>{s.name}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                      <p className="font-mono text-[11px] text-[#5A6270] dark:text-[#98A2B3]">/{s.slug}</p>
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#5A6270] dark:text-[#98A2B3]">{s.owner}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          s.status === "ENABLED"
                            ? "bg-emerald-100 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                            : s.status === "SUSPENDED"
                              ? "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]"
                              : s.status === "REJECTED"
                                ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                                : "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-[#0B6E4F] dark:text-[#10B981]">
                      GHS {(s.availableBalance ?? 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-[#D97706] dark:text-[#F59E0B]">
                      GHS {(s.pendingBalance ?? 0).toFixed(2)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs text-[#5A6270] dark:text-[#98A2B3]">
                      {s.totalOrders ?? 0}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "withdrawals" && (
        <div className="space-y-6">
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#5A6270] dark:text-[#98A2B3]">
                Pending Payouts ({pendingWithdrawals.length})
              </h2>
              <a
                href="/admin/storefronts/withdrawals"
                className="text-xs font-semibold text-[#0B6E4F] hover:underline dark:text-[#10B981]"
              >
                Open Payouts Page →
              </a>
            </div>
            <div className="space-y-3">
              {pendingWithdrawals.length === 0 && (
                <p className="rounded-xl border border-dashed border-[#E6E1D8] p-6 text-center text-sm text-[#5A6270] dark:border-[#2A3441] dark:text-[#98A2B3]">
                  No payout requests waiting.
                </p>
              )}
              {pendingWithdrawals.map((w) => (
                <div
                  key={w.id}
                  className="rounded-2xl border border-[#E6E1D8] bg-white p-4 dark:border-[#2A3441] dark:bg-[#151B23]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#14181F] dark:text-[#F4F6F8] font-mono">
                        GHS {w.amount.toFixed(2)}{" "}
                        {w.netAmount != null && w.fee != null && w.fee > 0 && (
                          <span className="text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                            (Net: GHS {w.netAmount.toFixed(2)} · Fee: GHS {w.fee.toFixed(2)})
                          </span>
                        )}
                        {" · "}
                        {w.network} {w.momoNumber}
                      </p>
                      <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
                        {w.owner} · {w.accountName} · Ref {w.reference}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={notes[w.id] ?? ""}
                        onChange={(e) => setNotes((n) => ({ ...n, [w.id]: e.target.value }))}
                        placeholder="Note (optional)"
                        className="h-9 w-44 rounded-xl border border-[#E6E1D8] px-3 text-xs text-[#14181F] placeholder:text-[#5A6270] dark:border-[#2A3441] dark:bg-transparent dark:text-[#F4F6F8] dark:placeholder:text-[#98A2B3]"
                      />
                      <button
                        type="button"
                        onClick={() => reviewWithdrawal(w.id, "APPROVE")}
                        disabled={busy}
                        className="h-9 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        Approve &amp; Pay
                      </button>
                      <button
                        type="button"
                        onClick={() => reviewWithdrawal(w.id, "REJECT")}
                        disabled={busy}
                        className="h-9 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {recentWithdrawals.length > 0 && (
            <section className="space-y-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#5A6270] dark:text-[#98A2B3]">
                Recent Payouts ({recentWithdrawals.length})
              </h2>
              <div className="overflow-x-auto rounded-2xl border border-[#E6E1D8] bg-white dark:border-[#2A3441] dark:bg-[#151B23]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F2EFE9] uppercase text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                    <tr>
                      <th className="px-4 py-2">Ref</th>
                      <th className="px-4 py-2">Owner</th>
                      <th className="px-4 py-2">MoMo</th>
                      <th className="px-4 py-2 text-right">Amount</th>
                      <th className="px-4 py-2 text-right">Net Payout</th>
                      <th className="px-4 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentWithdrawals.map((w) => (
                      <tr key={w.id} className="border-t border-[#E6E1D8] dark:border-[#2A3441]">
                        <td className="px-4 py-2 font-mono">{w.reference}</td>
                        <td className="px-4 py-2">{w.owner}</td>
                        <td className="px-4 py-2 font-mono">
                          {w.network} {w.momoNumber}
                        </td>
                        <td className="px-4 py-2 text-right font-mono font-semibold">
                          GHS {w.amount.toFixed(2)}
                        </td>
                        <td className="px-4 py-2 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          GHS {(w.netAmount ?? w.amount).toFixed(2)}
                        </td>
                        <td className="px-4 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              w.status === "APPROVED"
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                            }`}
                          >
                            {w.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === "storefronts" && (
      <div className="space-y-6">
      {msg && (
        <p className={`rounded-lg px-3 py-2 text-sm ${msg.kind === "ok" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"}`}>
          {msg.text}
        </p>
      )}

      {/* Master Storefront Killswitch Card */}
      <div className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 transition ${
        storefrontsActive
          ? "border-emerald-200 bg-emerald-50/50 dark:border-emerald-500/20 dark:bg-emerald-500/5"
          : "border-amber-300 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10"
      }`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${storefrontsActive ? "bg-emerald-500 animate-pulse" : "bg-amber-500"}`} />
            <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
              All Shops Status: {storefrontsActive ? "Online" : "Turned Off"}
            </h3>
          </div>
          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
            {storefrontsActive
              ? "All customer shops are online and taking orders."
              : "All customer shops are currently turned off."}
          </p>
        </div>
        <button
          type="button"
          disabled={busy || togglingMaster}
          onClick={toggleMasterStorefronts}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
            storefrontsActive
              ? "bg-amber-600 text-white hover:bg-amber-700"
              : "bg-[#0B6E4F] text-white hover:bg-[#08563D]"
          }`}
        >
          {togglingMaster ? "Updating…" : storefrontsActive ? "Turn Off All Shops" : "Turn On All Shops"}
        </button>
      </div>

      {/* Auto-Approve Storefront Requests Card */}
      <div className={`rounded-2xl border p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 transition ${
        autoApprove
          ? "border-[#0B6E4F]/30 bg-[#0B6E4F]/5 dark:border-[#10B981]/30 dark:bg-[#10B981]/5"
          : "border-[#E6E1D8] bg-[#FAF9F6] dark:border-[#2A3441] dark:bg-[#1D2530]/40"
      }`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className={`inline-block h-2.5 w-2.5 rounded-full ${autoApprove ? "bg-[#0B6E4F] dark:bg-[#10B981] animate-pulse" : "bg-[#5A6270]"}`} />
            <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
              Auto-Approve New Shops: {autoApprove ? "ON" : "OFF (Manual Check)"}
            </h3>
          </div>
          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
            {autoApprove
              ? "New shop requests are approved right away."
              : "New shop requests wait here for you to approve."}
          </p>
        </div>
        <button
          type="button"
          disabled={busy || togglingAutoApprove}
          onClick={toggleAutoApprove}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition shadow-sm ${
            autoApprove
              ? "bg-[#14181F] text-white hover:bg-[#2A3441] dark:bg-[#1D2530] dark:hover:bg-[#2A3441]"
              : "bg-[#0B6E4F] text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117]"
          }`}
        >
          {togglingAutoApprove ? "Updating…" : autoApprove ? "Turn Off Auto-Approve" : "Turn On Auto-Approve"}
        </button>
      </div>

      {/* Store applications (user-submitted) */}
      <section>
        {(() => {
          const rejectedApps = applications.filter((a) => a.status === "REJECTED");
          const sortedApps = [...applications].sort((a, b) => {
            if (a.status === b.status) return 0;
            if (a.status === "PENDING") return -1;
            if (b.status === "PENDING") return 1;
            return 0;
          });
          const visibleApps =
            appFilter === "ALL"
              ? sortedApps
              : sortedApps.filter((a) => a.status === appFilter);

          return (
            <>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-sm font-bold uppercase tracking-wide text-[#5A6270] dark:text-[#98A2B3]">
                    Shop Requests ({pendingApps.length} pending)
                  </h2>
                  {applications.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "ALL", label: "All", count: applications.length },
                          { id: "PENDING", label: "Pending", count: pendingApps.length },
                          { id: "REJECTED", label: "Rejected", count: rejectedApps.length },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setAppFilter(f.id)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                            appFilter === f.id
                              ? f.id === "PENDING"
                                ? "bg-sky-600 text-white"
                                : f.id === "REJECTED"
                                ? "bg-red-600 text-white"
                                : "bg-[#14181F] text-white dark:bg-[#F4F6F8] dark:text-[#0D1117]"
                              : "bg-[#F2EFE9] text-[#5A6270] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                          }`}
                        >
                          {f.label} ({f.count})
                        </button>
                      ))}
                    </div>
                  )}
                  {pendingApps.length > 0 && appFilter !== "REJECTED" && (
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={allPendingSelected}
                        onChange={toggleSelectAllPending}
                        className="h-3.5 w-3.5 rounded border-[#E6E1D8] accent-[#0B6E4F] dark:border-[#2A3441]"
                      />
                      Select all
                    </label>
                  )}
                </div>
                {pendingApps.length > 0 && appFilter !== "REJECTED" && (
                  <div className="flex flex-wrap items-center gap-2">
                    {selectedAppIds.size > 0 && (
                      <button
                        type="button"
                        disabled={busy || bulkApproving}
                        onClick={() =>
                          bulkApproveApps(pendingApps.filter((a) => selectedAppIds.has(a.id)))
                        }
                        className="h-8 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        {bulkApproving
                          ? "Approving…"
                          : `Approve Selected (${selectedAppIds.size})`}
                      </button>
                    )}
                    {pendingApps.length > 1 && selectedAppIds.size === 0 && (
                      <button
                        type="button"
                        disabled={busy || bulkApproving}
                        onClick={() => bulkApproveApps(pendingApps)}
                        className="h-8 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        {bulkApproving
                          ? "Approving…"
                          : `Approve All (${pendingApps.length})`}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="space-y-3">
                {visibleApps.length === 0 && (
                  <p className="rounded-xl border border-dashed border-[#E6E1D8] p-6 text-center text-sm text-[#5A6270] dark:border-[#2A3441] dark:text-[#98A2B3]">
                    {applications.length === 0
                      ? "No shop requests yet. Users can apply from their dashboard."
                      : `No ${appFilter.toLowerCase()} shop requests.`}
                  </p>
                )}
                {visibleApps.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-2xl border p-4 ${
                      a.status === "REJECTED"
                        ? "border-red-200/70 bg-red-50/30 dark:border-red-500/20 dark:bg-red-500/5"
                        : "border-[#E6E1D8] bg-white dark:border-[#2A3441] dark:bg-[#151B23]"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-start gap-3">
                        {a.status === "PENDING" && (
                          <input
                            type="checkbox"
                            checked={selectedAppIds.has(a.id)}
                            onChange={() => toggleAppSelection(a.id)}
                            className="mt-1 h-4 w-4 rounded border-[#E6E1D8] accent-[#0B6E4F] dark:border-[#2A3441] cursor-pointer"
                            aria-label={`Select ${a.name}`}
                          />
                        )}
                        <div>
                          <p className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                            {a.name}
                            <span
                              className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                                a.status === "PENDING"
                                  ? "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300"
                                  : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                              }`}
                            >
                              {a.status === "PENDING" ? "Under review" : "Rejected"}
                            </span>
                          </p>
                          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                            {a.owner} · applied {a.requestedAt}
                            {a.rejectionNote ? ` · last note: “${a.rejectionNote}”` : ""}
                          </p>
                          {(a.phone || a.whatsappGroupLink) && (
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                              {a.phone && (
                                <span className="text-[#5A6270] dark:text-[#98A2B3]">
                                  <strong>Tel:</strong> {a.phone}
                                </span>
                              )}
                              {a.whatsappGroupLink && (
                                <a
                                  href={a.whatsappGroupLink}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-semibold text-[#0B6E4F] hover:underline dark:text-[#10B981]"
                                >
                                  WhatsApp Group Link ↗
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      {a.status === "PENDING" ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#5A6270] dark:text-[#98A2B3]">/store/</span>
                            <input
                              value={approveSlugs[a.id] ?? a.slug}
                              onChange={(e) =>
                                setApproveSlugs((s) => ({ ...s, [a.id]: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }))
                              }
                              className={`${inputCls} h-9 w-48 pl-14 text-xs`}
                              aria-label="Public shop address"
                            />
                          </div>
                          <button
                            onClick={() => approveSingleApp(a)}
                            disabled={busy || bulkApproving}
                            className="h-9 rounded-xl bg-[#0B6E4F] px-3 text-xs font-semibold text-white hover:bg-[#08563D] disabled:opacity-50 cursor-pointer"
                          >
                            {approvingAppId === a.id ? "Approving…" : "Approve"}
                          </button>
                          <input
                            value={notes[a.id] ?? ""}
                            onChange={(e) => setNotes((n) => ({ ...n, [a.id]: e.target.value }))}
                            placeholder="Reason (optional)"
                            className="h-9 w-40 rounded-xl border border-[#E6E1D8] px-3 text-xs text-[#14181F] placeholder:text-[#5A6270] dark:border-[#2A3441] dark:bg-transparent dark:text-[#F4F6F8] dark:placeholder:text-[#98A2B3]"
                          />
                          <button
                            onClick={() => call("/api/admin/storefronts", { userId: a.userId, action: "REJECT", note: notes[a.id] ?? "" }, "Request rejected.")}
                            disabled={busy}
                            className="h-9 rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#5A6270] dark:text-[#98A2B3]">The user can re-apply from their dashboard.</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          );
        })()}
      </section>

      {/* Enable form with searchable customer picker */}
      <form onSubmit={enable} className="space-y-3 rounded-2xl border border-[#E6E1D8] bg-white p-4 dark:border-[#2A3441] dark:bg-[#151B23]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#5A6270] dark:text-[#98A2B3]">Turn on a shop</h2>
          {selectedCandidate?.storeStatus && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                selectedCandidate.storeStatus === "ENABLED"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : selectedCandidate.storeStatus === "REJECTED"
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
              }`}
            >
              Existing store: {selectedCandidate.storeStatus}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div ref={pickerRef} className="relative flex-1 min-w-60">
            <input
              type="text"
              value={userQuery}
              onFocus={() => setDropdownOpen(true)}
              onChange={(e) => {
                setUserQuery(e.target.value);
                setUserId("");
                setSelectedCandidate(null);
                setDropdownOpen(true);
              }}
              placeholder="Search phone, email, username, or name..."
              className={`${inputCls} dark:bg-[#151B23]`}
            />
            {dropdownOpen && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-[#E6E1D8] bg-white shadow-xl dark:border-[#2A3441] dark:bg-[#151B23]">
                {filteredCandidates.length === 0 ? (
                  <p className="px-3 py-3 text-xs text-[#5A6270] dark:text-[#98A2B3]">No matching users found.</p>
                ) : (
                  filteredCandidates.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => pickCandidate(c)}
                      className="flex w-full items-center justify-between gap-2 border-b border-[#E6E1D8] px-3 py-2 text-left text-xs transition hover:bg-[#FAF9F6] dark:border-[#2A3441] dark:hover:bg-[#1D2530] cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-[#14181F] dark:text-[#F4F6F8] truncate">
                          {c.name || c.label}
                          {c.username ? (
                            <span className="ml-1.5 font-mono text-[11px] text-[#0B6E4F] dark:text-[#10B981]">
                              @{c.username}
                            </span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] truncate">
                          {[c.email, c.phone].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      {c.storeSlug ? (
                        <span className="shrink-0 rounded-full bg-[#F2EFE9] px-2 py-0.5 text-[10px] font-bold text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                          {c.storeStatus}: /{c.storeSlug}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-[#0B6E4F] dark:bg-[#10B981]/10 dark:text-[#10B981]">
                          No shop
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="relative flex-1 min-w-56">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#5A6270] dark:text-[#98A2B3]">/store/</span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))}
              placeholder="shop-address e.g. kofi-data"
              pattern="[a-z0-9][a-z0-9-]{2,31}"
              required
              className={`${inputCls} pl-16`}
            />
          </div>

          <button
            type="submit"
            disabled={busy || !userId}
            className="h-10 rounded-xl bg-[#0B6E4F] px-5 text-sm font-semibold text-white hover:bg-[#08563D] disabled:opacity-50 cursor-pointer"
          >
            {selectedCandidate?.storeSlug ? "Enable / Update" : "Enable"}
          </button>
        </div>
      </form>

      {/* Storefront filters & search */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: "ALL", label: "All" },
              { id: "ENABLED", label: "Enabled" },
              { id: "PAUSED", label: "Paused by user" },
              { id: "SUSPENDED", label: "Suspended" },
              { id: "PENDING", label: "Pending" },
              { id: "REJECTED", label: "Rejected" },
              { id: "NOT_ENABLED", label: "Revoked" },
            ] as const).map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                      : "bg-[#F2EFE9] text-[#5A6270] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3] dark:hover:bg-[#2A3441]"
                  }`}
                >
                  {f.label} ({statusCounts[f.id]})
                </button>
              );
            })}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-[#5A6270] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={storeSearch}
              onChange={(e) => setStoreSearch(e.target.value)}
              placeholder="Search shop, link, owner..."
              className="h-9 w-full rounded-xl border border-[#E6E1D8] bg-white pl-8 pr-3 text-xs text-[#14181F] placeholder:text-[#5A6270] focus:border-[#0B6E4F] focus:outline-none dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8]"
            />
          </div>
          <select
            value={storeSort}
            onChange={(e) => setStoreSort(e.target.value as typeof storeSort)}
            aria-label="Sort shops"
            className="h-9 rounded-xl border border-[#E6E1D8] bg-white px-3 text-xs font-semibold text-[#14181F] focus:border-[#0B6E4F] focus:outline-none dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] cursor-pointer"
          >
            <option value="default">Sort: Default</option>
            <option value="available_desc">Available: High → Low</option>
            <option value="available_asc">Available: Low → High</option>
            <option value="pending_desc">Pending Clearance: High → Low</option>
            <option value="pending_asc">Pending Clearance: Low → High</option>
          </select>
        </div>

        {/* Bulk action bar */}
        {selectedStoreIds.size > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0B6E4F]/30 bg-[#0B6E4F]/5 px-4 py-2.5 dark:border-[#10B981]/30 dark:bg-[#10B981]/10">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B6E4F] dark:text-[#10B981]">
              <span>{selectedStoreIds.size} shop(s) selected</span>
              <button
                type="button"
                onClick={() => setSelectedStoreIds(new Set())}
                className="font-normal underline text-[#0B6E4F] dark:text-[#10B981] cursor-pointer"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={bulkStoreBusy}
                onClick={() => runBulkStoreAction("SUSPEND")}
                className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
              >
                Pause Selected
              </button>
              <button
                type="button"
                disabled={bulkStoreBusy}
                onClick={() => runBulkStoreAction("REACTIVATE")}
                className="rounded-xl bg-[#0B6E4F] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#08563D] disabled:opacity-50 cursor-pointer"
              >
                Enable Selected
              </button>
              <button
                type="button"
                disabled={bulkStoreBusy}
                onClick={() => runBulkStoreAction("REMOVE")}
                className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Selected
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Storefront list */}
      <div className="overflow-x-auto rounded-2xl border border-[#E6E1D8] bg-white dark:border-[#2A3441] dark:bg-[#151B23]">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#F2EFE9] text-xs uppercase text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]">
            <tr>
              <th className="px-3 py-2 w-8">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleSelectAllStores}
                  className="rounded border-[#E6E1D8] accent-[#0B6E4F]"
                />
              </th>
              <th className="px-4 py-2">Owner</th>
              <th className="px-4 py-2">Shop</th>
              <th className="px-4 py-2 text-right">
                <button
                  type="button"
                  onClick={() =>
                    setStoreSort((prev) =>
                      prev === "available_desc" ? "available_asc" : "available_desc"
                    )
                  }
                  className="inline-flex items-center gap-1 uppercase hover:text-[#0B6E4F] dark:hover:text-[#10B981] cursor-pointer"
                >
                  Available
                  {storeSort === "available_desc" ? " ↓" : storeSort === "available_asc" ? " ↑" : ""}
                </button>
              </th>
              <th className="px-4 py-2 text-right whitespace-nowrap">
                <button
                  type="button"
                  onClick={() =>
                    setStoreSort((prev) =>
                      prev === "pending_desc" ? "pending_asc" : "pending_desc"
                    )
                  }
                  className="inline-flex items-center gap-1 uppercase hover:text-[#0B6E4F] dark:hover:text-[#10B981] cursor-pointer"
                >
                  Pending Clearance
                  {storeSort === "pending_desc" ? " ↓" : storeSort === "pending_asc" ? " ↑" : ""}
                </button>
              </th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredStorefronts.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-6 text-center text-[#5A6270] dark:text-[#98A2B3]">No shops match the current filter</td></tr>
            )}
            {filteredStorefronts.map((s) => (
              <tr key={s.id} className="border-t border-[#E6E1D8] dark:border-[#2A3441]">
                <td className="px-3 py-2">
                  <input
                    type="checkbox"
                    checked={selectedStoreIds.has(s.id)}
                    onChange={() => toggleSelectStore(s.id)}
                    className="rounded border-[#E6E1D8] accent-[#0B6E4F]"
                  />
                </td>
                <td className="px-4 py-2">{s.owner}</td>
                <td className="px-4 py-2">
                  <a
                    href={buildStorefrontUrl(s.slug, storefrontDomain)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-[#0B6E4F] hover:underline dark:text-[#10B981]"
                  >
                    {storefrontDomain}/{s.slug}
                  </a>
                  <span className="ml-2 text-[#5A6270] dark:text-[#98A2B3]">{s.name}</span>
                </td>
                <td className="px-4 py-2 text-right font-mono text-xs font-bold text-[#0B6E4F] dark:text-[#10B981] whitespace-nowrap">
                  GHS {(s.availableBalance ?? 0).toFixed(2)}
                </td>
                <td className="px-4 py-2 text-right font-mono text-xs font-semibold text-[#D97706] dark:text-[#F59E0B] whitespace-nowrap">
                  GHS {(s.pendingBalance ?? 0).toFixed(2)}
                </td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.status === "ENABLED" ? "bg-emerald-100 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]" : s.status === "SUSPENDED" ? "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]" : s.status === "PENDING" ? "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" : s.status === "REJECTED" ? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300" : "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]"}`}>
                      {s.status}
                    </span>
                    {s.status === "ENABLED" && s.isActive === false && (
                      <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-medium text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]">
                        Paused by user
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingStorefrontId(s.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E6E1D8] bg-white px-2.5 py-1 text-xs font-semibold text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:hover:bg-[#2A3441] cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    {s.status === "ENABLED" ? (
                      <button onClick={() => setStatus(s, "SUSPEND")} disabled={busy} className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-400 disabled:opacity-50 cursor-pointer">
                        Suspend
                      </button>
                    ) : s.status === "SUSPENDED" ? (
                      <>
                        <button
                          onClick={() => setStatus(s, "REACTIVATE")}
                          disabled={busy}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                        >
                          Re-enable
                        </button>
                        <button
                          onClick={() => setStatus(s, "REVOKE")}
                          disabled={busy}
                          className="rounded-lg bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 cursor-pointer"
                        >
                          Revoke
                        </button>
                      </>
                    ) : s.status === "NOT_ENABLED" || s.status === "REJECTED" ? (
                      <button
                        onClick={() => setStatus(s, "REACTIVATE")}
                        disabled={busy}
                        className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
                      >
                        Re-enable
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
      )}

      <EditStorefrontModal
        storefrontId={editingStorefrontId}
        onClose={() => setEditingStorefrontId(null)}
        onSaved={() => router.refresh()}
      />
    </div>
  );
}
