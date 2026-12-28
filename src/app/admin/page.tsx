import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { prisma } from "@/lib/prisma";
import { getOrderStats, isOrderProcessingHalted } from "@/lib/orders";
import { formatGHS, formatDateTime } from "@/lib/types";
import { orderCode } from "@/lib/utils";
import { StatusBadge } from "@/components/status-badge";
import { DashboardAutoRefresh } from "@/components/admin/dashboard-auto-refresh";
import {
  Users,
  Layers,
  CheckCircle2,
  Wallet,
  AlertTriangle,
  TrendingUp,
  Smartphone,
  Ticket,
  Clock,
  ArrowDownLeft,
  ShieldCheck,
  Banknote,
  Activity,
  PlusCircle,
  FileSpreadsheet,
  Server,
  Megaphone,
  ArrowUpRight,
  ChevronRight,
  Radio,
  Zap,
  LogOut,
} from "lucide-react";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [
    stats,
    userCount,
    resellerAgg,
    activeUsers,
    recent,
    halted,
    incomingTodayAgg,
    unclaimedAgg,
    claimedTodayAgg,
    claimsTodayCount,
    activeSignupCodesCount,
    codeRegistrationsCount,
    acceptedMtnCount,
    pendingMtnCount,
    processingMtnCount,
    rejectedMtnCount,
    blockedMtnCount,
    pendingWithdrawalsCount,
    pendingDisputesCount,
    providerMtnSetting,
    providerTelecelSetting,
    providerAtSetting,
  ] = await Promise.all([
    getOrderStats({}),
    prisma.user.count(),
    prisma.user.aggregate({ where: { role: { in: ["RESELLER", "AGENT", "USER"] } }, _sum: { balance: true } }),
    prisma.user.count({ where: { lastLoginAt: { gte: since } } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: { select: { name: true, email: true } } },
    }),
    isOrderProcessingHalted(),
    // INCOMING MOMO TODAY
    prisma.incomingMomoTransaction.aggregate({
      where: {
        createdAt: { gte: startOfDay },
        status: { in: ["AVAILABLE", "CLAIMED"] },
      },
      _sum: { amount: true },
      _count: { id: true },
    }),
    // UNCLAIMED MOMO
    prisma.incomingMomoTransaction.aggregate({
      where: { status: "AVAILABLE" },
      _sum: { amount: true },
      _count: { id: true },
    }),
    // CLAIMED TODAY
    prisma.incomingMomoTransaction.aggregate({
      where: { status: "CLAIMED", updatedAt: { gte: startOfDay } },
      _sum: { amount: true },
      _count: { id: true },
    }),
    // CLAIMS TODAY
    prisma.sendClaim.count({
      where: { createdAt: { gte: startOfDay } },
    }),
    // ACTIVE SIGNUP CODES
    prisma.signupCode.count({
      where: { status: "ACTIVE" },
    }),
    // CODE REGISTRATIONS
    prisma.signupCodeUsage.count(),
    // MTN NUMBER VERIFICATION
    prisma.acceptedMtnNumber.count(),
    prisma.mtnVerificationRequest.count({ where: { status: "SUBMITTED" } }),
    prisma.mtnVerificationRequest.count({ where: { status: "PROCESSING" } }),
    prisma.mtnVerificationRequest.count({ where: { status: "REJECTED" } }),
    prisma.blockedMtnNumber.count(),
    prisma.storefrontWithdrawal.count({ where: { status: "PENDING" } }),
    prisma.deliveryReport.count({ where: { status: "UNDER_REVIEW" } }),
    // PROVIDER ROUTING MODES
    prisma.systemSetting.findUnique({ where: { key: "provider_routing_mode_mtn" } }),
    prisma.systemSetting.findUnique({ where: { key: "provider_routing_mode_telecel" } }),
    prisma.systemSetting.findUnique({ where: { key: "provider_routing_mode_airteltigo" } }),
  ]);

  const totalActionItems = pendingWithdrawalsCount + pendingDisputesCount + pendingMtnCount;

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E6E1D8] dark:border-[#2A3441]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-xl sm:text-2xl font-black text-[#14181F] dark:text-[#F4F6F8] tracking-tight">
              Admin Home
            </h1>
            <span className="rounded-full bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/25 dark:border-[#10B981]/30 px-2.5 py-0.5 text-[10px] font-bold font-mono uppercase shrink-0">
              ONLINE
            </span>
            <a
              href="/api/auth/force-logout"
              className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 transition shrink-0"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </a>
          </div>
          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-1">
            See today&apos;s orders, MoMo payments, and network status in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <DashboardAutoRefresh />
          <Link
            href="/admin/orders"
            className="flex items-center gap-1.5 rounded-xl bg-[#F2EFE9] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:hover:bg-[#2A3441] border border-[#E6E1D8] dark:border-[#2A3441] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors"
          >
            <Layers className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
            <span>Orders</span>
          </Link>
          <Link
            href="/admin/notifications"
            className="flex items-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-bold text-white transition-all active:scale-95"
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>Send Message</span>
          </Link>
        </div>
      </div>

      {/* Emergency Status Alert if halted */}
      {halted && (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-medium text-rose-800 dark:text-rose-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-3 w-3 rounded-full bg-rose-500 animate-ping" />
            <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0" />
            <span>
              <strong className="text-rose-900 dark:text-white">All orders are paused right now.</strong> New orders cannot go through until you turn them back on.
            </span>
          </div>
          <Link
            href="/admin/settings"
            className="rounded-xl bg-rose-600 px-3.5 py-1.5 font-bold text-white hover:bg-rose-500 transition-colors"
          >
            Resume Orders →
          </Link>
        </div>
      )}

      {/* Urgent Attention Queue Banner */}
      {totalActionItems > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-[#FEF3C7]/60 dark:bg-[#1D2530] p-4 text-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#D97706] dark:text-[#F59E0B] font-bold uppercase tracking-wider text-[11px]">
              <span className="h-2 w-2 rounded-full bg-[#D97706] animate-pulse" />
              <span>Needs Your Attention ({totalActionItems} Waiting)</span>
            </div>
            <span className="text-[10px] text-[#D97706] dark:text-[#F59E0B]/80 font-mono">Check soon</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {pendingWithdrawalsCount > 0 && (
              <Link
                href="/admin/storefronts/withdrawals"
                className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] hover:border-[#D97706] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <Banknote className="h-4 w-4 text-[#D97706] shrink-0" />
                  <div>
                    <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{pendingWithdrawalsCount} Shop Payouts</div>
                    <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">MoMo transfers waiting</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#D97706]" />
              </Link>
            )}

            {pendingDisputesCount > 0 && (
              <Link
                href="/admin/delivery-reports"
                className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] hover:border-rose-400 transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0" />
                  <div>
                    <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{pendingDisputesCount} Open Issues</div>
                    <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">&quot;Not Received&quot; reports</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-rose-500" />
              </Link>
            )}

            {pendingMtnCount > 0 && (
              <Link
                href="/admin/mtn-verification"
                className="flex items-center justify-between p-3 rounded-xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] hover:border-[#0B6E4F] transition-colors"
              >
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
                  <div>
                    <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{pendingMtnCount} MTN Numbers</div>
                    <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">Waiting to be checked</div>
                  </div>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Row 1: Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Orders */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3.5 sm:p-4 space-y-2 hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-[#5A6270] dark:text-[#98A2B3]">
            <span className="font-semibold">Total Orders</span>
            <span className="p-1.5 rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981]">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#14181F] dark:text-[#F4F6F8] font-mono">
            {stats.total.toLocaleString()}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            <span className="text-[#0B6E4F] dark:text-[#10B981] font-semibold">{stats.success} done</span>
            <span>·</span>
            <span className="text-[#D97706] dark:text-[#F59E0B] font-semibold">{stats.pending} waiting</span>
          </div>
        </div>

        {/* User Wallets */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3.5 sm:p-4 space-y-2 hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-[#5A6270] dark:text-[#98A2B3]">
            <span className="font-semibold">User Wallets</span>
            <span className="p-1.5 rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981]">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0B6E4F] dark:text-[#10B981] font-mono break-all">
            {formatGHS(resellerAgg._sum.balance ?? 0)}
          </div>
          <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            Total money in user wallets
          </div>
        </div>

        {/* MoMo Received Today */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3.5 sm:p-4 space-y-2 hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-[#5A6270] dark:text-[#98A2B3]">
            <span className="font-semibold">MoMo Today</span>
            <span className="p-1.5 rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981]">
              <Smartphone className="h-4 w-4" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#14181F] dark:text-[#F4F6F8] font-mono break-all">
            {formatGHS(incomingTodayAgg._sum.amount ?? 0)}
          </div>
          <div className="flex items-center justify-between text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            <span>{incomingTodayAgg._count.id} payments</span>
            <span className="text-[#D97706] dark:text-[#F59E0B] font-mono">{formatGHS(unclaimedAgg._sum.amount ?? 0)} unclaimed</span>
          </div>
        </div>

        {/* Active Accounts */}
        <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3.5 sm:p-4 space-y-2 hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40 transition-colors">
          <div className="flex items-center justify-between text-xs text-[#5A6270] dark:text-[#98A2B3]">
            <span className="font-semibold">Users</span>
            <span className="p-1.5 rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:text-[#10B981]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#14181F] dark:text-[#F4F6F8] font-mono">
            {userCount.toLocaleString()}
          </div>
          <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            {activeUsers} active in last 7 days
          </div>
        </div>
      </div>

      {/* Row 2: Networks & Delivery */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E6E1D8] dark:border-[#2A3441]">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
            <h2 className="font-display text-sm font-bold text-[#14181F] dark:text-[#F4F6F8] uppercase tracking-wider">
              Networks &amp; Delivery
            </h2>
          </div>
          <Link
            href="/admin/settings"
            className="text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981] hover:underline"
          >
            Edit Settings →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* MTN Ghana */}
          <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-xs">MTN GHANA</span>
              </div>
              <span className="rounded-full bg-[#FEF3C7] text-[#D97706] dark:bg-amber-500/20 dark:text-amber-300 px-2.5 py-0.5 text-[10px] font-mono font-bold">
                {providerMtnSetting?.value || "DIRECT_API"}
              </span>
            </div>
            <div className="text-xs text-[#5A6270] dark:text-[#98A2B3] space-y-1">
              <div className="flex justify-between">
                <span>Approved Numbers:</span>
                <span className="text-[#14181F] dark:text-[#F4F6F8] font-mono font-bold">{acceptedMtnCount} Numbers</span>
              </div>
              <div className="flex justify-between">
                <span>Waiting Check:</span>
                <span className="text-[#D97706] dark:text-[#F59E0B] font-mono font-bold">{pendingMtnCount}</span>
              </div>
            </div>
            <Link
              href="/admin/mtn-verification"
              className="block text-center rounded-xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#2A3441] py-1.5 text-[11px] font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors"
            >
              Check Numbers →
            </Link>
          </div>

          {/* Telecel Ghana */}
          <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-xs">TELECEL GHANA</span>
              </div>
              <span className="rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 px-2.5 py-0.5 text-[10px] font-mono font-bold">
                {providerTelecelSetting?.value || "PROVIDER_API"}
              </span>
            </div>
            <div className="text-xs text-[#5A6270] dark:text-[#98A2B3] space-y-1">
              <div className="flex justify-between">
                <span>Delivery:</span>
                <span className="text-[#0B6E4F] dark:text-[#10B981] font-bold">Fast Delivery</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="text-[#0B6E4F] dark:text-[#10B981] font-bold">Online</span>
              </div>
            </div>
            <Link
              href="/admin/order-api-logs"
              className="block text-center rounded-xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#2A3441] py-1.5 text-[11px] font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors"
            >
              View Logs →
            </Link>
          </div>

          {/* AirtelTigo */}
          <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                <span className="font-bold text-[#14181F] dark:text-[#F4F6F8] text-xs">AIRTELTIGO (AT)</span>
              </div>
              <span className="rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-300 px-2.5 py-0.5 text-[10px] font-mono font-bold">
                {providerAtSetting?.value || "PROVIDER_API"}
              </span>
            </div>
            <div className="text-xs text-[#5A6270] dark:text-[#98A2B3] space-y-1">
              <div className="flex justify-between">
                <span>BigTime &amp; Regular:</span>
                <span className="text-[#0B6E4F] dark:text-[#10B981] font-bold">On</span>
              </div>
              <div className="flex justify-between">
                <span>Status:</span>
                <span className="text-[#0B6E4F] dark:text-[#10B981] font-bold">Online</span>
              </div>
            </div>
            <Link
              href="/admin/exports"
              className="block text-center rounded-xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#2A3441] py-1.5 text-[11px] font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors"
            >
              Downloads →
            </Link>
          </div>
        </div>
      </div>

      {/* Row 3: Recent Orders */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E6E1D8] dark:border-[#2A3441]">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
            <h2 className="font-display text-sm font-bold text-[#14181F] dark:text-[#F4F6F8] uppercase tracking-wider">
              Recent Orders
            </h2>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981] hover:underline"
          >
            See All Orders →
          </Link>
        </div>

        <div className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441] overflow-x-auto">
          {recent.map((o) => (
            <div
              key={o.id}
              className="flex items-center justify-between gap-3 py-3 px-2 text-xs hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530] rounded-xl transition-colors"
            >
              <div className="min-w-0 flex-1 flex items-center gap-3">
                <span
                  className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                    o.network === "MTN"
                      ? "bg-amber-400"
                      : o.network === "TELECEL"
                      ? "bg-rose-500"
                      : "bg-blue-500"
                  }`}
                />
                <div className="min-w-0">
                  <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    {o.phoneNumber} · {o.gbAmount}GB {o.network}
                  </div>
                  <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] truncate">
                    {orderCode(o.id)} · {o.user.name} ({o.user.email}) · {formatDateTime(o.createdAt)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span className="font-bold font-mono text-[#14181F] dark:text-[#F4F6F8]">{formatGHS(o.amount)}</span>
                <StatusBadge status={o.status} />
              </div>
            </div>
          ))}

          {recent.length === 0 && (
            <p className="py-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">No recent orders yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
