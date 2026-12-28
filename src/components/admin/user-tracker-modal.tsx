"use client";

import * as React from "react";
import {
  X,
  RefreshCw,
  ShoppingBag,
  Wallet,
  TrendingUp,
  ArrowUpRight,
  ArrowDownLeft,
  CheckCircle2,
  AlertCircle,
  Clock,
  Layers,
  Store,
  Share2,
  Copy,
  Check,
  Search,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Phone,
  Mail,
  Calendar,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { Spinner } from "@/components/shared";
import { useToast } from "@/components/toast";
import Link from "next/link";

export interface UserTrackerModalProps {
  userId: string | null;
  onClose: () => void;
}

interface ActivityData {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    status: string;
    balance: number;
    affiliateBalance: number;
    affiliateCode: string | null;
    createdAt: string;
    lastLoginAt: string | null;
    pricingProfile: { id: string; name: string; type: string } | null;
    parentAgent: { id: string; name: string; email: string; phone: string | null; role: string } | null;
    subAgentsCount: number;
    ordersCount: number;
    storefront: { id: string; name: string; slug: string; status: string } | null;
    storefrontWallet: { balance: number; pendingBalance: number } | null;
    totalCommissionsEarned: number;
  };
  financialStats: {
    balance: number;
    totalIn: number;
    totalOut: number;
    netFlow: number;
    isReconciled: boolean;
    totalTopups: number;
    topupsCount: number;
    totalDebits: number;
    debitsCount: number;
    totalRefunds: number;
    refundsCount: number;
    totalAdjCredits: number;
    totalAdjDebits: number;
  };
  salesStats: {
    totalOrdersCount: number;
    successOrdersCount: number;
    failedOrdersCount: number;
    processingOrdersCount: number;
    successRate: number;
    totalSpend: number;
    totalGb: number;
    networks: Array<{ network: string; count: number; amount: number; gbAmount: number }>;
    channels: Array<{ source: string; count: number; amount: number }>;
  };
  transactions: Array<{
    id: string;
    type: string;
    amount: number;
    status: string;
    reference: string | null;
    note: string | null;
    createdAt: string;
    sendClaim?: {
      id: string;
      transactionReference: string;
      senderPhone: string;
      status: string;
    } | null;
  }>;
  orders: Array<{
    id: number;
    phoneNumber: string;
    network: string;
    gbAmount: number;
    amount: number;
    status: string;
    source: string;
    externalReference: string | null;
    createdAt: string;
    dataPackage?: { name: string } | null;
  }>;
}

