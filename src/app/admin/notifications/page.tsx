"use client";

import * as React from "react";
import { PageHeader, Spinner } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/toast";
import {
  Bell,
  Megaphone,
  Send,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Clock,
  X,
  Image as ImageIcon,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { formatDateTime } from "@/lib/types";

interface BroadcastAd {
  id: string;
  title: string;
  content: string;
  imageUrl: string | null;
  durationHours: number;
  expiresAt: string;
  displayFrequency: "ONCE" | "EVERY_VISIT";
  maxDisplayCount: number;
  showAgentDashboard: boolean;
  showAgentStore: boolean;
  showSubAgentDashboard: boolean;
  showSubAgentStore: boolean;
  buttonLabel: string | null;
  buttonUrl: string | null;
  active: boolean;
  viewsCount: number;
  resetVersion: number;
  createdAt: string;
  updatedAt: string;
}

interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  type: string;
  targetRole?: string | null;
  link?: string | null;
  read: boolean;
  createdAt: string;
}

interface FormState {
  id?: string;
  title: string;
  content: string;
  imageUrl: string | null;
  durationHours: string;
  displayFrequency: "ONCE" | "EVERY_VISIT";
  maxDisplayCount: string;
  showAgentDashboard: boolean;
  showAgentStore: boolean;
  showSubAgentDashboard: boolean;
  showSubAgentStore: boolean;
  buttonLabel: string;
  buttonUrl: string;
  resetViews: boolean;
  active: boolean;
}

const EMPTY_FORM: FormState = {
  title: "",
  content: "",
  imageUrl: null,
  durationHours: "72",
  displayFrequency: "ONCE",
  maxDisplayCount: "3",
  showAgentDashboard: true,
  showAgentStore: false,
  showSubAgentDashboard: true,
  showSubAgentStore: false,
  buttonLabel: "",
  buttonUrl: "",
  resetViews: false,
  active: true,
};

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      className="flex items-center gap-3 text-left cursor-pointer group"
    >
      <span
        role="switch"
        aria-checked={checked}
        className={`relative h-5 w-10 shrink-0 rounded-full transition-colors ${
          checked ? "bg-[#0B6E4F] dark:bg-[#10B981]" : "bg-[#E6E1D8] dark:bg-[#2A3441]"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${
            checked ? "left-[22px]" : "left-0.5"
          }`}
        />
      </span>
      <span className="text-sm text-[#5A6270] dark:text-[#98A2B3] group-hover:text-[#14181F] dark:group-hover:text-white">
        {label}
      </span>
    </button>
  );
}

