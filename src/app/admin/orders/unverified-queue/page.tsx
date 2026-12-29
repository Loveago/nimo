"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  CheckCircle2,
  Clock,
  PauseCircle,
  AlertTriangle,
} from "lucide-react";
import { formatGHS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";

interface QueuedOrder {
  id: number;
  phoneNumber: string;
  network: string;
  gbAmount: number;
  amount: number;
  packageName: string | null;
  reason: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string | null;
    username: string | null;
    email: string;
  } | null;
}

interface DispatchLog {
  id: string;
  orderId: number | null;
  providerReference: string | null;
  statusCode: number | null;
  success: boolean;
  errorMessage: string | null;
  createdAt: string;
}

interface QueueResponse {
  count: number;
  threshold: number;
  readyToFlush: boolean;
  topupghActive: boolean;
  tskVerificationEnabled: boolean;
  orders: QueuedOrder[];
  recentDispatches: DispatchLog[];
}

export default function UnverifiedQueuePage() {
  const { toast } = useToast();
  const [data, setData] = useState<QueueResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [flushing, setFlushing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const loadQueue = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/orders/unverified-queue", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load queue");
      const json: QueueResponse = await res.json();
      setData(json);
      setSelectedIds((prev) => prev.filter((id) => json.orders.some((o) => o.id === id)));
    } catch {
      toast("Failed to load Unverified Queue", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    loadQueue();
    const timer = setInterval(() => {
      loadQueue(false);
    }, 15000);
    return () => clearInterval(timer);
  }, [loadQueue]);

  const handleFlush = async (force = false) => {
    if (!data || data.count === 0) return;
    if (force && data.count < data.threshold) {
      const ok = window.confirm(
        `Only ${data.count}/${data.threshold} orders are queued. Force-send to TopUpGH now? (TopUpGH normally requires at least 5 orders.)`
      );
      if (!ok) return;
    }
    setFlushing(true);
    try {
      const res = await fetch("/api/admin/orders/unverified-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "flush", force }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Flush failed", "error");
      } else {
        toast(json.message || "Queue flush completed", json.flushed ? "success" : "info");
      }
      await loadQueue(true);
    } catch {
      toast("Failed to trigger queue flush", "error");
    } finally {
      setFlushing(false);
    }
  };

  const handleRemoveSelected = async () => {
    if (selectedIds.length === 0) return;
    const ok = window.confirm(
      `Remove ${selectedIds.length} selected order(s) from the fallback queue and hold them on manual PENDING?`
    );
    if (!ok) return;
    setRemoving(true);
    try {
      const res = await fetch("/api/admin/orders/unverified-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "remove", orderIds: selectedIds }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Failed to remove orders", "error");
      } else {
        toast(`Removed ${json.removed ?? selectedIds.length} order(s) from queue`, "success");
        setSelectedIds([]);
      }
      await loadQueue(true);
    } catch {
      toast("Failed to remove selected orders", "error");
    } finally {
      setRemoving(false);
    }
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const orders = data?.orders ?? [];
  const count = data?.count ?? 0;
  const threshold = data?.threshold ?? 5;
  const progressPct = Math.min(100, Math.round((count / threshold) * 100));
  const allSelected = orders.length > 0 && orders.every((o) => selectedIds.includes(o.id));

  return (
    <div className="space-y-6 p-4 sm:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5A6270] hover:text-[#0B6E4F] dark:text-[#98A2B3] dark:hover:text-[#10B981] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Orders
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                Unverified Queue
              </h1>
              <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                TSK unverified rejections held here and auto-sent to TopUpGH at {threshold} orders
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadQueue(true)}
            disabled={refreshing}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530] transition-colors cursor-pointer"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => handleFlush(count < threshold)}
            disabled={flushing || count === 0 || !data?.topupghActive}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0B6E4F] px-3.5 text-xs font-bold text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" />
            {flushing
              ? "Sending..."
              : count >= threshold
              ? `Send Batch to TopUpGH (${count})`
              : `Force Send (${count}/${threshold})`}
          </button>
        </div>
      </div>

      {/* Status & Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Progress card */}
        <div className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-5 dark:border-[#2A3441] dark:bg-[#151B23] md:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                Auto-Flush Threshold
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-[#14181F] dark:text-[#F4F6F8] tabular-nums">
                {count}{" "}
                <span className="text-base font-medium text-[#5A6270] dark:text-[#98A2B3]">
                  / {threshold} orders
                </span>
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                count >= threshold
                  ? "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                  : "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]"
              )}
            >
              {count >= threshold ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ready to Flush
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5" />
                  Waiting ({threshold - count} more)
                </>
              )}
            </span>
          </div>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#F2EFE9] dark:bg-[#1D2530]">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-300",
                count >= threshold
                  ? "bg-[#0B6E4F] dark:bg-[#10B981]"
                  : "bg-[#D97706] dark:bg-[#F59E0B]"
              )}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs text-[#5A6270] dark:text-[#98A2B3]">
            Duplicate protection is active: queued orders cannot be re-sent to TSK or picked up by the regular timer queue.
          </p>
        </div>

        {/* Provider Status card */}
        <div className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-5 dark:border-[#2A3441] dark:bg-[#151B23] space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
            Gateway Status
          </p>
          <div className="flex items-center justify-between rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] px-3 py-2.5 dark:border-[#2A3441] dark:bg-[#1D2530]">
            <span className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              TopUpGH Target
            </span>
            {data?.topupghActive ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0B6E4F]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                <CheckCircle2 className="h-3 w-3" /> Active
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-300">
                <PauseCircle className="h-3 w-3" /> Paused
              </span>
            )}
          </div>
          <div className="flex items-center justify-between rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] px-3 py-2.5 dark:border-[#2A3441] dark:bg-[#1D2530]">
            <span className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              TSK Verify Endpoint
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                data?.tskVerificationEnabled
                  ? "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                  : "bg-[#E6E1D8] text-[#5A6270] dark:bg-[#2A3441] dark:text-[#98A2B3]"
              )}
            >
              {data?.tskVerificationEnabled ? "ON" : "OFF"}
            </span>
          </div>
          {!data?.topupghActive && (
            <p className="flex items-start gap-1.5 text-[11px] text-[#D97706] dark:text-[#F59E0B]">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              TopUpGH is paused — orders stay safely queued on PENDING until re-enabled.
            </p>
          )}
        </div>
      </div>

      {/* Bulk actions bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 dark:border-rose-500/30 dark:bg-rose-950/30">
          <span className="text-xs font-semibold text-rose-800 dark:text-rose-200">
            {selectedIds.length} order(s) selected
          </span>
          <button
            type="button"
            disabled={removing}
            onClick={handleRemoveSelected}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {removing ? "Removing..." : "Remove from Queue"}
          </button>
        </div>
      )}

      {/* Queued Orders Table */}
      <div className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] dark:border-[#2A3441] dark:bg-[#151B23] overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E6E1D8] px-5 py-3.5 dark:border-[#2A3441]">
          <h2 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
            Queued Orders ({orders.length})
          </h2>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-14">
            <Spinner className="h-6 w-6 text-[#0B6E4F] dark:text-[#10B981]" />
          </div>
        ) : orders.length === 0 ? (
          <div className="py-14 px-4 text-center space-y-1.5">
            <CheckCircle2 className="mx-auto h-8 w-8 text-[#0B6E4F]/60 dark:text-[#10B981]/60" />
            <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              Fallback queue is empty
            </p>
            <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
              Any order rejected by TSK as unverified will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6E1D8] bg-[#F2EFE9] text-[11px] font-bold uppercase tracking-wider text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                  <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() =>
                        setSelectedIds(allSelected ? [] : orders.map((o) => o.id))
                      }
                      className="rounded border-[#E6E1D8] text-[#0B6E4F] focus:ring-[#0B6E4F] dark:border-[#2A3441] dark:text-[#10B981] cursor-pointer"
                    />
                  </th>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Bundle</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Customer / Subagent</th>
                  <th className="px-4 py-3">Rejection Reason</th>
                  <th className="px-4 py-3 text-right">Queued</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/60 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(o.id)}
                        onChange={() => toggleSelect(o.id)}
                        className="rounded border-[#E6E1D8] text-[#0B6E4F] focus:ring-[#0B6E4F] dark:border-[#2A3441] dark:text-[#10B981] cursor-pointer"
                      />
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-[#14181F] dark:text-[#F4F6F8]">
                      #{o.id}
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      {o.phoneNumber}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#5A6270] dark:text-[#98A2B3] whitespace-nowrap">
                      {o.network} · {o.gbAmount} GB
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8] tabular-nums">
                      {formatGHS(o.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                        {o.user?.name || o.user?.username || "—"}
                      </p>
                      <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">{o.user?.email || ""}</p>
                    </td>
                    <td
                      className="px-4 py-3 max-w-xs truncate text-[#D97706] dark:text-[#F59E0B]"
                      title={o.reason}
                    >
                      {o.reason || "Unverified number on TSK"}
                    </td>
                    <td className="px-4 py-3 text-right text-[#5A6270] dark:text-[#98A2B3] whitespace-nowrap">
                      {new Date(o.updatedAt).toLocaleString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
