"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Tag,
  Snowflake,
  EyeOff,
  Eye,
  RotateCcw,
  Megaphone,
  Bell,
  Users,
  Send,
  Save,
  Search,
  PauseCircle,
  PlayCircle,
  CheckCircle2,
  AlertTriangle,
  Info,
  Sparkles,
  Check,
  ImagePlus,
  Trash2,
  X,
} from "lucide-react";
import { formatGHS } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";

interface ControlSubAgent {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status?: string;
  balance?: number;
  orderCount: number;
  tierLevel?: 1 | 2 | 3;
  referredByName?: string | null;
}

interface ControlPackage {
  packageId: string;
  network: string;
  name: string;
  gbAmount: number;
  agentCost: number;
  subAgentWholesalePrice: number;
  profitMargin: number;
  isCustomized: boolean;
  promoPriceGHS?: number | null;
  promoLabel?: string | null;
  promoAudience?: string;
  promoRecipientIds?: string[];
  promoEndsAt?: string | null;
  isFrozen?: boolean;
  isHidden?: boolean;
}

interface DraftRow {
  priceGHS: string;
  promoPriceGHS: string;
  dirty: boolean;
}

interface AnnouncementState {
  enabled: boolean;
  title: string;
  message: string;
  tone: "info" | "success" | "warning" | "danger";
}

interface AffiliatePopupState {
  enabled: boolean;
  title: string;
  message: string;
  imageUrl: string | null;
  buttonLabel: string;
  buttonUrl: string;
}

const NETWORK_BADGE: Record<string, { dot: string; text: string; bg: string }> = {
  MTN: {
    dot: "bg-amber-400",
    text: "text-amber-800 dark:text-amber-300",
    bg: "bg-amber-50 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30",
  },
  TELECEL: {
    dot: "bg-red-500",
    text: "text-red-700 dark:text-red-300",
    bg: "bg-red-50 border-red-200 dark:bg-red-500/10 dark:border-red-500/30",
  },
  AIRTELTIGO: {
    dot: "bg-blue-500",
    text: "text-blue-700 dark:text-blue-300",
    bg: "bg-blue-50 border-blue-200 dark:bg-blue-500/10 dark:border-blue-500/30",
  },
};

