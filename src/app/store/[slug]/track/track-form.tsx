"use client";

import * as React from "react";
import {
  Clock,
  CheckCircle2,
  FileWarning,
  Eye,
  ShieldCheck,
  Image as ImageIcon,
  ExternalLink,
  RefreshCw,
  Calendar,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { sanitizeCustomerRefundNote, sanitizeCustomerFacingText } from "@/lib/types";

interface DeliveryReportSummary {
  id: string;
  seq: number;
  code: string;
  status: string;
  reason?: string | null;
  adminResponse?: string | null;
  hasProof?: boolean;
  createdAt: string;
}

interface TrackedOrder {
  code: string;
  reference: string;
  phone?: string;
  email?: string | null;
  network: string;
  size: string;
  amount: number; // GHS
  status: string;
  createdAt: string;
  canReport?: boolean;
  deliveryReport?: DeliveryReportSummary | null;
  _hasReportedLocally?: boolean;
}

interface ReportDetailData {
  id: string;
  seq: number;
  code: string;
  status: string;
  reason: string | null;
  message: string | null;
  adminResponse: string | null;
  respondedAt: string | null;
  hasProof: boolean;
  proofImageUploadedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  events: {
    id: number;
    type: string;
    message: string | null;
    actorLabel: string;
    createdAt: string;
  }[];
}

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-[#FEF3C7] text-[#D97706] border border-amber-200 dark:bg-amber-500/15 dark:text-[#F59E0B] dark:border-amber-500/30",
  PROCESSING: "bg-[#0B6E4F]/10 text-[#0B6E4F] border border-[#0B6E4F]/25 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/30",
  COMPLETED: "bg-emerald-50 text-[#0B6E4F] border border-emerald-200 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/30",
  SUCCESS: "bg-emerald-50 text-[#0B6E4F] border border-emerald-200 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/30",
  FAILED: "bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  REFUNDED: "bg-[#F2EFE9] text-[#5A6270] border border-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3] dark:border-[#2A3441]",
};

const EVENT_LABELS: Record<string, string> = {
  SUBMITTED: "Report submitted",
  INVESTIGATION_STARTED: "Review started",
  RESPONSE_ADDED: "Reply from support",
  EVIDENCE_UPLOADED: "Delivery proof added",
  MARKED_DELIVERED: "Marked as sent",
  KEEP_INVESTIGATING: "Still checking",
  REJECTED: "Report closed",
  RESOLVED: "Report resolved",
  RESEND: "Order queued to resend",
  REFUND: "Order refunded",
  MARKED_UNDER_REVIEW: "Under review",
  REFUNDED: "Closed — refunded",
  CONFIRM_SENT: "Closed — data sent",
};

function getLocalDateString(d = new Date()) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTomorrowDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return getLocalDateString(d);
}

type DatePreset = "today" | "yesterday" | "past7" | "custom" | "all";

export function TrackForm({ slug }: { slug: string }) {
  const [query, setQuery] = React.useState("");
  const [datePreset, setDatePreset] = React.useState<DatePreset>("today");
  const [date, setDate] = React.useState(getLocalDateString);
  const [startDate, setStartDate] = React.useState("");
  const [endDate, setEndDate] = React.useState("");
  const maxDate = React.useMemo(() => getTomorrowDateString(), []);

  const handlePresetChange = (preset: DatePreset) => {
    setDatePreset(preset);
    const now = new Date();
    if (preset === "all") {
      setDate("");
      setStartDate("");
      setEndDate("");
    } else if (preset === "today") {
      setDate(getLocalDateString(now));
      setStartDate("");
      setEndDate("");
    } else if (preset === "yesterday") {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      setDate(getLocalDateString(y));
      setStartDate("");
      setEndDate("");
    } else if (preset === "past7") {
      const past = new Date(now);
      past.setDate(past.getDate() - 7);
      setDate("");
      setStartDate(getLocalDateString(past));
      setEndDate(getLocalDateString(now));
    } else if (preset === "custom") {
      if (!date) setDate(getLocalDateString(now));
      setStartDate("");
      setEndDate("");
    }
  };

  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [results, setResults] = React.useState<TrackedOrder[] | null>(null);

  // Single-action reporting state
  const [submittingReference, setSubmittingReference] = React.useState<string | null>(null);
  const [reportSuccessMessage, setReportSuccessMessage] = React.useState("");
  const [reportErrorMessage, setReportErrorMessage] = React.useState("");

  // Report Detail View State
  const [viewReportOrder, setViewReportOrder] = React.useState<TrackedOrder | null>(null);
  const [viewReportId, setViewReportId] = React.useState<string | null>(null);
  const [reportDetail, setReportDetail] = React.useState<ReportDetailData | null>(null);
  const [loadingDetail, setLoadingDetail] = React.useState(false);
  const [proofModalOpen, setProofModalOpen] = React.useState(false);

  async function track(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 4) {
      setError("Enter recipient phone number (e.g. 024 XXX XXXX), order ID, or payment reference.");
      return;
    }
    const digits = q.replace(/\D/g, "");
    const isPhone = !/[a-zA-Z]/.test(q) && digits.length >= 9;
    if (isPhone && datePreset === "custom" && !date) {
      setError("Please select the date the order was placed when tracking by phone number.");
      return;
    }
    setBusy(true);
    setError("");
    setResults(null);
    setReportSuccessMessage("");
    setReportErrorMessage("");

    const payload: { query: string; date?: string; startDate?: string; endDate?: string } = {
      query: q,
    };
    if (datePreset === "past7") {
      payload.startDate = startDate;
      payload.endDate = endDate;
    } else if (datePreset === "today" || datePreset === "yesterday" || datePreset === "custom") {
      if (date) payload.date = date;
    }

    try {
      const res = await fetch(`/api/store/${slug}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not look up that order");
      setResults(data.orders as TrackedOrder[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not look up that order");
    } finally {
      setBusy(false);
    }
  }

  // Single action direct report (NO POPUP)
  async function directReportOrder(order: TrackedOrder) {
    setSubmittingReference(order.reference);
    setReportErrorMessage("");
    setReportSuccessMessage("");

    // Optimistically update locally so the button immediately turns to "Under Review"
    setResults((prev) =>
      prev
        ? prev.map((o) =>
            o.reference === order.reference
              ? {
                  ...o,
                  _hasReportedLocally: true,
                  canReport: false,
                  deliveryReport: {
                    id: "",
                    seq: 0,
                    code: "NR-PENDING",
                    status: "UNDER_REVIEW",
                    createdAt: new Date().toISOString(),
                  },
                }
              : o
          )
        : prev
    );

    try {
      const res = await fetch(`/api/store/${slug}/track/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: order.reference,
          reason: "Data not received",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to submit report");
      }

      // Update with server report ID & code
      setResults((prev) =>
        prev
          ? prev.map((o) =>
              o.reference === order.reference
                ? {
                    ...o,
                    _hasReportedLocally: true,
                    canReport: false,
                    deliveryReport: {
                      id: data.report?.id || "",
                      seq: data.report?.seq || 0,
                      code: data.report?.code || "NR-00000",
                      status: data.report?.status || "UNDER_REVIEW",
                      createdAt: data.report?.createdAt || new Date().toISOString(),
                    },
                  }
                : o
            )
          : prev
      );

      setReportSuccessMessage("Report submitted — our team and network provider will investigate.");
    } catch (err) {
      // Revert optimistic update on error
      setResults((prev) =>
        prev
          ? prev.map((o) =>
              o.reference === order.reference
                ? {
                    ...o,
                    _hasReportedLocally: false,
                    canReport: true,
                    deliveryReport: null,
                  }
                : o
            )
          : prev
      );
      setReportErrorMessage(err instanceof Error ? err.message : "Failed to submit report");
    } finally {
      setSubmittingReference(null);
    }
  }

  // Open report detail modal
  async function openReportDetail(order: TrackedOrder, reportId: string) {
    if (!reportId) return;
    setViewReportOrder(order);
    setViewReportId(reportId);
    setLoadingDetail(true);
    setReportDetail(null);
    try {
      const res = await fetch(
        `/api/store/${slug}/track/report/${reportId}?reference=${encodeURIComponent(order.reference)}`
      );
      const data = await res.json();
      if (res.ok && data.report) {
        setReportDetail(data.report);
      }
    } catch (err) {
      console.error("Failed to load report detail:", err);
    } finally {
      setLoadingDetail(false);
    }
  }

  function renderReportElement(o: TrackedOrder) {
    const isCompleted = o.status === "COMPLETED" || o.status === "SUCCESS";
    const rep = o.deliveryReport;
    const isSubmitting = submittingReference === o.reference;

    // If order has an existing report or was just reported
    if (rep || o._hasReportedLocally) {
      const status = rep?.status || "UNDER_REVIEW";
      const isDelivered = status === "DELIVERED" || status === "CONFIRM_SENT";
      const isResolved = status === "RESOLVED";
      const isRefunded = status === "REFUNDED";
      const isRejected = status === "REJECTED";

      let badgeText = "Under Review";
      let badgeCls =
        "bg-[#FEF3C7] text-[#D97706] border-amber-200 dark:bg-amber-500/15 dark:text-[#F59E0B] dark:border-amber-500/30";
      if (isDelivered) {
        badgeText = rep?.hasProof ? "Sent (Proof)" : "Confirm Sent";
        badgeCls =
          "bg-emerald-50 text-[#0B6E4F] border-emerald-200 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/30";
      } else if (isResolved) {
        badgeText = "Resolved";
        badgeCls =
          "bg-[#0B6E4F]/10 text-[#0B6E4F] border-[#0B6E4F]/25 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:border-[#10B981]/30";
      } else if (isRefunded) {
        badgeText = "Refunded";
        badgeCls =
          "bg-[#F2EFE9] text-[#5A6270] border-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3] dark:border-[#2A3441]";
      } else if (isRejected) {
        badgeText = "Closed";
        badgeCls =
          "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30";
      }

      return (
        <button
          type="button"
          disabled={!rep?.id}
          onClick={() => {
            if (rep?.id) openReportDetail(o, rep.id);
          }}
          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${badgeCls} ${
            rep?.id ? "cursor-pointer hover:opacity-80" : "cursor-default"
          }`}
          title={rep?.id ? "Click to view report status and proof" : "Under Review"}
        >
          <Clock className="h-3 w-3 shrink-0" />
          <span>{badgeText}</span>
          {rep?.hasProof && <Eye className="h-3 w-3 ml-0.5 shrink-0" />}
        </button>
      );
    }

    // Direct 1-action report button for completed orders (NO POPUP)
    if (isCompleted && o.canReport !== false) {
      return (
        <button
          type="button"
          onClick={() => directReportOrder(o)}
          disabled={isSubmitting}
          className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#D97706] transition hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-[#F59E0B] dark:hover:bg-amber-500/25"
          title="Report this order as data not received"
        >
          {isSubmitting ? (
            <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" />
          ) : (
            <FileWarning className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{isSubmitting ? "Submitting…" : "Report"}</span>
        </button>
      );
    }

    return null;
  }

  return (
    <>
      <form onSubmit={track} className="space-y-4">
        <div>
          <label htmlFor="track-query" className="block text-xs font-semibold uppercase tracking-wider text-[#14181F] dark:text-[#F4F6F8]">
            Phone Number, Email, or Order Reference
          </label>
          <div className="relative mt-2">
            <input
              id="track-query"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="024 XXX XXXX · you@example.com · CT-ST-... · STF-..."
              className="h-11 w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-4 text-sm font-medium text-[#14181F] dark:text-[#F4F6F8] outline-none transition-colors placeholder:text-[#5A6270]/70 focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">Supported:</span>
            <span className="rounded-full bg-[#F2EFE9] dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] px-2.5 py-0.5 text-[#14181F] dark:text-[#F4F6F8] font-mono">10-digit Phone</span>
            <span className="rounded-full bg-[#F2EFE9] dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] px-2.5 py-0.5 text-[#14181F] dark:text-[#F4F6F8] font-mono">Receipt Email</span>
            <span className="rounded-full bg-[#F2EFE9] dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] px-2.5 py-0.5 text-[#14181F] dark:text-[#F4F6F8] font-mono">Order Ref</span>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
              Order Date
            </label>
            <span className="text-[11px] font-normal text-[#5A6270] dark:text-[#98A2B3] font-mono">
              Faster search
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
            {[
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "past7", label: "Past 7 Days" },
              { id: "custom", label: "Custom Date" },
              { id: "all", label: "All Dates" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id as DatePreset)}
                className={`rounded-xl px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  datePreset === p.id
                    ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                    : "border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {datePreset === "custom" && (
            <input
              id="track-date"
              type="date"
              value={date}
              max={maxDate}
              onChange={(e) => setDate(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3.5 text-xs font-mono text-[#14181F] dark:text-[#F4F6F8] outline-none transition-colors focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
            />
          )}

          {datePreset === "today" && (
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
              Showing orders from today ({date}).
            </p>
          )}
          {datePreset === "yesterday" && (
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
              Showing orders from yesterday ({date}).
            </p>
          )}
          {datePreset === "past7" && (
            <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
              Showing orders from {startDate} to {endDate}.
            </p>
          )}
          {datePreset === "all" && (
            <p className="text-[11px] text-[#D97706] dark:text-[#F59E0B] font-mono">
              Showing all past orders for this search.
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={busy}
          className="w-full h-11 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-xs font-semibold uppercase tracking-wider text-white dark:text-[#0D1117] transition-colors active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          {busy ? "Checking Order…" : "Check Order"}
        </button>
        {error && (
          <p className="mt-3 rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2 text-xs text-rose-700 dark:text-rose-400">
            {error}
          </p>
        )}
      </form>

      {reportSuccessMessage && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 dark:bg-[#10B981]/15 p-3 text-xs text-[#0B6E4F] dark:text-[#10B981] border border-emerald-200 dark:border-[#10B981]/30">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0B6E4F] dark:text-[#10B981] mt-0.5" />
          <span>{reportSuccessMessage}</span>
        </div>
      )}

      {reportErrorMessage && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800/50">
          <FileWarning className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          <span>{reportErrorMessage}</span>
        </div>
      )}

      {results && (
        <div className="mt-6 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
            {results.length === 0
              ? "No orders found for that search."
              : `${results.length} order${results.length === 1 ? "" : "s"} found`}
          </p>
          {results.map((o) => (
            <div
              key={o.reference}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-4"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8] tabular-nums">
                    {o.network} {o.size} — ₵{o.amount.toFixed(2)}
                  </p>
                  {o.phone && (
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                      ({o.phone})
                    </span>
                  )}
                  {o.email && (
                    <span className="text-xs text-[#5A6270] dark:text-[#98A2B3] truncate max-w-[180px] font-mono" title={o.email}>
                      · {o.email}
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-xs font-mono tabular-nums text-[#5A6270] dark:text-[#98A2B3]">
                  {o.code} · {new Date(o.createdAt).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <span
                  className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wider border ${STATUS_STYLES[o.status] ?? STATUS_STYLES.REFUNDED}`}
                >
                  {o.status}
                </span>

                {/* Direct 1-action report button or report status badge */}
                {renderReportElement(o)}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Report Detail Modal (opens when clicking on an existing report badge) */}
      {viewReportId && viewReportOrder && (
        <Dialog
          open={Boolean(viewReportId)}
          onClose={() => {
            setViewReportId(null);
            setViewReportOrder(null);
            setProofModalOpen(false);
          }}
          title={reportDetail ? `Report ${reportDetail.code}` : "Report Status"}
          description="Check the status and details of your report."
          className="max-w-lg"
        >
          <div className="p-4 sm:p-5 space-y-4 max-h-[70vh] overflow-y-auto">
            {loadingDetail ? (
              <div className="flex items-center justify-center py-8">
                <RefreshCw className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#10B981]" />
              </div>
            ) : reportDetail ? (
              <>
                <div className="flex items-center justify-between rounded-2xl bg-[#FAF9F6] p-3 dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441]">
                  <div>
                    <div className="font-mono text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">
                      {reportDetail.code}
                    </div>
                    <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
                      Submitted: {new Date(reportDetail.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${
                      reportDetail.status === "DELIVERED" || reportDetail.status === "CONFIRM_SENT"
                        ? "bg-emerald-100 text-[#0B6E4F] dark:bg-[#10B981]/20 dark:text-[#10B981]"
                        : reportDetail.status === "RESOLVED"
                        ? "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/20 dark:text-[#10B981]"
                        : reportDetail.status === "REFUNDED"
                        ? "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#151B23] dark:text-[#98A2B3]"
                        : reportDetail.status === "REJECTED"
                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                        : "bg-[#FEF3C7] text-[#D97706] dark:bg-amber-500/20 dark:text-[#F59E0B]"
                    }`}
                  >
                    {reportDetail.status.replace(/_/g, " ")}
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div>
                    <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">Reason: </span>
                    <span className="text-[#5A6270] dark:text-[#98A2B3]">{reportDetail.reason || "Data not received"}</span>
                  </div>
                  {reportDetail.adminResponse && (
                    <div className="rounded-2xl border border-[#0B6E4F]/25 bg-[#0B6E4F]/10 p-3 text-xs dark:border-[#10B981]/30 dark:bg-[#10B981]/10">
                      <div className="font-semibold text-[#0B6E4F] dark:text-[#10B981] mb-1 flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                        Support Reply
                      </div>
                      <p className="text-[#14181F] dark:text-[#F4F6F8]">
                        {sanitizeCustomerRefundNote(reportDetail.adminResponse, viewReportOrder?.amount)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Delivery Proof Evidence */}
                {reportDetail.hasProof && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3 dark:border-[#10B981]/30 dark:bg-[#10B981]/10">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                        <ImageIcon className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                        <span>Delivery Proof Attached</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setProofModalOpen(true)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981] underline hover:opacity-80"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Proof
                      </button>
                    </div>
                  </div>
                )}

                {/* Timeline Events */}
                {reportDetail.events && reportDetail.events.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#E6E1D8] dark:border-[#2A3441]">
                    <div className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      Updates
                    </div>
                    <div className="space-y-2">
                      {reportDetail.events.map((evt) => (
                        <div
                          key={evt.id}
                          className="flex items-start gap-2.5 text-[11px] text-[#5A6270] dark:text-[#98A2B3]"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981] mt-1.5 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <span className="font-medium text-[#14181F] dark:text-[#F4F6F8]">
                              {sanitizeCustomerFacingText(EVENT_LABELS[evt.type] || evt.type)}
                            </span>
                            {evt.message && (
                              <p className="text-[#5A6270] dark:text-[#98A2B3]">
                                {sanitizeCustomerFacingText(evt.message)}
                              </p>
                            )}
                          </div>
                          <span className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] shrink-0">
                            {new Date(evt.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] text-center py-4">Report information not available.</p>
            )}
          </div>
        </Dialog>
      )}

      {/* Proof Image Viewer Dialog */}
      {proofModalOpen && viewReportId && viewReportOrder && (
        <Dialog
          open={proofModalOpen}
          onClose={() => setProofModalOpen(false)}
          title="Delivery Proof"
          description="Confirmation screenshot for your data delivery."
          className="max-w-2xl"
        >
          <div className="p-4 sm:p-5 flex flex-col items-center justify-center space-y-3">
            <div className="max-h-[60vh] overflow-auto rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] p-2 bg-[#FAF9F6] dark:bg-[#0D1117]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/store/${slug}/track/report/${viewReportId}/proof?reference=${encodeURIComponent(
                  viewReportOrder.reference
                )}`}
                alt="Delivery proof"
                className="max-h-[55vh] w-auto rounded-xl object-contain"
              />
            </div>
            <a
              href={`/api/store/${slug}/track/report/${viewReportId}/proof?reference=${encodeURIComponent(
                viewReportOrder.reference
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981] hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open full image in new tab
            </a>
          </div>
        </Dialog>
      )}
    </>
  );
}
