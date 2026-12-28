"use client";

import * as React from "react";
import Link from "next/link";
import {
  Share2,
  Users,
  Wallet,
  ArrowUpRight,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  DollarSign,
  Copy,
  Check,
  Pencil,
  Package,
  Layers,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Eye,
  AlertCircle,
  Banknote,
  X,
  ShieldAlert,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";
import { UserTrackerModal } from "@/components/admin/user-tracker-modal";

interface SubAgentItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  status: string;
  balance: number;
  ordersCount: number;
  createdAt: string;
  totalSpend?: number;
}

interface MainAffiliateItem {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  status: string;
  affiliateCode: string | null;
  affiliateBalance: number;
  totalCommissionsEarned: number;
  subAgentsCount: number;
  customPricesCount: number;
  createdAt: string;
  subAgents: SubAgentItem[];
}

interface AffiliatePricingItem {
  packageId: string;
  packageName: string;
  network: string;
  gbAmount: number;
  retailPrice?: number | null;
  agentBaseCost: number;
  subAgentWholesalePrice: number;
  agentProfitMargin: number;
  updatedAt: string;
}

interface AffiliateCommissionItem {
  id: string;
  amount: number;
  sourceUserName: string;
  sourceUserEmail: string;
  subAgentCost: number;
  agentCost: number;
  status: string;
  createdAt: string;
}

interface AffiliateWithdrawalItem {
  id: string;
  amount: number;
  netAmount: number;
  status: string;
  reference?: string | null;
  payoutMethod: string;
  network?: string | null;
  momoNumber?: string | null;
  createdAt: string;
  processedAt?: string | null;
}