export function AffiliateControlDeck({
  subAgents: initialSubAgents,
  onRefreshOverview,
}: {
  subAgents: ControlSubAgent[];
  onRefreshOverview?: () => void;
}) {
  const { toast } = useToast();
  const [section, setSection] = useState<"promos" | "announcements" | "subagents">("promos");
  const [loading, setLoading] = useState(true);
  const [packages, setPackages] = useState<ControlPackage[]>([]);
  const [drafts, setDrafts] = useState<Record<string, DraftRow>>({});
  const [subAgents, setSubAgents] = useState<ControlSubAgent[]>(initialSubAgents);

  // Filters
  const [networkFilter, setNetworkFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PROMO" | "FROZEN" | "HIDDEN" | "CUSTOM">("ALL");
  const [pkgSearch, setPkgSearch] = useState("");
  const [pkgBusyId, setPkgBusyId] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);

  // Global Promo Settings
  const [promoEnabled, setPromoEnabled] = useState(false);
  const [promoLabel, setPromoLabel] = useState("Special Promo");
  const [promoAudience, setPromoAudience] = useState<"ALL" | "SELECTED">("ALL");
  const [promoRecipients, setPromoRecipients] = useState<string[]>([]);
  const [promoEndsAt, setPromoEndsAt] = useState("");
  const [promoSearch, setPromoSearch] = useState("");

  // Announcement state
  const [ann, setAnn] = useState<AnnouncementState>({
    enabled: false,
    title: "",
    message: "",
    tone: "info",
  });
  const [savingAnn, setSavingAnn] = useState(false);

  // Pop-Up Notification state
  const popupFileRef = useRef<HTMLInputElement>(null);
  const [popup, setPopup] = useState<AffiliatePopupState>({
    enabled: false,
    title: "",
    message: "",
    imageUrl: null,
    buttonLabel: "Got it",
    buttonUrl: "",
  });
  const [savingPopup, setSavingPopup] = useState(false);
  const [uploadingPopupImg, setUploadingPopupImg] = useState(false);
  const [showPopupPreview, setShowPopupPreview] = useState(false);

  // Notification blast state
  const [notifTarget, setNotifTarget] = useState<"ALL" | "SELECTED">("ALL");
  const [notifRecipients, setNotifRecipients] = useState<string[]>([]);
  const [notifType, setNotifType] = useState<"INFO" | "SUCCESS" | "WARNING" | "DANGER">("INFO");
  const [notifTitle, setNotifTitle] = useState("");
  const [notifMessage, setNotifMessage] = useState("");
  const [notifSearch, setNotifSearch] = useState("");
  const [sendingNotif, setSendingNotif] = useState(false);

  // Sub-agent control state
  const [subSearch, setSubSearch] = useState("");
  const [subBusyId, setSubBusyId] = useState<string | null>(null);

  useEffect(() => {
    setSubAgents(initialSubAgents);
  }, [initialSubAgents]);

  const hydrateDrafts = (list: ControlPackage[]) => {
    const next: Record<string, DraftRow> = {};
    let foundPromo: ControlPackage | undefined;
    for (const p of list) {
      next[p.packageId] = {
        priceGHS: Number(p.subAgentWholesalePrice).toFixed(2),
        promoPriceGHS:
          p.promoPriceGHS && p.promoPriceGHS > 0
            ? Number(p.promoPriceGHS).toFixed(2)
            : "",
        dirty: false,
      };
      if (!foundPromo && p.promoPriceGHS && p.promoPriceGHS > 0) {
        foundPromo = p;
      }
    }
    setDrafts(next);
    if (foundPromo) {
      setPromoEnabled(true);
      setPromoLabel(foundPromo.promoLabel || "Special Promo");
      setPromoAudience(foundPromo.promoAudience === "SELECTED" ? "SELECTED" : "ALL");
      setPromoRecipients(
        Array.isArray(foundPromo.promoRecipientIds) ? foundPromo.promoRecipientIds : []
      );
      setPromoEndsAt(foundPromo.promoEndsAt ? foundPromo.promoEndsAt.slice(0, 16) : "");
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [priceRes, annRes, popupRes] = await Promise.all([
        fetch("/api/affiliate/pricing", { cache: "no-store" }),
        fetch("/api/affiliate/announcements", { cache: "no-store" }),
        fetch("/api/affiliate/popup", { cache: "no-store" }),
      ]);
      if (priceRes.ok) {
        const json = await priceRes.json();
        const sheet: ControlPackage[] = Array.isArray(json.sheet) ? json.sheet : [];
        setPackages(sheet);
        hydrateDrafts(sheet);
      }
      if (annRes.ok) {
        const json = await annRes.json();
        if (json.announcement) {
          setAnn({
            enabled: Boolean(json.announcement.enabled),
            title: json.announcement.title || "",
            message: json.announcement.message || "",
            tone: json.announcement.tone || "info",
          });
        }
      }
      if (popupRes.ok) {
        const json = await popupRes.json();
        if (json.popup) {
          setPopup({
            enabled: Boolean(json.popup.enabled),
            title: json.popup.title || "",
            message: json.popup.message || "",
            imageUrl: json.popup.imageUrl || null,
            buttonLabel: json.popup.buttonLabel || "Got it",
            buttonUrl: json.popup.buttonUrl || "",
          });
        }
      }
    } catch {
      toast("Failed to load partner controls.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDraft = (packageId: string, field: "priceGHS" | "promoPriceGHS", value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [packageId]: {
        priceGHS: prev[packageId]?.priceGHS ?? "",
        promoPriceGHS: prev[packageId]?.promoPriceGHS ?? "",
        [field]: value,
        dirty: true,
      },
    }));
  };

  const dirtyCount = useMemo(
    () => Object.values(drafts).filter((d) => d.dirty).length,
    [drafts]
  );

  const handleSaveAllPricing = async () => {
    if (promoEnabled && promoAudience === "SELECTED" && promoRecipients.length === 0) {
      toast("Please pick at least one partner for promo pricing, or switch to Everyone.", "error");
      return;
    }

    const payload: Array<{
      packageId: string;
      priceGHS: number;
      promoPriceGHS: number | null;
      promoLabel: string | null;
      promoAudience: "ALL" | "SELECTED";
      promoRecipientIds: string[];
      promoEndsAt: string | null;
    }> = [];

    for (const pkg of packages) {
      const d = drafts[pkg.packageId];
      if (!d) continue;
      const regular = parseFloat(d.priceGHS);
      const promoNum = d.promoPriceGHS.trim() ? parseFloat(d.promoPriceGHS) : null;

      const hasAnyPromo =
        (promoNum !== null && !isNaN(promoNum) && promoNum > 0) ||
        Boolean(pkg.promoPriceGHS && pkg.promoPriceGHS > 0);
      if (!d.dirty && !hasAnyPromo) continue;
      if (isNaN(regular) || regular <= 0) continue;

      const applyPromo = promoEnabled && promoNum !== null && !isNaN(promoNum) && promoNum > 0;

      payload.push({
        packageId: pkg.packageId,
        priceGHS: regular,
        promoPriceGHS: applyPromo ? promoNum : null,
        promoLabel: applyPromo ? promoLabel.trim() || "Promo" : null,
        promoAudience: promoAudience,
        promoRecipientIds: promoAudience === "ALL" ? [] : promoRecipients,
        promoEndsAt: applyPromo && promoEndsAt ? new Date(promoEndsAt).toISOString() : null,
      });
    }

    if (payload.length === 0) {
      toast("No changes to save yet — edit a price or promo field first.", "info");
      return;
    }

    setSavingAll(true);
    try {
      const res = await fetch("/api/affiliate/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prices: payload }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        toast(json.error || "Failed to save prices.", "error");
        return;
      }
      toast(`Saved ${payload.length} plan price${payload.length === 1 ? "" : "s"}!`, "success");
      await loadData();
    } catch {
      toast("Error saving prices.", "error");
    } finally {
      setSavingAll(false);
    }
  };

  const handleToggleVisibility = async (
    pkg: ControlPackage,
    patch: { isFrozen?: boolean; isHidden?: boolean }
  ) => {
    setPkgBusyId(pkg.packageId);
    try {
      const res = await fetch("/api/affiliate/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packageId: pkg.packageId, ...patch }),
      });
      if (!res.ok) {
        toast("Failed to update plan status.", "error");
        return;
      }
      setPackages((prev) =>
        prev.map((p) => (p.packageId === pkg.packageId ? { ...p, ...patch } : p))
      );
      if (typeof patch.isFrozen === "boolean") {
        toast(patch.isFrozen ? `${pkg.name} paused.` : `${pkg.name} active again.`, "info");
      }
      if (typeof patch.isHidden === "boolean") {
        toast(patch.isHidden ? `${pkg.name} hidden from partners.` : `${pkg.name} visible again.`, "info");
      }
    } finally {
      setPkgBusyId(null);
    }
  };

  const handleResetPrice = async (pkg: ControlPackage) => {
    if (!window.confirm(`Reset ${pkg.name} back to your cost and clear its custom price/promo?`)) {
      return;
    }
    setPkgBusyId(pkg.packageId);
    try {
      const res = await fetch(
        `/api/affiliate/pricing?packageId=${encodeURIComponent(pkg.packageId)}&mode=reset`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast("Failed to reset plan price.", "error");
        return;
      }
      toast(`Reset ${pkg.name} to your cost.`, "success");
      await loadData();
    } finally {
      setPkgBusyId(null);
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAnn(true);
    try {
      const res = await fetch("/api/affiliate/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ann),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Failed to save message.", "error");
        return;
      }
      toast(
        ann.enabled
          ? "Banner message is now live for your partners!"
          : "Banner message saved (turned off).",
        "success"
      );
    } finally {
      setSavingAnn(false);
    }
  };

  const handlePopupImageUpload = async (file: File) => {
    setUploadingPopupImg(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/affiliate/popup-upload", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Image upload failed.", "error");
        return;
      }
      setPopup((p) => ({ ...p, imageUrl: json.url }));
      toast("Pop-up image uploaded!", "success");
    } catch {
      toast("Upload failed. Please try again.", "error");
    } finally {
      setUploadingPopupImg(false);
      if (popupFileRef.current) popupFileRef.current.value = "";
    }
  };

  const handleSavePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPopup(true);
    try {
      const res = await fetch("/api/affiliate/popup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(popup),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Failed to save pop-up.", "error");
        return;
      }
      toast(
        popup.enabled
          ? "Pop-up message is now live for your partners!"
          : "Pop-up message saved (turned off).",
        "success"
      );
    } catch {
      toast("Error saving pop-up.", "error");
    } finally {
      setSavingPopup(false);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) {
      toast("Enter both a title and message.", "error");
      return;
    }
    if (notifTarget === "SELECTED" && notifRecipients.length === 0) {
      toast("Select at least one partner.", "error");
      return;
    }
    setSendingNotif(true);
    try {
      const res = await fetch("/api/affiliate/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: notifTitle.trim(),
          message: notifMessage.trim(),
          type: notifType,
          target: notifTarget,
          recipientIds: notifTarget === "SELECTED" ? notifRecipients : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Failed to send alert.", "error");
        return;
      }
      toast(`Alert sent to ${json.sent} partner(s)!`, "success");
      setNotifTitle("");
      setNotifMessage("");
      setNotifRecipients([]);
    } finally {
      setSendingNotif(false);
    }
  };

  const handleToggleSubAgentStatus = async (sub: ControlSubAgent) => {
    const nextStatus = sub.status === "SUSPENDED" ? "ACTIVE" : "SUSPENDED";
    const ok = window.confirm(
      nextStatus === "SUSPENDED"
        ? `Pause ${sub.name}'s account?`
        : `Turn ${sub.name}'s account back on?`
    );
    if (!ok) return;
    setSubBusyId(sub.id);
    try {
      const res = await fetch("/api/affiliate/subagents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subAgentId: sub.id, status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not update partner status.", "error");
        return;
      }
      setSubAgents((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, status: nextStatus } : s))
      );
      toast(`${sub.name} is now ${nextStatus === "SUSPENDED" ? "Paused" : "Active"}.`, "success");
      onRefreshOverview?.();
    } finally {
      setSubBusyId(null);
    }
  };

  const groupedPackages = useMemo(() => {
    const q = pkgSearch.trim().toLowerCase();
    const filtered = packages.filter((p) => {
      if (networkFilter !== "ALL" && p.network.toUpperCase() !== networkFilter) return false;
      if (statusFilter === "PROMO" && !(p.promoPriceGHS && p.promoPriceGHS > 0)) return false;
      if (statusFilter === "FROZEN" && !p.isFrozen) return false;
      if (statusFilter === "HIDDEN" && !p.isHidden) return false;
      if (statusFilter === "CUSTOM" && !p.isCustomized) return false;
      if (q && !p.name.toLowerCase().includes(q) && !`${p.gbAmount}gb`.includes(q)) return false;
      return true;
    });

    const groups = new Map<string, ControlPackage[]>();
    for (const p of filtered) {
      const key = p.network.toUpperCase();
      const list = groups.get(key) || [];
      list.push(p);
      groups.set(key, list);
    }
    return Array.from(groups.entries());
  }, [packages, networkFilter, statusFilter, pkgSearch]);

  const filteredSubAgents = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return subAgents;
    return subAgents.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q)
    );
  }, [subAgents, subSearch]);

  const toneClasses = {
    info: "border-[#E6E1D8] bg-[#F2EFE9] text-[#14181F] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8]",
    success: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
    warning: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200",
    danger: "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200",
  };

  return (
    <div className="space-y-6">
      {/* Clean Sub-Nav Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "promos", label: "Prices & Promos", icon: Tag },
          { key: "announcements", label: "Messages & Pop-ups", icon: Megaphone },
          { key: "subagents", label: `Partners (${subAgents.length})`, icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSection(item.key as typeof section)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer",
                active
                  ? "border-[#0B6E4F] bg-[#0B6E4F] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#0D1117]"
                  : "border-[#E6E1D8] bg-[#FFFFFF] text-[#5A6270] hover:border-[#0B6E4F]/50 hover:text-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3] dark:hover:text-[#10B981]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* SECTION 1: PRICING PROFILE STYLE PROMO & PACKAGE EDITOR */}
      {section === "promos" && (
        <div className="space-y-5">
          {/* Promo Campaign Control Card */}
          <div className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-5 sm:p-6 dark:border-[#2A3441] dark:bg-[#151B23] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E1D8] pb-4 dark:border-[#2A3441]">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    Promo Prices
                  </h3>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                    Turn promo prices on or off, pick who gets them, and set prices on each plan below.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={promoEnabled}
                onClick={() => setPromoEnabled((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-bold transition-all cursor-pointer shrink-0 w-fit",
                  promoEnabled
                    ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                    : "border-[#E6E1D8] bg-[#F2EFE9] text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                )}
              >
                <span
                  className={cn(
                    "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                    promoEnabled ? "bg-[#0B6E4F] dark:bg-[#10B981]" : "bg-[#5A6270]/40 dark:bg-[#2A3441]"
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform",
                      promoEnabled ? "translate-x-4.5" : "translate-x-1"
                    )}
                  />
                </span>
                <span>{promoEnabled ? "Promo ON" : "Promo OFF"}</span>
              </button>
            </div>

            {/* Promo Meta & Audience Selector */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                  Promo Name
                </label>
                <input
                  type="text"
                  value={promoLabel}
                  onChange={(e) => setPromoLabel(e.target.value)}
                  placeholder="Weekend Promo"
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-3 text-xs font-medium text-[#14181F] outline-none focus:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#F4F6F8] dark:focus:border-[#10B981]"
                />
              </div>

              <div className="lg:col-span-3 space-y-1.5">
                <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                  End Date (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={promoEndsAt}
                  onChange={(e) => setPromoEndsAt(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-3 text-xs font-medium text-[#14181F] outline-none focus:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#F4F6F8] dark:focus:border-[#10B981]"
                />
              </div>

              <div className="lg:col-span-6 space-y-1.5">
                <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                  Who gets promo prices?
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPromoAudience("ALL")}
                    className={cn(
                      "flex items-center justify-center gap-2 h-10 rounded-xl border text-xs font-bold transition cursor-pointer",
                      promoAudience === "ALL"
                        ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                        : "border-[#E6E1D8] bg-[#FAF9F6] text-[#5A6270] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#98A2B3]"
                    )}
                  >
                    {promoAudience === "ALL" && <Check className="h-3.5 w-3.5" />}
                    All Partners ({subAgents.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPromoAudience("SELECTED")}
                    className={cn(
                      "flex items-center justify-center gap-2 h-10 rounded-xl border text-xs font-bold transition cursor-pointer",
                      promoAudience === "SELECTED"
                        ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                        : "border-[#E6E1D8] bg-[#FAF9F6] text-[#5A6270] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#98A2B3]"
                    )}
                  >
                    {promoAudience === "SELECTED" && <Check className="h-3.5 w-3.5" />}
                    Selected Only ({promoRecipients.length})
                  </button>
                </div>
              </div>
            </div>

            {promoAudience === "SELECTED" && (
              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 space-y-3 dark:border-[#2A3441] dark:bg-[#0D1117]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    Pick partners who get promo prices
                  </p>
                  <div className="relative w-full sm:w-64">
                    <Search className="h-3.5 w-3.5 text-[#5A6270] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoSearch}
                      onChange={(e) => setPromoSearch(e.target.value)}
                      placeholder="Filter partners..."
                      className="w-full h-8 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] pl-8 pr-2.5 text-xs dark:border-[#2A3441] dark:bg-[#151B23]"
                    />
                  </div>
                </div>
                {subAgents.length === 0 ? (
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">You don&apos;t have any partners yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                    {subAgents
                      .filter(
                        (s) =>
                          !promoSearch.trim() ||
                          s.name.toLowerCase().includes(promoSearch.toLowerCase()) ||
                          s.email.toLowerCase().includes(promoSearch.toLowerCase())
                      )
                      .map((s) => {
                        const checked = promoRecipients.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() =>
                              setPromoRecipients((prev) =>
                                prev.includes(s.id)
                                  ? prev.filter((id) => id !== s.id)
                                  : [...prev, s.id]
                              )
                            }
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                              checked
                                ? "border-[#0B6E4F] bg-[#0B6E4F] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#0D1117]"
                                : "border-[#E6E1D8] bg-[#FFFFFF] text-[#14181F] hover:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8]"
                            )}
                          >
                            {checked && <Check className="h-3 w-3" />}
                            <span>{s.name}</span>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                {dirtyCount > 0
                  ? `${dirtyCount} plan${dirtyCount === 1 ? "" : "s"} edited — click Save to apply.`
                  : "Prices cannot go below your own cost."}
              </p>
              <button
                type="button"
                disabled={savingAll}
                onClick={handleSaveAllPricing}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] px-5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-4 w-4" />
                <span>{savingAll ? "Saving..." : dirtyCount > 0 ? `Save Changes (${dirtyCount})` : "Save Prices & Promo"}</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "MTN", "TELECEL", "AIRTELTIGO"].map((net) => {
                const active = networkFilter === net;
                const meta = NETWORK_BADGE[net];
                return (
                  <button
                    key={net}
                    type="button"
                    onClick={() => setNetworkFilter(net)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition cursor-pointer",
                      active
                        ? "border-[#14181F] bg-[#14181F] text-white dark:border-[#F4F6F8] dark:bg-[#F4F6F8] dark:text-[#0D1117]"
                        : "border-[#E6E1D8] bg-[#FFFFFF] text-[#5A6270] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3]"
                    )}
                  >
                    {meta && <span className={cn("h-2 w-2 rounded-full", meta.dot)} />}
                    <span>{net === "ALL" ? "All Networks" : net}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-[#5A6270] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={pkgSearch}
                  onChange={(e) => setPkgSearch(e.target.value)}
                  placeholder="Search plan (e.g. 5GB)..."
                  className="h-9 w-48 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] pl-8 pr-3 text-xs dark:border-[#2A3441] dark:bg-[#151B23]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="h-9 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-3 text-xs font-semibold dark:border-[#2A3441] dark:bg-[#151B23]"
              >
                <option value="ALL">All Plans</option>
                <option value="PROMO">Has Promo</option>
                <option value="CUSTOM">Custom Price</option>
                <option value="FROZEN">Paused</option>
                <option value="HIDDEN">Hidden</option>
              </select>
            </div>
          </div>

          {/* Spacious Grouped Pricing Cards */}
          {loading ? (
            <div className="flex justify-center py-16">
              <Spinner className="h-7 w-7 text-[#0B6E4F] dark:text-[#10B981]" />
            </div>
          ) : groupedPackages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#E6E1D8] bg-[#FFFFFF] p-12 text-center text-xs text-[#5A6270] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3]">
              No data plans match your filters.
            </div>
          ) : (
            <div className="space-y-6">
              {groupedPackages.map(([net, items]) => {
                const badge = NETWORK_BADGE[net] ?? {
                  dot: "bg-gray-400",
                  text: "text-[#14181F] dark:text-[#F4F6F8]",
                  bg: "bg-[#F2EFE9] border-[#E6E1D8] dark:bg-[#1D2530] dark:border-[#2A3441]",
                };
                return (
                  <div key={net} className="space-y-3">
                    <div className="flex items-center gap-2.5 px-1">
                      <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black tracking-wide", badge.bg, badge.text)}>
                        <span className={cn("h-2 w-2 rounded-full", badge.dot)} />
                        {net}
                      </span>
                      <span className="text-xs font-medium text-[#5A6270] dark:text-[#98A2B3]">
                        {items.length} plan{items.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {items.map((pkg) => {
                        const d = drafts[pkg.packageId] ?? {
                          priceGHS: pkg.subAgentWholesalePrice.toFixed(2),
                          promoPriceGHS: "",
                          dirty: false,
                        };
                        const regNum = parseFloat(d.priceGHS);
                        const regMargin = Number.isFinite(regNum)
                          ? Math.round((regNum - pkg.agentCost) * 100) / 100
                          : 0;
                        const promoNum = d.promoPriceGHS.trim() ? parseFloat(d.promoPriceGHS) : null;
                        const promoMargin =
                          promoNum !== null && Number.isFinite(promoNum)
                            ? Math.round((promoNum - pkg.agentCost) * 100) / 100
                            : null;
                        const busy = pkgBusyId === pkg.packageId;

                        return (
                          <div
                            key={pkg.packageId}
                            className={cn(
                              "rounded-2xl border bg-[#FFFFFF] p-4 space-y-3.5 transition-all dark:bg-[#151B23]",
                              pkg.isHidden
                                ? "border-rose-200 bg-rose-50/20 opacity-80 dark:border-rose-900/50"
                                : pkg.isFrozen
                                ? "border-amber-200 bg-amber-50/20 dark:border-amber-900/50"
                                : d.dirty
                                ? "border-[#0B6E4F] ring-1 ring-[#0B6E4F]/30 dark:border-[#10B981] dark:ring-[#10B981]/30"
                                : "border-[#E6E1D8] dark:border-[#2A3441]"
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8] truncate">
                                  {pkg.name}
                                </h4>
                                <p className="text-[11px] font-mono text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
                                  Your Cost: <strong className="text-[#14181F] dark:text-[#F4F6F8]">{formatGHS(pkg.agentCost)}</strong>
                                </p>
                              </div>
                              <div className="flex flex-wrap justify-end gap-1 shrink-0">
                                {pkg.isFrozen && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
                                    Paused
                                  </span>
                                )}
                                {pkg.isHidden && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-300">
                                    Hidden
                                  </span>
                                )}
                                {!pkg.isFrozen && !pkg.isHidden && d.dirty && (
                                  <span className="rounded-full bg-[#0B6E4F]/15 px-2 py-0.5 text-[10px] font-bold text-[#0B6E4F] dark:bg-[#10B981]/20 dark:text-[#10B981]">
                                    Unsaved
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                                  <span>Normal (GHS)</span>
                                  <span className={regMargin > 0 ? "text-[#0B6E4F] dark:text-[#10B981]" : "text-[#5A6270]"}>
                                    +{regMargin.toFixed(2)}
                                  </span>
                                </div>
                                <input
                                  type="number"
                                  step="0.01"
                                  min={pkg.agentCost}
                                  value={d.priceGHS}
                                  onChange={(e) =>
                                    updateDraft(pkg.packageId, "priceGHS", e.target.value)
                                  }
                                  className="w-full h-9 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-2.5 font-mono text-xs font-bold text-[#14181F] outline-none focus:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#F4F6F8] dark:focus:border-[#10B981]"
                                />
                              </div>

                              <div className="space-y-1">
                                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-[#10B981]">
                                  <span>Promo (GHS)</span>
                                  {promoMargin !== null && (
                                    <span className={promoMargin > 0 ? "text-[#0B6E4F] dark:text-[#10B981]" : "text-[#D97706]"}>
                                      +{promoMargin.toFixed(2)}
                                    </span>
                                  )}
                                </div>
                                <input
                                  type="number"
                                  step="0.01"
                                  min={pkg.agentCost}
                                  disabled={!promoEnabled}
                                  placeholder={promoEnabled ? "Optional" : "Promo Off"}
                                  value={d.promoPriceGHS}
                                  onChange={(e) =>
                                    updateDraft(pkg.packageId, "promoPriceGHS", e.target.value)
                                  }
                                  className="w-full h-9 rounded-xl border border-[#0B6E4F]/30 bg-[#0B6E4F]/5 px-2.5 font-mono text-xs font-bold text-[#0B6E4F] placeholder:text-[#5A6270] outline-none focus:border-[#0B6E4F] disabled:opacity-50 dark:border-[#10B981]/30 dark:bg-[#10B981]/10 dark:text-[#10B981]"
                                />
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-[#E6E1D8] pt-2.5 dark:border-[#2A3441]">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleToggleVisibility(pkg, { isFrozen: !pkg.isFrozen })
                                  }
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                                    pkg.isFrozen
                                      ? "border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                                      : "border-[#E6E1D8] text-[#5A6270] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:text-[#98A2B3]"
                                  )}
                                >
                                  <Snowflake className="h-3 w-3" />
                                  {pkg.isFrozen ? "Unpause" : "Pause"}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    handleToggleVisibility(pkg, { isHidden: !pkg.isHidden })
                                  }
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer",
                                    pkg.isHidden
                                      ? "border-rose-300 bg-rose-100 text-rose-800 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                                      : "border-[#E6E1D8] text-[#5A6270] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:text-[#98A2B3]"
                                  )}
                                >
                                  {pkg.isHidden ? (
                                    <>
                                      <Eye className="h-3 w-3" /> Show
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="h-3 w-3" /> Hide
                                    </>
                                  )}
                                </button>
                              </div>

                              {pkg.isCustomized && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleResetPrice(pkg)}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline dark:text-rose-400 cursor-pointer"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Reset
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: ANNOUNCEMENT DECK, NOTIFICATION BLAST & POP-UP NOTIFICATION */}
      {section === "announcements" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={handleSaveAnnouncement}
              className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-6 space-y-4 dark:border-[#2A3441] dark:bg-[#151B23]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
                    <Megaphone className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                    Banner Message
                  </h3>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
                    Shows at the top of your partners&apos; home screen.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={ann.enabled}
                  onClick={() => setAnn((p) => ({ ...p, enabled: !p.enabled }))}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs font-bold cursor-pointer shrink-0",
                    ann.enabled
                      ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                      : "border-[#E6E1D8] bg-[#F2EFE9] text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                  )}
                >
                  {ann.enabled ? "Live" : "Off"}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={ann.title}
                  onChange={(e) => setAnn((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Title (e.g. Weekend Promo!)"
                  className="sm:col-span-2 h-10 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-3 text-xs dark:border-[#2A3441] dark:bg-[#0D1117]"
                />
                <select
                  value={ann.tone}
                  onChange={(e) =>
                    setAnn((p) => ({ ...p, tone: e.target.value as AnnouncementState["tone"] }))
                  }
                  className="h-10 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-3 text-xs font-semibold dark:border-[#2A3441] dark:bg-[#0D1117]"
                >
                  <option value="info">Normal</option>
                  <option value="success">Good News</option>
                  <option value="warning">Heads Up</option>
                  <option value="danger">Urgent</option>
                </select>
              </div>

              <textarea
                rows={4}
                value={ann.message}
                onChange={(e) => setAnn((p) => ({ ...p, message: e.target.value }))}
                placeholder="Write your banner message..."
                className="w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] p-3 text-xs dark:border-[#2A3441] dark:bg-[#0D1117]"
              />

              {(ann.title || ann.message) && (
                <div className={cn("rounded-2xl border px-4 py-3 text-xs space-y-0.5", toneClasses[ann.tone])}>
                  <p className="font-bold flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 shrink-0" />
                    <span>{ann.title || "Preview"}</span>
                  </p>
                  {ann.message && <p className="opacity-90">{ann.message}</p>}
                </div>
              )}

              <button
                type="submit"
                disabled={savingAnn}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] px-5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {savingAnn ? "Saving..." : "Save Banner"}
              </button>
            </form>

            <form
              onSubmit={handleSendNotification}
              className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-6 space-y-4 dark:border-[#2A3441] dark:bg-[#151B23]"
            >
              <div>
                <h3 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#D97706]" />
                  Send Bell Alert
                </h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
                  Sends right away to your partners&apos; notification bell.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setNotifTarget("ALL")}
                  className={cn(
                    "h-10 rounded-xl border text-xs font-bold cursor-pointer",
                    notifTarget === "ALL"
                      ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                      : "border-[#E6E1D8] text-[#5A6270] dark:border-[#2A3441] dark:text-[#98A2B3]"
                  )}
                >
                  Everyone ({subAgents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setNotifTarget("SELECTED")}
                  className={cn(
                    "h-10 rounded-xl border text-xs font-bold cursor-pointer",
                    notifTarget === "SELECTED"
                      ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                      : "border-[#E6E1D8] text-[#5A6270] dark:border-[#2A3441] dark:text-[#98A2B3]"
                  )}
                >
                  Selected ({notifRecipients.length})
                </button>
              </div>

              {notifTarget === "SELECTED" && (
                <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] p-3 space-y-2 max-h-40 overflow-y-auto">
                  <input
                    type="text"
                    value={notifSearch}
                    onChange={(e) => setNotifSearch(e.target.value)}
                    placeholder="Search partners..."
                    className="w-full h-8 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-2.5 text-xs dark:border-[#2A3441] dark:bg-[#0D1117]"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {subAgents
                      .filter(
                        (s) =>
                          !notifSearch.trim() ||
                          s.name.toLowerCase().includes(notifSearch.toLowerCase()) ||
                          s.email.toLowerCase().includes(notifSearch.toLowerCase())
                      )
                      .map((s) => {
                        const checked = notifRecipients.includes(s.id);
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() =>
                              setNotifRecipients((prev) =>
                                prev.includes(s.id)
                                  ? prev.filter((id) => id !== s.id)
                                  : [...prev, s.id]
                              )
                            }
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold cursor-pointer",
                              checked
                                ? "border-[#0B6E4F] bg-[#0B6E4F] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#0D1117]"
                                : "border-[#E6E1D8] bg-[#FFFFFF] text-[#14181F] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8]"
                            )}
                          >
                            {checked && <Check className="h-3 w-3" />}
                            {s.name}
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="Alert title"
                  className="sm:col-span-2 h-10 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-3 text-xs dark:border-[#2A3441] dark:bg-[#0D1117]"
                />
                <select
                  value={notifType}
                  onChange={(e) => setNotifType(e.target.value as typeof notifType)}
                  className="h-10 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-3 text-xs font-semibold dark:border-[#2A3441] dark:bg-[#0D1117]"
                >
                  <option value="INFO">Normal</option>
                  <option value="SUCCESS">Good News</option>
                  <option value="WARNING">Heads Up</option>
                  <option value="DANGER">Urgent</option>
                </select>
              </div>
              <textarea
                rows={4}
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="Write your alert message..."
                className="w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] p-3 text-xs dark:border-[#2A3441] dark:bg-[#0D1117]"
              />
              <button
                type="submit"
                disabled={sendingNotif || subAgents.length === 0}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D97706] hover:bg-amber-700 px-5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {sendingNotif ? "Sending..." : "Send Alert"}
              </button>
            </form>
          </div>

          {/* Pop-Up Notification (with Image) */}
          <form
            onSubmit={handleSavePopup}
            className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-6 space-y-5 dark:border-[#2A3441] dark:bg-[#151B23]"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E1D8] dark:border-[#2A3441] pb-4">
              <div>
                <h3 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
                  <Bell className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
                  Pop-Up Card
                </h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
                  Opens as a pop-up card (with an optional picture) when your partners open their dashboard.
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowPopupPreview(true)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] px-3 text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] cursor-pointer"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={popup.enabled}
                  onClick={() => setPopup((p) => ({ ...p, enabled: !p.enabled }))}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold cursor-pointer transition",
                    popup.enabled
                      ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                      : "border-[#E6E1D8] bg-[#F2EFE9] text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                  )}
                >
                  <span
                    className={cn(
                      "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
                      popup.enabled ? "bg-[#0B6E4F] dark:bg-[#10B981]" : "bg-[#5A6270]/40 dark:bg-[#2A3441]"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform",
                        popup.enabled ? "translate-x-4.5" : "translate-x-1"
                      )}
                    />
                  </span>
                  <span>{popup.enabled ? "On" : "Off"}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                    Pop-Up Title
                  </label>
                  <input
                    type="text"
                    value={popup.title}
                    onChange={(e) => setPopup((p) => ({ ...p, title: e.target.value }))}
                    maxLength={120}
                    placeholder="e.g. New Promo Prices Are Live!"
                    className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-sm outline-none focus:border-[#0B6E4F]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                    Message
                  </label>
                  <textarea
                    rows={4}
                    value={popup.message}
                    onChange={(e) => setPopup((p) => ({ ...p, message: e.target.value }))}
                    maxLength={800}
                    placeholder="Write a pop-up message for your partners..."
                    className="w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3 text-xs outline-none focus:border-[#0B6E4F]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      Button Text
                    </label>
                    <input
                      type="text"
                      value={popup.buttonLabel}
                      onChange={(e) => setPopup((p) => ({ ...p, buttonLabel: e.target.value }))}
                      maxLength={40}
                      placeholder="Got it"
                      className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-xs outline-none focus:border-[#0B6E4F]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      Button Link (Optional)
                    </label>
                    <input
                      type="text"
                      value={popup.buttonUrl}
                      onChange={(e) => setPopup((p) => ({ ...p, buttonUrl: e.target.value }))}
                      placeholder="https://..."
                      className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-xs outline-none focus:border-[#0B6E4F]"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-3">
                <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] block">
                  Picture (Optional)
                </label>
                <input
                  ref={popupFileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handlePopupImageUpload(file);
                  }}
                />

                {popup.imageUrl ? (
                  <div className="relative overflow-hidden rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={popup.imageUrl}
                      alt="Pop-up preview"
                      className="h-44 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPopup((p) => ({ ...p, imageUrl: null }))}
                      className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={uploadingPopupImg}
                    onClick={() => popupFileRef.current?.click()}
                    className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] text-xs text-[#5A6270] hover:border-[#0B6E4F] hover:text-[#0B6E4F] transition cursor-pointer"
                  >
                    {uploadingPopupImg ? (
                      <Spinner className="h-6 w-6 text-[#0B6E4F]" />
                    ) : (
                      <ImagePlus className="h-7 w-7 opacity-60" />
                    )}
                    <span className="font-semibold">
                      {uploadingPopupImg ? "Uploading..." : "Click to upload picture"}
                    </span>
                    <span className="text-[11px] opacity-75">PNG, JPG, WEBP, GIF · Max 5MB</span>
                  </button>
                )}

                <input
                  type="text"
                  value={popup.imageUrl || ""}
                  onChange={(e) => setPopup((p) => ({ ...p, imageUrl: e.target.value || null }))}
                  placeholder="Or paste an image link (https://...)"
                  className="w-full h-9 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-[11px] font-mono outline-none focus:border-[#0B6E4F]"
                />
              </div>
            </div>

            <div className="pt-1">
              <button
                type="submit"
                disabled={savingPopup}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] px-5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                <Save className="h-3.5 w-3.5" />
                {savingPopup ? "Saving..." : "Save Pop-Up"}
              </button>
            </div>
          </form>

          {showPopupPreview && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1117]/70 backdrop-blur-xs p-4"
              onClick={() => setShowPopupPreview(false)}
            >
              <div
                className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] dark:border-[#2A3441] dark:bg-[#151B23]"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setShowPopupPreview(false)}
                  className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
                {popup.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={popup.imageUrl} alt="Preview" className="max-h-64 w-full object-cover" />
                )}
                <div className="p-6 text-center space-y-3">
                  <div className="flex justify-center">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0B6E4F]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                      <Info className="h-2.5 w-2.5" />
                      From You (Main Agent)
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-[#14181F] dark:text-[#F4F6F8]">
                    {popup.title || "Your Pop-Up Title"}
                  </h3>
                  <p className="text-sm text-[#5A6270] dark:text-[#98A2B3] whitespace-pre-line">
                    {popup.message || "Your pop-up message will show here for your partners."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPopupPreview(false)}
                    className="w-full h-10 rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] dark:text-[#0D1117] text-xs font-bold text-white cursor-pointer"
                  >
                    {popup.buttonLabel || "Got it"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: SUB-AGENT ACCOUNT CONTROLS */}
      {section === "subagents" && (
        <div className="rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] dark:border-[#2A3441] dark:bg-[#151B23] overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E1D8] px-6 py-4 dark:border-[#2A3441]">
            <div>
              <h3 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                Partner Controls
              </h3>
              <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                Pause or turn on your direct (Tier 1) partners anytime.
              </p>
            </div>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-[#5A6270] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={subSearch}
                onChange={(e) => setSubSearch(e.target.value)}
                placeholder="Search partners..."
                className="h-9 w-full sm:w-64 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] pl-8 pr-3 text-xs dark:border-[#2A3441] dark:bg-[#0D1117]"
              />
            </div>
          </div>
          {filteredSubAgents.length === 0 ? (
            <div className="py-14 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">No partners found.</div>
          ) : (
            <div className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
              {filteredSubAgents.map((s) => (
                <div
                  key={s.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/40"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">{s.name}</p>
                      <span className="rounded-full bg-[#F2EFE9] px-2 py-0.5 text-[10px] font-bold text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                        Tier {s.tierLevel || 1}
                      </span>
                      {s.status === "SUSPENDED" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800 dark:bg-rose-500/20 dark:text-rose-300">
                          <AlertTriangle className="h-3 w-3" /> Paused
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-0.5 truncate">
                      {s.email} · {s.orderCount} orders · Balance: {formatGHS(s.balance ?? 0)}
                    </p>
                  </div>

                  {s.tierLevel === 1 || !s.tierLevel ? (
                    <button
                      type="button"
                      disabled={subBusyId === s.id}
                      onClick={() => handleToggleSubAgentStatus(s)}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold shrink-0 w-fit cursor-pointer",
                        s.status === "SUSPENDED"
                          ? "bg-[#0B6E4F]/10 text-[#0B6E4F] hover:bg-[#0B6E4F]/20 dark:bg-[#10B981]/15 dark:text-[#10B981]"
                          : "bg-rose-600/10 text-rose-700 hover:bg-rose-600/20 dark:text-rose-300"
                      )}
                    >
                      {s.status === "SUSPENDED" ? (
                        <>
                          <PlayCircle className="h-3.5 w-3.5" /> Turn On
                        </>
                      ) : (
                        <>
                          <PauseCircle className="h-3.5 w-3.5" /> Pause Account
                        </>
                      )}
                    </button>
                  ) : (
                    <span className="text-xs text-[#5A6270] dark:text-[#98A2B3]">Invited by partner</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