export function UserTrackerModal({ userId, onClose }: UserTrackerModalProps) {
  const { toast } = useToast();
  const [data, setData] = React.useState<ActivityData | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"sales" | "wallet" | "storefront">("sales");
  const [copiedText, setCopiedText] = React.useState<string | null>(null);

  // Orders filters
  const [orderSearch, setOrderSearch] = React.useState("");
  const [orderNetwork, setOrderNetwork] = React.useState("ALL");
  const [orderStatus, setOrderStatus] = React.useState("ALL");

  // Wallet tx filters
  const [txType, setTxType] = React.useState("ALL");
  const [txStatus, setTxStatus] = React.useState("ALL");

  const loadData = React.useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}/activity`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to load user activity");
      }
      setData(json);
    } catch (err: any) {
      toast(err.message || "Failed to load user activity", "error");
    } finally {
      setLoading(false);
    }
  }, [userId, toast]);

  React.useEffect(() => {
    if (userId) {
      loadData();
    } else {
      setData(null);
    }
  }, [userId, loadData]);

  // Handle escape key
  React.useEffect(() => {
    if (!userId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [userId, onClose]);

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(label);
    setTimeout(() => setCopiedText(null), 2000);
    toast(`Copied ${label} to clipboard`, "success");
  };

  // Filtered orders
  const filteredOrders = React.useMemo(() => {
    if (!data?.orders) return [];
    return data.orders.filter((order) => {
      const matchSearch =
        !orderSearch ||
        order.phoneNumber.includes(orderSearch) ||
        String(order.id).includes(orderSearch) ||
        (order.externalReference && order.externalReference.toLowerCase().includes(orderSearch.toLowerCase()));
      const matchNetwork = orderNetwork === "ALL" || order.network.toUpperCase() === orderNetwork;
      const matchStatus = orderStatus === "ALL" || order.status.toUpperCase() === orderStatus;
      return matchSearch && matchNetwork && matchStatus;
    });
  }, [data?.orders, orderSearch, orderNetwork, orderStatus]);

  // Filtered transactions
  const filteredTransactions = React.useMemo(() => {
    if (!data?.transactions) return [];
    return data.transactions.filter((tx) => {
      const matchType = txType === "ALL" || tx.type.toUpperCase() === txType;
      const matchStatus = txStatus === "ALL" || tx.status.toUpperCase() === txStatus;
      return matchType && matchStatus;
    });
  }, [data?.transactions, txType, txStatus]);

  if (!userId) return null;

  const getNetworkStyle = (net: string) => {
    const u = net.toUpperCase();
    if (u === "MTN") return "bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30";
    if (u === "AIRTELTIGO") return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30";
    if (u === "TELECEL") return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30";
    return "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3] border-[#E6E1D8] dark:border-[#2A3441]";
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530]/60 flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] border border-[#0B6E4F]/25 dark:border-[#10B981]/30">
              <ShoppingBag className="h-6 w-6" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-black text-[#14181F] dark:text-[#F4F6F8]">
                  {data?.user.name || "User Activity"}
                </h2>
                {data?.user.role && (
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/25 dark:border-[#10B981]/30">
                    {data.user.role}
                  </span>
                )}
                {data?.user.status && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      data.user.status === "ACTIVE"
                        ? "bg-emerald-500/15 text-[#0B6E4F] dark:text-[#10B981] border border-emerald-500/30"
                        : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                    }`}
                  >
                    {data.user.status}
                  </span>
                )}
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#5A6270] dark:text-[#98A2B3] font-mono">
                <span className="flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 opacity-70" />
                  {data?.user.email}
                  <button
                    type="button"
                    onClick={() => handleCopy(data!.user.email, "Email")}
                    className="text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-white transition ml-0.5"
                    title="Copy email"
                  >
                    {copiedText === "Email" ? (
                      <Check className="h-3 w-3 text-[#0B6E4F] dark:text-[#10B981]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                  </button>
                </span>

                {data?.user.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 opacity-70" />
                    {data.user.phone}
                  </span>
                )}

                {data?.user.createdAt && (
                  <span className="flex items-center gap-1 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                    <Calendar className="h-3 w-3" />
                    Joined {new Date(data.user.createdAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              {/* Upline or Downline Indicators */}
              <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                {data?.user.parentAgent && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-0.5 text-cyan-700 dark:text-cyan-300">
                    <span className="text-[#5A6270] dark:text-[#98A2B3] font-normal">Invited by:</span>
                    <strong className="font-bold">{data.user.parentAgent.name}</strong>
                    <span className="text-cyan-600 dark:text-cyan-400 font-mono">({data.user.parentAgent.email})</span>
                  </div>
                )}

                {data?.user.affiliateCode && (
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 text-[#0B6E4F] dark:text-[#10B981]">
                    <span className="text-[#5A6270] dark:text-[#98A2B3] font-normal">Invite Code:</span>
                    <strong className="font-mono font-bold text-[#14181F] dark:text-[#F4F6F8]">{data.user.affiliateCode}</strong>
                    <span className="text-[#5A6270] dark:text-[#98A2B3]">({data.user.subAgentsCount} Invited)</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="p-2 rounded-xl text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] transition"
              title="Refresh activity"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-[#0B6E4F] dark:text-[#10B981]" : ""}`} />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] transition"
              title="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* LOADING SPINNER */}
        {loading && !data && (
          <div className="flex-1 flex flex-col items-center justify-center p-16 space-y-3">
            <Spinner className="h-8 w-8 text-[#0B6E4F] dark:text-[#10B981]" />
            <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] font-mono">Loading user orders & money history…</p>
          </div>
        )}

        {data && (
          <>
            {/* KPI STAT CARDS BAR */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 bg-[#FAF9F6] dark:bg-[#0D1117]/60 border-b border-[#E6E1D8] dark:border-[#2A3441] shrink-0">
              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">
                  <span>My Money</span>
                  <Wallet className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                </div>
                <div className="text-lg font-black font-mono text-[#14181F] dark:text-[#F4F6F8]">
                  GH₵ {data.financialStats.balance.toFixed(2)}
                </div>
                <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] flex items-center gap-1 font-mono">
                  {data.financialStats.isReconciled ? (
                    <span className="text-[#0B6E4F] dark:text-[#10B981] inline-flex items-center gap-0.5">
                      <ShieldCheck className="h-3 w-3" /> Balanced
                    </span>
                  ) : (
                    <span className="text-[#D97706] dark:text-[#F59E0B] inline-flex items-center gap-0.5">
                      <AlertTriangle className="h-3 w-3" /> Net: GH₵{data.financialStats.netFlow.toFixed(2)}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">
                  <span>Total Sales</span>
                  <ShoppingBag className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                </div>
                <div className="text-lg font-black font-mono text-[#0B6E4F] dark:text-[#10B981]">
                  GH₵ {data.salesStats.totalSpend.toFixed(2)}
                </div>
                <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                  {data.salesStats.successOrdersCount} completed orders
                </div>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">
                  <span>Data Sent</span>
                  <Layers className="h-3.5 w-3.5 text-[#D97706] dark:text-[#F59E0B]" />
                </div>
                <div className="text-lg font-black font-mono text-[#14181F] dark:text-[#F4F6F8]">
                  {data.salesStats.totalGb.toFixed(1)} GB
                </div>
                <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                  Total data volume
                </div>
              </div>

              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3 space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium">
                  <span>Invite Earnings</span>
                  <Share2 className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                </div>
                <div className="text-lg font-bold font-mono text-[#0B6E4F] dark:text-[#10B981]">
                  GH₵ {data.user.affiliateBalance.toFixed(2)}
                </div>
                <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                  Earned: GH₵{data.user.totalCommissionsEarned.toFixed(2)}
                </div>
              </div>
            </div>

            {/* TAB SELECTION */}
            <div className="px-5 pt-3 border-b border-[#E6E1D8] dark:border-[#2A3441] flex items-center gap-2 bg-[#F2EFE9]/70 dark:bg-[#1D2530]/40 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab("sales")}
                className={`px-4 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "sales"
                    ? "border-[#0B6E4F] text-[#0B6E4F] dark:border-[#10B981] dark:text-[#10B981] bg-white dark:bg-[#10B981]/10"
                    : "border-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white"
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Sales & Orders ({data.salesStats.totalOrdersCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("wallet")}
                className={`px-4 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 cursor-pointer ${
                  activeTab === "wallet"
                    ? "border-[#0B6E4F] text-[#0B6E4F] dark:border-[#10B981] dark:text-[#10B981] bg-white dark:bg-[#10B981]/10"
                    : "border-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white"
                }`}
              >
                <Wallet className="h-3.5 w-3.5" />
                <span>Money History ({data.transactions.length})</span>
              </button>

              {data.user.storefront && (
                <button
                  type="button"
                  onClick={() => setActiveTab("storefront")}
                  className={`px-4 py-2 text-xs font-bold rounded-t-xl transition border-b-2 flex items-center gap-1.5 cursor-pointer ${
                    activeTab === "storefront"
                      ? "border-[#0B6E4F] text-[#0B6E4F] dark:border-[#10B981] dark:text-[#10B981] bg-white dark:bg-[#10B981]/10"
                      : "border-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-white"
                  }`}
                >
                  <Store className="h-3.5 w-3.5" />
                  <span>My Shop</span>
                </button>
              )}
            </div>

            {/* TAB BODY (SCROLLABLE) */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 1: SALES & ORDERS */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === "sales" && (
                <div className="space-y-4">
                  {/* Network Volume Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {["MTN", "AIRTELTIGO", "TELECEL"].map((net) => {
                      const found = data.salesStats.networks.find((n) => n.network.toUpperCase() === net);
                      const count = found?.count ?? 0;
                      const amount = found?.amount ?? 0;
                      const gb = found?.gbAmount ?? 0;

                      return (
                        <div
                          key={net}
                          className={`rounded-2xl border p-3 flex items-center justify-between ${getNetworkStyle(
                            net
                          )}`}
                        >
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider block opacity-75">
                              {net}
                            </span>
                            <span className="text-base font-black font-mono">
                              GH₵ {amount.toFixed(2)}
                            </span>
                          </div>
                          <div className="text-right text-xs font-mono">
                            <span className="font-bold block">{count} orders</span>
                            <span className="text-[10px] opacity-75">{gb.toFixed(1)} GB</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Channel Breakdown Pill Badges */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#5A6270] dark:text-[#98A2B3] font-bold text-[11px]">Sales Channels:</span>
                    {data.salesStats.channels.map((c) => (
                      <span
                        key={c.source}
                        className="rounded-full bg-[#FAF9F6] dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] px-2.5 py-1 font-mono text-[11px] text-[#5A6270] dark:text-[#98A2B3]"
                      >
                        <strong className="text-[#14181F] dark:text-[#F4F6F8]">{c.source}</strong>: {c.count} orders (GH₵{c.amount.toFixed(2)})
                      </span>
                    ))}
                  </div>

                  {/* Orders Filter Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#5A6270] dark:text-[#98A2B3]" />
                      <input
                        type="text"
                        placeholder="Search phone or reference…"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        className="w-full bg-white dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270] dark:placeholder:text-[#98A2B3] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                      />
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={orderNetwork}
                        onChange={(e) => setOrderNetwork(e.target.value)}
                        className="bg-white dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl px-2.5 py-1.5 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                      >
                        <option value="ALL">All Networks</option>
                        <option value="MTN">MTN</option>
                        <option value="AIRTELTIGO">AirtelTigo</option>
                        <option value="TELECEL">Telecel</option>
                      </select>

                      <select
                        value={orderStatus}
                        onChange={(e) => setOrderStatus(e.target.value)}
                        className="bg-white dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl px-2.5 py-1.5 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="SUCCESS">Success</option>
                        <option value="PENDING">Undelivered</option>
                        <option value="PROCESSING">Processing</option>
                        <option value="FAILED">Failed and Refunded</option>
                      </select>
                    </div>
                  </div>

                  {/* Orders Table */}
                  <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] overflow-hidden">
                    {filteredOrders.length === 0 ? (
                      <div className="p-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3] space-y-1">
                        <ShoppingBag className="h-8 w-8 mx-auto opacity-30" />
                        <p>No orders match this filter.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] uppercase text-[10px] font-black">
                              <th className="p-3">Order ID</th>
                              <th className="p-3">Network</th>
                              <th className="p-3">Plan / Recipient</th>
                              <th className="p-3">Channel</th>
                              <th className="p-3">Amount</th>
                              <th className="p-3">Status</th>
                              <th className="p-3 text-right">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441] font-mono">
                            {filteredOrders.map((ord) => (
                              <tr key={ord.id} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/60 transition">
                                <td className="p-3 text-[#5A6270] dark:text-[#98A2B3]">#{ord.id}</td>
                                <td className="p-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getNetworkStyle(
                                      ord.network
                                    )}`}
                                  >
                                    {ord.network}
                                  </span>
                                </td>
                                <td className="p-3">
                                  <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                                    {ord.gbAmount} GB
                                  </div>
                                  <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">{ord.phoneNumber}</div>
                                </td>
                                <td className="p-3 text-[#5A6270] dark:text-[#98A2B3] text-[11px]">
                                  {ord.source}
                                </td>
                                <td className="p-3 font-bold text-[#14181F] dark:text-[#F4F6F8]">
                                  GH₵ {ord.amount.toFixed(2)}
                                </td>
                                <td className="p-3">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      ord.status === "SUCCESS"
                                        ? "bg-emerald-500/15 text-[#0B6E4F] dark:text-[#10B981] border border-emerald-500/30"
                                        : ord.status === "FAILED"
                                        ? "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                                        : "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B] border border-amber-500/30"
                                    }`}
                                  >
                                    {ord.status}
                                  </span>
                                </td>
                                <td className="p-3 text-right text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                                  {new Date(ord.createdAt).toLocaleString()}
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

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 2: WALLET TRANSACTIONS */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === "wallet" && (
                <div className="space-y-4">
                  {/* Flow Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400 font-bold">
                        <ArrowDownLeft className="h-4 w-4" />
                        <span>Total Inflow (Topups)</span>
                      </div>
                      <div className="mt-1 text-base font-black font-mono text-emerald-600 dark:text-emerald-300">
                        GH₵ {data.financialStats.totalIn.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                        {data.financialStats.topupsCount} top-ups
                      </div>
                    </div>

                    <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 font-bold">
                        <ArrowUpRight className="h-4 w-4" />
                        <span>Total Spent</span>
                      </div>
                      <div className="mt-1 text-base font-black font-mono text-rose-600 dark:text-rose-300">
                        GH₵ {data.financialStats.totalOut.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                        {data.financialStats.debitsCount} order payments
                      </div>
                    </div>

                    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-3">
                      <div className="flex items-center gap-1.5 text-xs text-[#D97706] dark:text-[#F59E0B] font-bold">
                        <RotateCcw className="h-4 w-4" />
                        <span>Total Refunds</span>
                      </div>
                      <div className="mt-1 text-base font-black font-mono text-[#D97706] dark:text-[#F59E0B]">
                        GH₵ {data.financialStats.totalRefunds.toFixed(2)}
                      </div>
                      <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                        {data.financialStats.refundsCount} order refunds
                      </div>
                    </div>
                  </div>

                  {/* Tx Filter Bar */}
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <div className="text-xs font-bold text-[#5A6270] dark:text-[#98A2B3]">
                      Money History ({filteredTransactions.length})
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={txType}
                        onChange={(e) => setTxType(e.target.value)}
                        className="bg-white dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl px-2.5 py-1.5 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                      >
                        <option value="ALL">All Types</option>
                        <option value="TOPUP">TOPUP</option>
                        <option value="DEBIT">DEBIT</option>
                        <option value="REFUND">REFUND</option>
                        <option value="ADJUSTMENT">ADJUSTMENT</option>
                      </select>

                      <select
                        value={txStatus}
                        onChange={(e) => setTxStatus(e.target.value)}
                        className="bg-white dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl px-2.5 py-1.5 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                      >
                        <option value="ALL">All Statuses</option>
                        <option value="APPROVED">Approved</option>
                        <option value="PENDING">Undelivered</option>
                        <option value="REJECTED">Rejected</option>
                      </select>
                    </div>
                  </div>

                  {/* Transactions Table */}
                  <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] overflow-hidden">
                    {filteredTransactions.length === 0 ? (
                      <div className="p-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3] space-y-1">
                        <Wallet className="h-8 w-8 mx-auto opacity-30" />
                        <p>No money history found.</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] uppercase text-[10px] font-black">
                              <th className="p-3">Type</th>
                              <th className="p-3">Amount</th>
                              <th className="p-3">Reference / Note</th>
                              <th className="p-3">Status</th>
                              <th className="p-3 text-right">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441] font-mono">
                            {filteredTransactions.map((tx) => {
                              const isPositive =
                                tx.type === "TOPUP" ||
                                tx.type === "REFUND" ||
                                (tx.type === "ADJUSTMENT" && tx.amount > 0);

                              return (
                                <tr key={tx.id} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/60 transition">
                                  <td className="p-3">
                                    <div className="flex items-center gap-1.5">
                                      {isPositive ? (
                                        <ArrowDownLeft className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                                      ) : (
                                        <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
                                      )}
                                      <span className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-[11px]">{tx.type}</span>
                                    </div>
                                  </td>

                                  <td className="p-3">
                                    <span
                                      className={`font-black text-sm ${
                                        isPositive ? "text-[#0B6E4F] dark:text-[#10B981]" : "text-rose-500"
                                      }`}
                                    >
                                      {isPositive ? "+" : "-"}GH₵ {Math.abs(tx.amount).toFixed(2)}
                                    </span>
                                  </td>

                                  <td className="p-3 text-[11px]">
                                    {tx.sendClaim ? (
                                      <div>
                                        <span className="text-[#0B6E4F] dark:text-[#10B981] font-bold">
                                          MoMo Claim: {tx.sendClaim.transactionReference}
                                        </span>
                                        <span className="text-[#5A6270] dark:text-[#98A2B3] block">
                                          Sender: {tx.sendClaim.senderPhone}
                                        </span>
                                      </div>
                                    ) : (
                                      <div>
                                        <span className="text-[#14181F] dark:text-[#F4F6F8] font-medium">{tx.reference || "N/A"}</span>
                                        {tx.note && (
                                          <span className="text-[#5A6270] dark:text-[#98A2B3] block text-[10px]">{tx.note}</span>
                                        )}
                                      </div>
                                    )}
                                  </td>

                                  <td className="p-3">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                        tx.status === "APPROVED"
                                          ? "bg-emerald-500/15 text-[#0B6E4F] dark:text-[#10B981] border border-emerald-500/30"
                                          : tx.status === "PENDING"
                                          ? "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B] border border-amber-500/30"
                                          : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30"
                                      }`}
                                    >
                                      {tx.status}
                                    </span>
                                  </td>

                                  <td className="p-3 text-right text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                                    {new Date(tx.createdAt).toLocaleString()}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ───────────────────────────────────────────────────────────── */}
              {/* TAB 3: STOREFRONT HUB */}
              {/* ───────────────────────────────────────────────────────────── */}
              {activeTab === "storefront" && data.user.storefront && (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-4 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-black text-[#14181F] dark:text-[#F4F6F8]">{data.user.storefront.name}</h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-[#0B6E4F] dark:text-[#10B981] border border-emerald-500/30">
                          {data.user.storefront.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-1 font-mono">
                        Link: <strong className="text-[#0B6E4F] dark:text-[#10B981]">/store/{data.user.storefront.slug}</strong>
                      </p>
                    </div>

                    <a
                      href={`/store/${data.user.storefront.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530] hover:bg-[#0B6E4F] hover:text-white dark:hover:bg-[#10B981] dark:hover:text-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] font-bold text-xs transition inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>Visit Shop</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3.5">
                      <span className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] block">Shop Balance</span>
                      <span className="text-lg font-black font-mono text-[#0B6E4F] dark:text-[#10B981] mt-1 block">
                        GH₵ {data.user.storefrontWallet?.balance.toFixed(2) || "0.00"}
                      </span>
                    </div>

                    <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3.5">
                      <span className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] block">Pending Balance</span>
                      <span className="text-lg font-black font-mono text-[#D97706] dark:text-[#F59E0B] mt-1 block">
                        GH₵ {data.user.storefrontWallet?.pendingBalance.toFixed(2) || "0.00"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* MODAL FOOTER */}
            <div className="p-3 sm:p-4 border-t border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530]/60 flex items-center justify-between shrink-0">
              <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                User ID: <span className="text-[#14181F] dark:text-[#F4F6F8] font-bold">{data.user.id}</span>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/wallets?userId=${data.user.id}`}
                  className="px-3 py-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-transparent hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] text-[#14181F] dark:text-[#F4F6F8] font-bold text-xs transition inline-flex items-center gap-1"
                >
                  <Wallet className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                  <span>My Money</span>
                </Link>

                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399] text-white font-bold text-xs transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