export default function AdminNotificationsPage() {
  const { toast } = useToast();
  const [tab, setTab] = React.useState<"ads" | "push">("ads");

  // Popup Broadcast Ads state
  const [ads, setAds] = React.useState<BroadcastAd[]>([]);
  const [loadingAds, setLoadingAds] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);

  // Legacy In-App Push Notifications state
  const [notifications, setNotifications] = React.useState<NotificationRecord[]>([]);
  const [loadingPush, setLoadingPush] = React.useState(true);
  const [sendingPush, setSendingPush] = React.useState(false);
  const [pushTitle, setPushTitle] = React.useState("");
  const [pushMessage, setPushMessage] = React.useState("");
  const [pushLink, setPushLink] = React.useState("");

  const loadAds = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/broadcasts");
      if (res.ok) {
        const d = await res.json();
        setAds(d.broadcasts || []);
      }
    } catch {
      toast("Failed to load broadcasts", "error");
    } finally {
      setLoadingAds(false);
    }
  }, [toast]);

  const loadPush = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications?limit=40");
      if (res.ok) {
        const d = await res.json();
        setNotifications(d.notifications || []);
      }
    } catch {
      // silent
    } finally {
      setLoadingPush(false);
    }
  }, []);

  React.useEffect(() => {
    loadAds();
    loadPush();
  }, [loadAds, loadPush]);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (ad: BroadcastAd) => {
    setForm({
      id: ad.id,
      title: ad.title,
      content: ad.content,
      imageUrl: ad.imageUrl,
      durationHours: String(ad.durationHours),
      displayFrequency: ad.displayFrequency,
      maxDisplayCount: String(ad.maxDisplayCount),
      showAgentDashboard: ad.showAgentDashboard,
      showAgentStore: ad.showAgentStore,
      showSubAgentDashboard: ad.showSubAgentDashboard,
      showSubAgentStore: ad.showSubAgentStore,
      buttonLabel: ad.buttonLabel || "",
      buttonUrl: ad.buttonUrl || "",
      resetViews: false,
      active: ad.active,
    });
    setModalOpen(true);
  };

  const handleImagePick = (file: File | null) => {
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      return toast("Please choose an image smaller than 1.5 MB", "error");
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((f) => ({ ...f, imageUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      return toast("Title and content are required", "error");
    }
    setSaving(true);
    try {
      const payload = {
        id: form.id,
        title: form.title.trim(),
        content: form.content.trim(),
        imageUrl: form.imageUrl,
        durationHours: Number(form.durationHours) || 72,
        displayFrequency: form.displayFrequency,
        maxDisplayCount: Number(form.maxDisplayCount) || 3,
        showAgentDashboard: form.showAgentDashboard,
        showAgentStore: form.showAgentStore,
        showSubAgentDashboard: form.showSubAgentDashboard,
        showSubAgentStore: form.showSubAgentStore,
        buttonLabel: form.buttonLabel.trim() || null,
        buttonUrl: form.buttonUrl.trim() || null,
        resetViews: form.resetViews,
        active: form.active,
      };
      const res = await fetch("/api/admin/broadcasts", {
        method: form.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) return toast(json.error || "Failed to save broadcast", "error");
      toast(
        form.id
          ? form.resetViews
            ? "Broadcast updated & views reset for all users"
            : "Broadcast updated"
          : "Broadcast created",
        "success"
      );
      setModalOpen(false);
      loadAds();
    } catch {
      toast("Network error saving broadcast", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ad: BroadcastAd) => {
    try {
      const res = await fetch("/api/admin/broadcasts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: ad.id, active: !ad.active }),
      });
      if (!res.ok) return toast("Failed to update status", "error");
      loadAds();
    } catch {
      toast("Network error", "error");
    }
  };

  const handleDeleteAd = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/broadcasts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) return toast("Failed to delete broadcast", "error");
      toast("Broadcast deleted", "info");
      loadAds();
    } catch {
      toast("Network error", "error");
    }
  };

  const handleSendPush = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pushTitle.trim() || !pushMessage.trim()) {
      return toast("Title and message are required", "error");
    }
    setSendingPush(true);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pushTitle.trim(),
          message: pushMessage.trim(),
          type: "INFO",
          link: pushLink.trim() || null,
        }),
      });
      if (!res.ok) return toast("Failed to send notification", "error");
      toast("In-app notification sent!", "success");
      setPushTitle("");
      setPushMessage("");
      setPushLink("");
      loadPush();
    } finally {
      setSendingPush(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Messages"
        description="Send pop-up notices and bell alerts to users and shops"
        actions={
          tab === "ads" ? (
            <Button onClick={openCreate} className="gap-1.5 bg-[#0B6E4F] text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399]">
              <Plus className="h-4 w-4" /> New Notice
            </Button>
          ) : null
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E6E1D8] pb-3 dark:border-[#2A3441]">
        <button
          type="button"
          onClick={() => setTab("ads")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === "ads"
              ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
              : "bg-[#F2EFE9] text-[#5A6270] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3]"
          }`}
        >
          <Megaphone className="h-3.5 w-3.5" />
          Pop-up Notices ({ads.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("push")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === "push"
              ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
              : "bg-[#F2EFE9] text-[#5A6270] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3]"
          }`}
        >
          <Bell className="h-3.5 w-3.5" />
          Bell Alerts ({notifications.length})
        </button>
      </div>

      {/* TAB 1: POPUP BROADCASTS LIST */}
      {tab === "ads" && (
        <div className="rounded-2xl border border-[#E6E1D8] bg-white overflow-hidden dark:border-[#2A3441] dark:bg-[#151B23]">
          {loadingAds ? (
            <div className="flex justify-center py-14">
              <Spinner className="h-6 w-6 text-[#0B6E4F] dark:text-[#10B981]" />
            </div>
          ) : ads.length === 0 ? (
            <div className="py-14 px-6 text-center space-y-2">
              <Megaphone className="mx-auto h-8 w-8 text-[#E6E1D8] dark:text-[#2A3441]" />
              <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                No notices yet
              </p>
              <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                Create a pop-up notice to show on user pages or shops.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E6E1D8] bg-[#F2EFE9] text-[11px] uppercase tracking-wider text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Title</th>
                    <th className="px-4 py-3 font-semibold">Message</th>
                    <th className="px-4 py-3 font-semibold">Where Shown</th>
                    <th className="px-4 py-3 font-semibold">Timing</th>
                    <th className="px-4 py-3 font-semibold">Views</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
                  {ads.map((ad) => {
                    const expired = Date.parse(ad.expiresAt) <= Date.now();
                    return (
                      <tr key={ad.id} className="hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530]/40">
                        <td className="px-4 py-3 align-top">
                          <div className="flex items-start gap-2.5">
                            {ad.imageUrl && (
                              <img
                                src={ad.imageUrl}
                                alt=""
                                className="h-10 w-10 shrink-0 rounded-xl object-cover border border-[#E6E1D8] dark:border-[#2A3441]"
                              />
                            )}
                            <div>
                              <p className="font-bold text-[#14181F] dark:text-[#F4F6F8]">{ad.title}</p>
                              <span
                                className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                  !ad.active
                                    ? "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                                    : expired
                                    ? "bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300"
                                    : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                                }`}
                              >
                                {!ad.active ? "Paused" : expired ? "Expired" : "Active"}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top max-w-[240px]">
                          <p className="line-clamp-3 text-[#5A6270] dark:text-[#98A2B3]">{ad.content}</p>
                          {ad.buttonLabel && ad.buttonUrl && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#0B6E4F]/10 px-2 py-0.5 text-[10px] font-semibold text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                              <ExternalLink className="h-2.5 w-2.5" />
                              {ad.buttonLabel}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {ad.showAgentDashboard && (
                              <span className="rounded-full bg-[#F2EFE9] px-2 py-0.5 text-[10px] font-semibold text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]">
                                Agent Dash
                              </span>
                            )}
                            {ad.showAgentStore && (
                              <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                                Agent Shop
                              </span>
                            )}
                            {ad.showSubAgentDashboard && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                Invited Dash
                              </span>
                            )}
                            {ad.showSubAgentStore && (
                              <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]">
                                Invited Shop
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 align-top whitespace-nowrap text-[#5A6270] dark:text-[#98A2B3]">
                          <p className="inline-flex items-center gap-1 font-medium">
                            <Clock className="h-3 w-3 opacity-70" />
                            {ad.durationHours}h · {ad.displayFrequency === "EVERY_VISIT" ? "Every visit" : "Once"}
                          </p>
                          <p className="text-[10px] opacity-75 mt-0.5">
                            Max {ad.maxDisplayCount}× / user
                          </p>
                        </td>
                        <td className="px-4 py-3 align-top whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0B6E4F] px-2.5 py-0.5 text-[11px] font-bold text-white dark:bg-[#10B981] dark:text-[#0D1117]">
                            <Eye className="h-3 w-3" />
                            {ad.viewsCount} views
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEdit(ad)}
                              className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#14181F] px-2.5 text-[11px] font-semibold text-white hover:bg-[#2A3441] dark:bg-[#1D2530] dark:hover:bg-[#2A3441] cursor-pointer"
                              title="Edit notice"
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(ad)}
                              className={`inline-flex h-8 items-center rounded-lg px-2.5 text-[11px] font-semibold cursor-pointer ${
                                ad.active
                                  ? "bg-amber-100 text-amber-800 hover:bg-amber-200 dark:bg-amber-500/20 dark:text-amber-300"
                                  : "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300"
                              }`}
                            >
                              {ad.active ? "Pause" : "Resume"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAd(ad.id)}
                              className="inline-flex h-8 items-center rounded-lg bg-rose-500 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-600 cursor-pointer"
                              title="Delete broadcast"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: IN-APP BELL NOTIFICATIONS */}
      {tab === "push" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSendPush}
            className="lg:col-span-5 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 space-y-4 h-fit"
          >
            <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
              Send Bell Alert
            </h3>
            <div className="space-y-1">
              <Label>Title</Label>
              <Input value={pushTitle} onChange={(e) => setPushTitle(e.target.value)} placeholder="e.g. Network update" />
            </div>
            <div className="space-y-1">
              <Label>Message</Label>
              <Textarea rows={4} value={pushMessage} onChange={(e) => setPushMessage(e.target.value)} placeholder="Message shown in notification bell..." />
            </div>
            <div className="space-y-1">
              <Label>Link (optional)</Label>
              <Input value={pushLink} onChange={(e) => setPushLink(e.target.value)} placeholder="/dashboard/orders" />
            </div>
            <Button type="submit" disabled={sendingPush} className="w-full gap-2">
              <Send className="h-4 w-4" />
              {sendingPush ? "Sending..." : "Send Alert"}
            </Button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
            {loadingPush ? (
              <div className="flex justify-center py-12"><Spinner className="h-6 w-6" /></div>
            ) : notifications.length === 0 ? (
              <p className="py-12 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">No bell alerts yet.</p>
            ) : (
              notifications.map((n) => (
                <div key={n.id} className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">{n.title}</p>
                    <span className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* CREATE / EDIT BROADCAST MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveAd}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-[#E6E1D8] dark:bg-[#151B23] dark:border-[#2A3441] space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#E6E1D8] pb-3 dark:border-[#2A3441]">
              <h2 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                {form.id ? "Edit Notice" : "New Notice"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1 text-[#5A6270] hover:bg-[#F2EFE9] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Title & Content */}
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Title *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Enter broadcast title"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label>Content *</Label>
                <Textarea
                  rows={3}
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Enter announcement message..."
                  required
                />
              </div>
            </div>

            {/* 1. Picture (optional) + 2. Duration (hours) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="inline-flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5" /> Picture
                </Label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImagePick(e.target.files?.[0] || null)}
                  className="block w-full rounded-xl border border-[#E6E1D8] bg-white px-2 py-1.5 text-xs text-[#5A6270] file:mr-2 file:rounded-lg file:border-0 file:bg-[#F2EFE9] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#14181F] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#98A2B3]"
                />
                <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Upload a picture (optional, max 1.5 MB)</p>
                {form.imageUrl && (
                  <div className="relative inline-block mt-1">
                    <img src={form.imageUrl} alt="Preview" className="h-16 w-28 rounded-lg object-cover border" />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, imageUrl: null }))}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white text-[10px] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Duration (hours) *</Label>
                <Input
                  type="number"
                  min={1}
                  max={8760}
                  value={form.durationHours}
                  onChange={(e) => setForm((f) => ({ ...f, durationHours: e.target.value }))}
                  placeholder="72"
                />
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {[
                    { label: "1hr", h: "1" },
                    { label: "1d", h: "24" },
                    { label: "3d", h: "72" },
                    { label: "7d", h: "168" },
                    { label: "1mo", h: "720" },
                  ].map((p) => (
                    <button
                      key={p.h}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, durationHours: p.h }))}
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-semibold border cursor-pointer ${
                        form.durationHours === p.h
                          ? "bg-[#0B6E4F] text-white border-[#0B6E4F] dark:bg-[#10B981] dark:text-[#0D1117] dark:border-[#10B981]"
                          : "border-[#E6E1D8] text-[#5A6270] dark:border-[#2A3441] dark:text-[#98A2B3]"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 2b. Display Frequency + 3. Maximum Display Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Display Frequency</Label>
                <select
                  value={form.displayFrequency}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      displayFrequency: e.target.value === "EVERY_VISIT" ? "EVERY_VISIT" : "ONCE",
                    }))
                  }
                  className="h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3 text-sm text-[#14181F] dark:border-[#2A3441] dark:bg-[#0D1117] dark:text-[#F4F6F8]"
                >
                  <option value="ONCE">Once per customer</option>
                  <option value="EVERY_VISIT">Every visit</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Max Times Shown *</Label>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  value={form.maxDisplayCount}
                  onChange={(e) => setForm((f) => ({ ...f, maxDisplayCount: e.target.value }))}
                  placeholder="3"
                />
                <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                  Max times this notice can show to a user
                </p>
              </div>
            </div>

            {/* 6. Button & Hyperlink (optional) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[#E6E1D8] pt-4 dark:border-[#2A3441]">
              <div className="space-y-1">
                <Label>Button Text (optional)</Label>
                <Input
                  value={form.buttonLabel}
                  onChange={(e) => setForm((f) => ({ ...f, buttonLabel: e.target.value }))}
                  placeholder="e.g. Learn More"
                />
              </div>
              <div className="space-y-1">
                <Label>Button Link (optional)</Label>
                <Input
                  value={form.buttonUrl}
                  onChange={(e) => setForm((f) => ({ ...f, buttonUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
            </div>

            {/* 4. Where it appears */}
            <div className="space-y-3 border-t border-[#E6E1D8] pt-4 dark:border-[#2A3441]">
              <div>
                <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">Where it appears</p>
                <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                  Each switch is independent. Shop places stay off until you turn them on.
                </p>
              </div>
              <div className="space-y-2.5">
                <ToggleSwitch
                  checked={form.showAgentDashboard}
                  onChange={() =>
                    setForm((f) => ({ ...f, showAgentDashboard: !f.showAgentDashboard }))
                  }
                  label="Agent dashboard"
                />
                <ToggleSwitch
                  checked={form.showAgentStore}
                  onChange={() =>
                    setForm((f) => ({ ...f, showAgentStore: !f.showAgentStore }))
                  }
                  label="Agent store"
                />
                <ToggleSwitch
                  checked={form.showSubAgentDashboard}
                  onChange={() =>
                    setForm((f) => ({ ...f, showSubAgentDashboard: !f.showSubAgentDashboard }))
                  }
                  label="Sub-agent dashboard"
                />
                <ToggleSwitch
                  checked={form.showSubAgentStore}
                  onChange={() =>
                    setForm((f) => ({ ...f, showSubAgentStore: !f.showSubAgentStore }))
                  }
                  label="Sub-agent store"
                />
              </div>
            </div>

            {/* 5. Reset Ad views for all users */}
            {form.id && (
              <label className="flex items-center gap-2.5 pt-2 text-sm text-[#5A6270] dark:text-[#98A2B3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.resetViews}
                  onChange={(e) => setForm((f) => ({ ...f, resetViews: e.target.checked }))}
                  className="h-4 w-4 rounded border-[#E6E1D8] accent-[#0B6E4F]"
                />
                <RotateCcw className="h-3.5 w-3.5 opacity-70" />
                <span>Reset views for all users</span>
              </label>
            )}

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E6E1D8] dark:border-[#2A3441]">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-[#0B6E4F] text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#0D1117] dark:hover:bg-[#34D399]"
              >
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
