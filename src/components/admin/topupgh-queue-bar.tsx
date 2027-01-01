"use client";

import * as React from "react";
import { Layers, RefreshCw, Clock, ChevronDown, ChevronUp, Zap } from "lucide-react";

interface QueuedOrderItem {
  id: number;
  phoneNumber: string;
  network: string;
  gbAmount: number;
  createdAt: string;
}

interface QueueState {
  active: boolean;
  count: number;
  dispatchDelayMinutes: number;
  oldestOrderAt: string | null;
  nextDispatchAt: string | null;
  dueNow: boolean;
  orders: QueuedOrderItem[];
}

function formatCountdown(targetIso: string | null, nowMs: number): string {
  if (!targetIso) return "—";
  const diff = Math.max(0, Date.parse(targetIso) - nowMs);
  if (diff <= 0) return "Due now";
  const totalSec = Math.ceil(diff / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, "0")}s` : `${secs}s`;
}

export function TopUpGhQueueBar({ refreshToken }: { refreshToken?: Date | null }) {
  const [queue, setQueue] = React.useState<QueueState | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [flushing, setFlushing] = React.useState(false);
  const [expanded, setExpanded] = React.useState(false);
  const [nowMs, setNowMs] = React.useState(() => Date.now());

  const flushNow = React.useCallback(async () => {
    setFlushing(true);
    try {
      await fetch("/api/admin/provider-apis/topupgh-queue", { method: "POST" });
    } catch {
      // ignore
    } finally {
      setFlushing(false);
    }
  }, []);

  const loadQueue = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/provider-apis/topupgh-queue", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setQueue(data);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadQueue();
    const timer = setInterval(() => void loadQueue(), 15000);
    return () => clearInterval(timer);
  }, [loadQueue, refreshToken]);

  React.useEffect(() => {
    if (!queue?.nextDispatchAt || queue.count === 0) return;
    const tick = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(tick);
  }, [queue?.nextDispatchAt, queue?.count]);

  if (!queue?.active) return null;

  const ready = queue.dueNow;
  const countdown = formatCountdown(queue.nextDispatchAt, nowMs);
  const delayMins = queue.dispatchDelayMinutes ?? 5;

  let pct = 0;
  if (queue.count > 0 && delayMins > 0 && queue.oldestOrderAt) {
    const elapsed = Math.max(0, nowMs - Date.parse(queue.oldestOrderAt));
    pct = Math.min(100, Math.round((elapsed / (delayMins * 60_000)) * 100));
  } else if (queue.count > 0 && ready) {
    pct = 100;
  }

  return (
    <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-3.5 sm:p-4 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
            <Layers className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                TopUpGH Wait Queue
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold font-mono ${
                  ready
                    ? "bg-emerald-50 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                    : "bg-[#FEF3C7] text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]"
                }`}
              >
                {ready ? <Zap className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                {queue.count} waiting
                {queue.count > 0 && !ready ? ` • ${countdown}` : ready ? " • ready now" : ""}
              </span>
            </div>
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
              {queue.count === 0
                ? `No orders waiting right now (min 5, max 50/batch, ${delayMins} min timer).`
                : queue.count < 5
                  ? `Waiting for minimum 5 orders (${queue.count}/5) before sending batch (max 50/batch).`
                  : ready
                    ? "Timer finished — waiting orders are ready to send in batches of up to 50."
                    : `Sends up to 50 waiting orders together in ${countdown} (${delayMins} min timer, min 5 orders).`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {ready && queue.count > 0 && (
            <button
              type="button"
              onClick={async () => {
                await flushNow();
                await loadQueue();
              }}
              disabled={flushing}
              className="inline-flex items-center gap-1 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-3 py-1.5 text-[11px] font-semibold text-white dark:text-[#0D1117] cursor-pointer disabled:opacity-50"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>{flushing ? "Sending..." : "Send Now"}</span>
            </button>
          )}
          {queue.orders.length > 0 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] px-2.5 py-1.5 text-[11px] font-semibold text-[#14181F] dark:text-[#F4F6F8] cursor-pointer"
            >
              <span>{expanded ? "Hide" : "View"} ({queue.count})</span>
              {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadQueue()}
            disabled={loading}
            aria-label="Refresh TopUpGH queue"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Timer Progress Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2EFE9] dark:bg-[#1D2530]">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            ready ? "bg-[#0B6E4F] dark:bg-[#10B981]" : "bg-[#D97706] dark:bg-[#F59E0B]"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Optional Queued Order Preview */}
      {expanded && queue.orders.length > 0 && (
        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] divide-y divide-[#E6E1D8] dark:divide-[#2A3441] max-h-48 overflow-y-auto text-xs">
          {queue.orders.map((o) => (
            <div key={o.id} className="flex items-center justify-between px-3 py-2 gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono font-bold text-[#14181F] dark:text-[#F4F6F8]">#{o.id}</span>
                <span className="font-mono text-[#5A6270] dark:text-[#98A2B3] truncate">{o.phoneNumber}</span>
              </div>
              <span className="shrink-0 font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                {o.network} {o.gbAmount}GB
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