export default function AdminAffiliatesPage() {
  const { toast } = useToast();

  const [activeTab, setActiveTab] = React.useState<"hierarchy" | "subagents" | "withdrawals">("hierarchy");
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const [stats, setStats] = React.useState<{
    totalMainAffiliates: number;
    totalSubAgents: number;
    totalCommissionsEarned: number;
    totalCommissionsCount: number;
    pendingWithdrawalsCount: number;
    pendingWithdrawalsAmount: number;
    approvedWithdrawalsAmount: number;
  }>({
    totalMainAffiliates: 0,
    totalSubAgents: 0,
    totalCommissionsEarned: 0,
    totalCommissionsCount: 0,
    pendingWithdrawalsCount: 0,
    pendingWithdrawalsAmount: 0,
    approvedWithdrawalsAmount: 0,
  });

  const [affiliates, setAffiliates] = React.useState<MainAffiliateItem[]>([]);
  const [copiedCode, setCopiedCode] = React.useState<string | null>(null);
  const [editingCodeId, setEditingCodeId] = React.useState<string | null>(null);
  const [editingCodeValue, setEditingCodeValue] = React.useState("");
  const [savingCodeId, setSavingCodeId] = React.useState<string | null>(null);

  const handleStartEditCode = (aff: MainAffiliateItem) => {
    setEditingCodeId(aff.id);
    setEditingCodeValue(aff.affiliateCode || "");
  };

  const handleSaveAffiliateCode = async (affId: string) => {
    const cleaned = editingCodeValue.trim().toUpperCase();
    if (!/^[A-Z0-9_-]{2,30}$/.test(cleaned)) {
      toast("Code must be 2–30 characters (letters, numbers, - or _).", "error");
      return;
    }
    setSavingCodeId(affId);
    try {
      const res = await fetch(`/api/admin/affiliates/${affId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ affiliateCode: cleaned }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(data?.error || "Failed to update affiliate code", "error");
        return;
      }
      const nextCode = data.affiliate?.affiliateCode || cleaned;
      setAffiliates((prev) =>
        prev.map((a) => (a.id === affId ? { ...a, affiliateCode: nextCode } : a))
      );
      setDetailData((prev) =>
        prev && prev.affiliate.id === affId
          ? { ...prev, affiliate: { ...prev.affiliate, affiliateCode: nextCode } }
          : prev
      );
      toast(`Affiliate code updated to ${nextCode}`, "success");
      setEditingCodeId(null);
    } catch {
      toast("Network error updating affiliate code", "error");
    } finally {
      setSavingCodeId(null);
    }
  };

  // Detail Modal / Drawer state
  const [selectedAffiliateId, setSelectedAffiliateId] = React.useState<string | null>(null);
  const [trackedUserId, setTrackedUserId] = React.useState<string | null>(null);
  const [detailData, setDetailData] = React.useState<{
    affiliate: MainAffiliateItem & {
      pricingSheet: AffiliatePricingItem[];
      commissions: AffiliateCommissionItem[];
      withdrawals: AffiliateWithdrawalItem[];
    };
  } | null>(null);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [activeModalTab, setActiveModalTab] = React.useState<"downline" | "pricing" | "commissions">("downline");

  // Withdrawals tab state
  const [withdrawalsList, setWithdrawalsList] = React.useState<any[]>([]);
  const [loadingWithdrawals, setLoadingWithdrawals] = React.useState(false);
  const [withdrawalActionId, setWithdrawalActionId] = React.useState<string | null>(null);
  const [actionType, setActionType] = React.useState<"APPROVE" | "REJECT">("APPROVE");
  const [actionNote, setActionNote] = React.useState("");
  const [processingAction, setProcessingAction] = React.useState(false);

  // Fetch affiliates data
  const loadAffiliates = React.useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchQuery) params.set("search", searchQuery);
      if (statusFilter && statusFilter !== "ALL") params.set("status", statusFilter);

      const res = await fetch(`/api/admin/affiliates?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setStats(data.stats);
        setAffiliates(data.affiliates || []);
      }
    } catch {
      toast("Failed to load affiliate records.", "error");
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, toast]);

  // Fetch withdrawals for payouts tab
  const loadWithdrawals = React.useCallback(async () => {
    try {
      setLoadingWithdrawals(true);
      const res = await fetch("/api/admin/affiliate-withdrawals");
      const data = await res.json();
      if (res.ok) {
        setWithdrawalsList(data.withdrawals || []);
      }
    } catch {
      toast("Failed to load affiliate payouts.", "error");
    } finally {
      setLoadingWithdrawals(false);
    }
  }, [toast]);

  React.useEffect(() => {
    loadAffiliates();
  }, [loadAffiliates]);

  React.useEffect(() => {
    if (activeTab === "withdrawals") {
      loadWithdrawals();
    }
  }, [activeTab, loadWithdrawals]);

  // Open detail drawer for a main affiliate
  const openAffiliateDetail = async (affiliateId: string, initialTab: "downline" | "pricing" | "commissions" = "downline") => {
    setSelectedAffiliateId(affiliateId);
    setActiveModalTab(initialTab);
    setLoadingDetail(true);
    setDetailData(null);
    try {
      const res = await fetch(`/api/admin/affiliates/${affiliateId}`);
      const data = await res.json();
      if (res.ok && data.affiliate) {
        setDetailData(data);
      } else {
        toast(data.error || "Could not retrieve affiliate profile.", "error");
      }
    } catch {
      toast("Error loading affiliate details.", "error");
    } finally {
      setLoadingDetail(false);
    }
  };

  // Copy helper
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    toast("Copied to clipboard!", "success");
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Handle payout approve/reject action
  const handleExecutePayoutAction = async () => {
    if (!withdrawalActionId) return;
    setProcessingAction(true);
    try {
      const res = await fetch("/api/admin/affiliate-withdrawals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: withdrawalActionId,
          action: actionType,
          adminNote: actionNote.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast(`Withdrawal ${actionType === "APPROVE" ? "approved" : "rejected"} successfully.`, "success");
        setWithdrawalActionId(null);
        setActionNote("");
        loadWithdrawals();
        loadAffiliates();
      } else {
        toast(data.error || "Failed to process withdrawal action.", "error");
      }
    } catch {
      toast("Network error while processing payout.", "error");
    } finally {
      setProcessingAction(false);
    }
  };

  // Aggregate all sub-agents across all main affiliates for the "All Sub-Agents" tab
  const allSubAgents = React.useMemo(() => {
    const list: Array<SubAgentItem & { parentAgentName: string; parentAffiliateCode: string | null; parentAgentId: string }> = [];
    affiliates.forEach((parent) => {
      parent.subAgents.forEach((sub) => {
        list.push({
          ...sub,
          parentAgentName: parent.name,
          parentAffiliateCode: parent.affiliateCode,
          parentAgentId: parent.id,
        });
      });
    });
    return list;
  }, [affiliates]);

  return (
    <div className="space-y-6">
      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E1D8] dark:border-[#2A3441] pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/25 dark:border-[#10B981]/30">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl sm:text-2xl font-black text-[#14181F] dark:text-[#F4F6F8] tracking-tight">
                Invite &amp; Earn
              </h1>
              <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                See who invited users, check their prices, and handle payouts.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              loadAffiliates();
              if (activeTab === "withdrawals") loadWithdrawals();
            }}
            className="flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] px-3.5 py-2 text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] hover:border-[#0B6E4F] dark:hover:border-[#10B981] transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-[#0B6E4F] dark:text-[#10B981]" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ── KPI STATS CARDS ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Main Referring Agents */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-4 space-y-1">
          <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3] text-xs font-bold">
            <span>Main Agents</span>
            <Share2 className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
          </div>
          <div className="text-2xl font-black text-[#14181F] dark:text-[#F4F6F8]">
            {stats.totalMainAffiliates}
          </div>
          <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">Agents with invite links/codes</p>
        </div>

        {/* Total Sub-Agents */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-4 space-y-1">
          <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3] text-xs font-bold">
            <span>Invited Users</span>
            <Users className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
          </div>
          <div className="text-2xl font-black text-[#0B6E4F] dark:text-[#10B981] font-mono">
            {stats.totalSubAgents}
          </div>
          <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">Users who joined via invite</p>
        </div>

        {/* Total Paid Commissions */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-4 space-y-1">
          <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3] text-xs font-bold">
            <span>Total Earned</span>
            <TrendingUp className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
          </div>
          <div className="text-2xl font-black text-[#0B6E4F] dark:text-[#10B981] font-mono">
            GH₵ {stats.totalCommissionsEarned.toFixed(2)}
          </div>
          <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">
            From {stats.totalCommissionsCount} invited sales
          </p>
        </div>

        {/* Pending Payouts */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-4 space-y-1">
          <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3] text-xs font-bold">
            <span>Pending Payouts</span>
            <Banknote className="h-4 w-4 text-[#D97706] dark:text-[#F59E0B]" />
          </div>
          <div className="text-2xl font-black text-[#D97706] dark:text-[#F59E0B] font-mono">
            GH₵ {stats.pendingWithdrawalsAmount.toFixed(2)}
          </div>
          <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">
            {stats.pendingWithdrawalsCount} payout{stats.pendingWithdrawalsCount === 1 ? "" : "s"} waiting
          </p>
        </div>
      </div>

      {/* ── NAVIGATION TABS ─────────────────────────────────────────────────── */}
      <div className="flex items-center gap-1.5 border-b border-[#E6E1D8] dark:border-[#2A3441] pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("hierarchy")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer whitespace-nowrap ${
            activeTab === "hierarchy"
              ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117]"
              : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
          }`}
        >
          <Share2 className="h-4 w-4" />
          <span>Main Agents</span>
          <span className="rounded-full bg-black/10 dark:bg-black/25 px-1.5 py-0.5 text-[10px]">
            {affiliates.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("subagents")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer whitespace-nowrap ${
            activeTab === "subagents"
              ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117]"
              : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
          }`}
        >
          <Users className="h-4 w-4" />
          <span>Invited Users</span>
          <span className="rounded-full bg-black/10 dark:bg-black/25 px-1.5 py-0.5 text-[10px]">
            {allSubAgents.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("withdrawals")}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition cursor-pointer whitespace-nowrap ${
            activeTab === "withdrawals"
              ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117]"
              : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
          }`}
        >
          <Banknote className="h-4 w-4" />
          <span>Payout Requests</span>
          {stats.pendingWithdrawalsCount > 0 && (
            <span className="rounded-full bg-[#FEF3C7] text-[#D97706] px-1.5 py-0.5 text-[10px] font-black animate-pulse">
              {stats.pendingWithdrawalsCount}
            </span>
          )}
        </button>
      </div>

      {/* ── TAB 1: MAIN AFFILIATES HIERARCHY ─────────────────────────────────── */}
      {activeTab === "hierarchy" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5A6270] dark:text-[#98A2B3] pointer-events-none" />
              <input
                type="text"
                placeholder="Search agent, email, invite code, or invited user..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl pl-9 pr-4 py-2 text-xs text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270] dark:placeholder:text-[#98A2B3] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl px-3 py-2 text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
              >
                <option value="ALL">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="FROZEN">Frozen</option>
              </select>
            </div>
          </div>

          {/* Table Container */}
          <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] overflow-hidden">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-12 space-y-3">
                <Spinner className="h-8 w-8 text-[#0B6E4F] dark:text-[#10B981]" />
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">Loading invite records…</p>
              </div>
            ) : affiliates.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Share2 className="h-10 w-10 text-[#5A6270] mx-auto opacity-40" />
                <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">No Agents Found</h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  {searchQuery ? "No agents matched your search." : "No agents have created an invite link yet."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] uppercase text-[10px] font-black tracking-wider">
                      <th className="py-3 px-4">Main Agent</th>
                      <th className="py-3 px-4">Invite Code</th>
                      <th className="py-3 px-4">Invited</th>
                      <th className="py-3 px-4">Invite Wallet</th>
                      <th className="py-3 px-4">Total Earned</th>
                      <th className="py-3 px-4">Price List</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
                    {affiliates.map((aff) => (
                      <tr
                        key={aff.id}
                        className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/60 transition"
                      >
                        {/* Main Agent Column */}
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                            {aff.name}
                          </div>
                          <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                            {aff.email}
                          </div>
                          {aff.phone && (
                            <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                              {aff.phone}
                            </div>
                          )}
                        </td>

                        {/* Affiliate Code */}
                        <td className="py-3 px-4">
                          {editingCodeId === aff.id ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editingCodeValue}
                                onChange={(e) =>
                                  setEditingCodeValue(
                                    e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "")
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") void handleSaveAffiliateCode(aff.id);
                                  if (e.key === "Escape") setEditingCodeId(null);
                                }}
                                autoFocus
                                maxLength={30}
                                className="h-7 w-32 rounded-lg border border-[#0B6E4F] bg-white dark:bg-[#0D1117] px-2 font-mono text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={savingCodeId === aff.id}
                                onClick={() => void handleSaveAffiliateCode(aff.id)}
                                className="p-1 rounded bg-[#0B6E4F] text-white hover:bg-[#08563D] disabled:opacity-50 cursor-pointer"
                                title="Save invite code"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={savingCodeId === aff.id}
                                onClick={() => setEditingCodeId(null)}
                                className="p-1 rounded bg-[#F2EFE9] text-[#14181F] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#F4F6F8] cursor-pointer"
                                title="Cancel"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : aff.affiliateCode ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-bold text-[#0B6E4F] dark:text-[#10B981] bg-[#0B6E4F]/10 border border-[#0B6E4F]/25 dark:border-[#10B981]/30 px-2.5 py-0.5 rounded-full text-xs">
                                {aff.affiliateCode}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopy(aff.affiliateCode!)}
                                className="p-1 rounded text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-white transition cursor-pointer"
                                title="Copy invite code"
                              >
                                {copiedCode === aff.affiliateCode ? (
                                  <Check className="h-3.5 w-3.5 text-[#0B6E4F]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartEditCode(aff)}
                                className="p-1 rounded text-[#5A6270] hover:text-[#0B6E4F] dark:text-[#98A2B3] dark:hover:text-[#10B981] transition cursor-pointer"
                                title="Edit invite code"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleStartEditCode(aff)}
                              className="inline-flex items-center gap-1 rounded-xl border border-dashed border-[#E6E1D8] dark:border-[#2A3441] px-2 py-0.5 text-[11px] font-semibold text-[#5A6270] hover:border-[#0B6E4F] hover:text-[#0B6E4F] cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              Set Code
                            </button>
                          )}
                        </td>

                        {/* Sub-Agents Count Pill */}
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => openAffiliateDetail(aff.id, "downline")}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-1 text-cyan-400 font-bold hover:bg-cyan-500/20 transition cursor-pointer"
                          >
                            <Users className="h-3.5 w-3.5" />
                            <span>{aff.subAgentsCount} Sub-Agent{aff.subAgentsCount === 1 ? "" : "s"}</span>
                          </button>
                        </td>

                        {/* Affiliate Wallet Balance */}
                        <td className="py-3 px-4 font-mono font-bold text-[#14181F] dark:text-[#F4F6F8]">
                          GH₵ {aff.affiliateBalance.toFixed(2)}
                        </td>

                        {/* Total Commissions Earned */}
                        <td className="py-3 px-4 font-mono font-bold text-[#0B6E4F] dark:text-[#10B981]">
                          GH₵ {aff.totalCommissionsEarned.toFixed(2)}
                        </td>

                        {/* Custom Pricing Sheet status */}
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => openAffiliateDetail(aff.id, "pricing")}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5A6270] hover:text-[#0B6E4F] dark:text-[#98A2B3] dark:hover:text-[#10B981] transition"
                          >
                            <Package className="h-3.5 w-3.5" />
                            <span>{aff.customPricesCount} custom price{aff.customPricesCount === 1 ? "" : "s"}</span>
                          </button>
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setTrackedUserId(aff.id)}
                              className="px-2.5 py-1 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500 hover:text-white font-bold text-xs transition inline-flex items-center gap-1 cursor-pointer"
                              title="View user orders and money"
                            >
                              <TrendingUp className="h-3 w-3" />
                              <span>Activity</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openAffiliateDetail(aff.id, "downline")}
                              className="px-2.5 py-1 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530] hover:bg-[#0B6E4F] dark:hover:bg-[#10B981] hover:text-white dark:hover:text-[#0D1117] font-bold text-xs text-[#14181F] dark:text-[#F4F6F8] transition cursor-pointer"
                            >
                              View Team
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: ALL SUB-AGENTS DIRECTORY ─────────────────────────────────── */}
      {activeTab === "subagents" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] overflow-hidden">
            {allSubAgents.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Users className="h-10 w-10 text-[#5A6270] mx-auto opacity-40" />
                <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">No Invited Users Yet</h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  When new users sign up with an invite code, they will show up here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] uppercase text-[10px] font-black tracking-wider">
                      <th className="py-3 px-4">Invited User</th>
                      <th className="py-3 px-4">Invited By</th>
                      <th className="py-3 px-4">Joined</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Balance</th>
                      <th className="py-3 px-4">Orders</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
                    {allSubAgents.map((sub) => (
                      <tr
                        key={sub.id}
                        className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/60 transition"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{sub.name}</div>
                          <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">{sub.email}</div>
                          {sub.phone && <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">{sub.phone}</div>}
                        </td>

                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => openAffiliateDetail(sub.parentAgentId, "downline")}
                            className="text-left group cursor-pointer"
                          >
                            <div className="font-bold text-[#0B6E4F] dark:text-[#10B981] group-hover:underline flex items-center gap-1">
                              <span>{sub.parentAgentName}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </div>
                            {sub.parentAffiliateCode && (
                              <span className="font-mono text-[10px] text-[#5A6270] dark:text-[#98A2B3] bg-[#F2EFE9] dark:bg-[#1D2530] px-1.5 py-0.5 rounded">
                                {sub.parentAffiliateCode}
                              </span>
                            )}
                          </button>
                        </td>

                        <td className="py-3 px-4 text-[#5A6270] dark:text-[#98A2B3] font-mono text-[11px]">
                          {new Date(sub.createdAt).toLocaleDateString()}
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              sub.status === "ACTIVE"
                                ? "bg-emerald-500/15 text-[#0B6E4F] dark:text-[#10B981] border border-emerald-500/30"
                                : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                            }`}
                          >
                            {sub.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-[#14181F] dark:text-[#F4F6F8]">
                          GH₵ {sub.balance.toFixed(2)}
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-[#0B6E4F] dark:text-[#10B981]">
                          {sub.ordersCount} orders
                        </td>

                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setTrackedUserId(sub.id)}
                            className="px-2.5 py-1 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530] hover:bg-[#0B6E4F] dark:hover:bg-[#10B981] hover:text-white dark:hover:text-[#0D1117] font-bold text-xs text-[#14181F] dark:text-[#F4F6F8] transition inline-flex items-center gap-1.5 cursor-pointer"
                            title="View user orders and money"
                          >
                            <TrendingUp className="h-3 w-3" />
                            <span>Activity</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: AFFILIATE PAYOUT REQUESTS ─────────────────────────────────── */}
      {activeTab === "withdrawals" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] overflow-hidden">
            {loadingWithdrawals ? (
              <div className="flex flex-col items-center justify-center p-12 space-y-3">
                <Spinner className="h-8 w-8 text-[#0B6E4F] dark:text-[#10B981]" />
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">Loading payout requests…</p>
              </div>
            ) : withdrawalsList.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Banknote className="h-10 w-10 text-[#5A6270] mx-auto opacity-40" />
                <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">No Payout Requests</h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  When agents request payouts from their invite earnings, they will show up here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] uppercase text-[10px] font-black tracking-wider">
                      <th className="py-3 px-4">Agent</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Send To</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
                    {withdrawalsList.map((w) => (
                      <tr
                        key={w.id}
                        className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/60 transition"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{w.user?.name}</div>
                          <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">{w.user?.email}</div>
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-lg text-[#0B6E4F] dark:text-[#10B981]">
                          GH₵ {w.netAmount.toFixed(2)}
                        </td>

                        <td className="py-3 px-4">
                          {w.payoutMethod === "MAIN_WALLET" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/25 px-2.5 py-0.5 text-[11px] font-bold">
                              <Wallet className="h-3 w-3" />
                              <span>Main Wallet</span>
                            </span>
                          ) : (
                            <div>
                              <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                                {w.network} · {w.momoNumber}
                              </div>
                              <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                                {w.accountName}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              w.status === "APPROVED"
                                ? "bg-emerald-500/15 text-[#0B6E4F] dark:text-[#10B981] border border-emerald-500/30"
                                : w.status === "PENDING"
                                ? "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B] border border-amber-500/30 animate-pulse"
                                : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                            }`}
                          >
                            {w.status}
                          </span>
                        </td>

                        <td className="py-3 px-4 text-[#5A6270] dark:text-[#98A2B3] font-mono text-[11px]">
                          {new Date(w.createdAt).toLocaleString()}
                        </td>

                        <td className="py-3 px-4 text-right">
                          {w.status === "PENDING" ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setWithdrawalActionId(w.id);
                                  setActionType("APPROVE");
                                }}
                                className="px-2.5 py-1 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] font-bold text-xs text-white transition cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setWithdrawalActionId(w.id);
                                  setActionType("REJECT");
                                }}
                                className="px-2.5 py-1 rounded-xl bg-rose-600/80 hover:bg-rose-600 font-bold text-xs text-white transition cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-[#5A6270] dark:text-[#98A2B3] font-mono text-[11px]">Done</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── DETAIL DRAWER / MODAL FOR MAIN AFFILIATE ─────────────────────────── */}
      {selectedAffiliateId && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-2xl h-full bg-white dark:bg-[#151B23] border-l border-[#E6E1D8] dark:border-[#2A3441] shadow-2xl flex flex-col justify-between overflow-hidden">
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530]/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/25 dark:border-[#10B981]/30">
                  <Share2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-black text-[#14181F] dark:text-[#F4F6F8]">
                    {detailData?.affiliate.name || "Agent Details"}
                  </h3>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] font-mono">
                    {detailData?.affiliate.email} · Code:{" "}
                    <strong className="text-[#0B6E4F] dark:text-[#10B981] font-mono">
                      {detailData?.affiliate.affiliateCode || "N/A"}
                    </strong>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedAffiliateId(null);
                  setDetailData(null);
                }}
                className="p-1.5 rounded-xl text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-white hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Subnav */}
            <div className="px-5 pt-3 border-b border-[#E6E1D8] dark:border-[#2A3441] flex items-center gap-2 bg-[#F2EFE9]/70 dark:bg-[#1D2530]/40">
              <button
                type="button"
                onClick={() => setActiveModalTab("downline")}
                className={`px-3 py-1.5 text-xs font-bold rounded-t-xl transition border-b-2 cursor-pointer ${
                  activeModalTab === "downline"
                    ? "border-[#0B6E4F] text-[#0B6E4F] dark:border-[#10B981] dark:text-[#10B981] bg-white dark:bg-[#10B981]/10"
                    : "border-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white"
                }`}
              >
                Invited Users ({detailData?.affiliate.subAgentsCount || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveModalTab("pricing")}
                className={`px-3 py-1.5 text-xs font-bold rounded-t-xl transition border-b-2 cursor-pointer ${
                  activeModalTab === "pricing"
                    ? "border-[#0B6E4F] text-[#0B6E4F] dark:border-[#10B981] dark:text-[#10B981] bg-white dark:bg-[#10B981]/10"
                    : "border-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white"
                }`}
              >
                Price List ({detailData?.affiliate.pricingSheet.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveModalTab("commissions")}
                className={`px-3 py-1.5 text-xs font-bold rounded-t-xl transition border-b-2 cursor-pointer ${
                  activeModalTab === "commissions"
                    ? "border-[#0B6E4F] text-[#0B6E4F] dark:border-[#10B981] dark:text-[#10B981] bg-white dark:bg-[#10B981]/10"
                    : "border-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white"
                }`}
              >
                Earnings Log ({detailData?.affiliate.commissions.length || 0})
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loadingDetail ? (
                <div className="flex flex-col items-center justify-center p-12 space-y-3">
                  <Spinner className="h-8 w-8 text-[#0B6E4F] dark:text-[#10B981]" />
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">Loading team data…</p>
                </div>
              ) : !detailData ? (
                <div className="p-8 text-center text--[#5A6270] dark:text-[#98A2B3] text-xs">
                  Could not load records.
                </div>
              ) : (
                <>
                  {/* TAB 1: SUB-AGENTS DOWNLINE */}
                  {activeModalTab === "downline" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                          Users Invited by {detailData.affiliate.name}
                        </span>
                        <span className="text-[#5A6270] dark:text-[#98A2B3] font-mono">
                          {detailData.affiliate.subAgents.length} user{detailData.affiliate.subAgents.length === 1 ? "" : "s"}
                        </span>
                      </div>

                      {detailData.affiliate.subAgents.length === 0 ? (
                        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] p-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
                          This agent has not invited any users yet.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {detailData.affiliate.subAgents.map((sub) => (
                            <div
                              key={sub.id}
                              className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div>
                                <div className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-xs flex items-center gap-2">
                                  <span>{sub.name}</span>
                                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/25 dark:border-[#10B981]/30">
                                    {sub.role}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                                  {sub.email} {sub.phone && `· ${sub.phone}`}
                                </div>
                                <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] mt-1">
                                  Joined: {new Date(sub.createdAt).toLocaleDateString()}
                                </div>
                              </div>

                              <div className="flex items-center gap-4 text-xs font-mono">
                                <div>
                                  <span className="text-[10px] uppercase text-[#5A6270] dark:text-[#98A2B3] block">Balance</span>
                                  <span className="font-bold text-[#14181F] dark:text-[#F4F6F8]">GH₵ {sub.balance.toFixed(2)}</span>
                                </div>
                                <div>
                                  <span className="text-[10px] uppercase text-[#5A6270] dark:text-[#98A2B3] block">Orders</span>
                                  <span className="font-bold text-[#0B6E4F] dark:text-[#10B981]">{sub.ordersCount}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setTrackedUserId(sub.id)}
                                  className="p-2 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530] hover:bg-[#0B6E4F] dark:hover:bg-[#10B981] hover:text-white dark:hover:text-[#0D1117] transition text-[#14181F] dark:text-[#F4F6F8] cursor-pointer"
                                  title="View orders and money"
                                >
                                  <TrendingUp className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: PRICING SHEET */}
                  {activeModalTab === "pricing" && (
                    <div className="space-y-3">
                      <div className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                        Custom prices set by <strong className="text-[#14181F] dark:text-[#F4F6F8]">{detailData.affiliate.name}</strong> for their invited users.
                      </div>

                      {detailData.affiliate.pricingSheet.length === 0 ? (
                        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] p-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
                          No custom prices set yet. Invited users pay standard prices.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#0D1117]">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] uppercase text-[10px] font-black">
                                <th className="p-3">Data Plan</th>
                                <th className="p-3">Agent Cost</th>
                                <th className="p-3">Invited Price</th>
                                <th className="p-3 text-right">Profit</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441] font-mono">
                              {detailData.affiliate.pricingSheet.map((p) => (
                                <tr key={p.packageId} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/60">
                                  <td className="p-3">
                                    <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{p.packageName}</div>
                                    <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">{p.network} · {p.gbAmount} GB</div>
                                  </td>
                                  <td className="p-3 text-[#5A6270] dark:text-[#98A2B3]">
                                    GH₵ {p.agentBaseCost.toFixed(2)}
                                  </td>
                                  <td className="p-3 text-[#14181F] dark:text-[#F4F6F8] font-bold">
                                    GH₵ {p.subAgentWholesalePrice.toFixed(2)}
                                  </td>
                                  <td className="p-3 text-right font-bold text-[#0B6E4F] dark:text-[#10B981]">
                                    +GH₵ {p.agentProfitMargin.toFixed(2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: COMMISSIONS LOG */}
                  {activeModalTab === "commissions" && (
                    <div className="space-y-3">
                      <div className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                        Earnings credited to <strong className="text-[#14181F] dark:text-[#F4F6F8]">{detailData.affiliate.name}</strong>.
                      </div>

                      {detailData.affiliate.commissions.length === 0 ? (
                        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] p-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
                          No earnings recorded yet.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {detailData.affiliate.commissions.map((c) => (
                            <div
                              key={c.id}
                              className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3 flex items-center justify-between text-xs"
                            >
                              <div>
                                <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                                  From {c.sourceUserName} ({c.sourceUserEmail})
                                </div>
                                <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                                  Invited paid: GH₵{c.subAgentCost.toFixed(2)} · Agent cost: GH₵{c.agentCost.toFixed(2)}
                                </div>
                                <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                                  {new Date(c.createdAt).toLocaleString()}
                                </div>
                              </div>

                              <div className="font-mono font-black text-sm text-[#0B6E4F] dark:text-[#10B981]">
                                +GH₵ {c.amount.toFixed(2)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Drawer Footer */}
            <div className="p-4 border-t border-[#E6E1D8] dark:border-[#2A3441] flex items-center justify-between bg-[#FAF9F6] dark:bg-[#1D2530]/60">
              <div className="font-mono text-xs">
                <span className="text-[#5A6270] dark:text-[#98A2B3]">Invite Wallet: </span>
                <strong className="text-[#0B6E4F] dark:text-[#10B981] font-black">
                  GH₵ {detailData?.affiliate.affiliateBalance.toFixed(2) || "0.00"}
                </strong>
              </div>

              <button
                type="button"
                onClick={() => setTrackedUserId(selectedAffiliateId)}
                className="px-4 py-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399] text-white font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <TrendingUp className="h-3.5 w-3.5" />
                <span>View User Activity</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── APPROVE / REJECT WITHDRAWAL CONFIRMATION MODAL ───────────────────── */}
      {withdrawalActionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6E1D8] dark:border-[#2A3441] pb-3">
              <h3 className="text-sm font-black text-[#14181F] dark:text-[#F4F6F8]">
                {actionType === "APPROVE" ? "Confirm Payout" : "Reject Payout Request"}
              </h3>
              <button
                type="button"
                onClick={() => setWithdrawalActionId(null)}
                className="p-1 rounded-xl text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
              {actionType === "APPROVE"
                ? "Are you sure you want to mark this payout as paid?"
                : "Add a short note (optional). The money will return to the agent's invite wallet."}
            </p>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[#5A6270] dark:text-[#98A2B3]">Note (Optional)</label>
              <textarea
                rows={2}
                placeholder="e.g. Paid via MoMo #984392"
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                className="w-full bg-[#FAF9F6] dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl p-2.5 text-xs text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270] dark:placeholder:text-[#98A2B3] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981] resize-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWithdrawalActionId(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#E6E1D8] dark:hover:bg-[#2A3441] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={processingAction}
                onClick={handleExecutePayoutAction}
                className={`flex-1 py-2.5 rounded-xl text-xs font-black text-white flex items-center justify-center gap-2 cursor-pointer ${
                  actionType === "APPROVE"
                    ? "bg-[#0B6E4F] hover:bg-[#08563D]"
                    : "bg-rose-600 hover:bg-rose-500"
                }`}
              >
                {processingAction ? (
                  <Spinner className="h-4 w-4 text-white" />
                ) : (
                  <span>{actionType === "APPROVE" ? "Approve Payout" : "Reject Request"}</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── USER ACTIVITY TRACKER MODAL ────────────────────────────────────── */}
      {trackedUserId && (
        <UserTrackerModal
          userId={trackedUserId}
          onClose={() => setTrackedUserId(null)}
        />
      )}
    </div>
  );
}
