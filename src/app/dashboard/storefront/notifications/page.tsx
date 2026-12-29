"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  Megaphone,
  Save,
  Sparkles,
  ImagePlus,
  Trash2,
  Eye,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";

interface PopupState {
  enabled: boolean;
  title: string;
  message: string;
  imageUrl: string | null;
  buttonLabel: string;
  buttonUrl: string;
}

const PRESET_NOTICES = [
  "🔥 Fast MoMo checkout — non-expiry data delivered in seconds.",
  "⚡ 24/7 fast delivery across MTN, Telecel, and AirtelTigo.",
  "🎉 Weekend Promo active! Special discount prices available today.",
  "⚠️ Network notice: Telecel orders may take a little longer right now.",
  "📞 Need help? Message our WhatsApp support anytime!",
];

export default function StorefrontNotificationsPage() {
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const [notice, setNotice] = useState("");
  const [popup, setPopup] = useState<PopupState>({
    enabled: false,
    title: "",
    message: "",
    imageUrl: null,
    buttonLabel: "Got it",
    buttonUrl: "",
  });

  useEffect(() => {
    fetch("/api/storefront/notifications", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) {
          setNotice(json.notice || "");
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
      })
      .finally(() => setLoading(false));
  }, []);

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/storefront/popup-upload", {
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
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/storefront/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notice, popup }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Could not save notices.", "error");
        return;
      }
      toast("Shop notices saved!", "success");
    } catch {
      toast("Error saving shop notices.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner className="h-7 w-7 text-[#0B6E4F] dark:text-[#10B981]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-[#10B981]">
              <Bell className="h-3.5 w-3.5" />
              Shop Alerts
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#14181F] dark:text-[#F4F6F8] tracking-tight">
            Shop Notices &amp; Pop-Ups
          </h1>
          <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] max-w-2xl">
            Set your top scrolling banner and an optional pop-up message with an image for visitors to your shop.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] px-5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer shrink-0"
        >
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      {/* Marquee Notice Banner */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#14181F] dark:text-[#F4F6F8]">
              Top Banner Notice
            </h2>
          </div>
          {notice && (
            <button
              type="button"
              onClick={() => setNotice("")}
              className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              Clear Notice
            </button>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs text-[#5A6270] dark:text-[#98A2B3]">
            Notice Text ({notice.length}/300 characters)
          </label>
          <input
            value={notice}
            onChange={(e) => setNotice(e.target.value)}
            maxLength={300}
            placeholder="⚡ Fast MoMo checkout — data delivered in seconds to any network."
            className="w-full h-11 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3.5 text-sm text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
          />
        </div>

        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] px-4 py-2.5">
          <div className="flex items-center justify-center gap-2 text-xs font-medium">
            <span className="rounded-full bg-[#FEF3C7] dark:bg-[#F59E0B]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#D97706] dark:text-[#F59E0B]">
              NOTICE
            </span>
            <span className="truncate text-[#14181F] dark:text-[#F4F6F8]">
              {notice.trim() || "⚡ Fast MoMo checkout — data delivered in seconds to any network."}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
            <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
            <span>Quick Templates</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_NOTICES.map((tmpl, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setNotice(tmpl)}
                className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-2.5 py-1 text-left text-[11px] text-[#14181F] dark:text-[#F4F6F8] hover:border-[#0B6E4F] dark:hover:border-[#10B981] cursor-pointer"
              >
                {tmpl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pop-Up Notification (with Image) */}
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6E1D8] dark:border-[#2A3441] pb-4">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#14181F] dark:text-[#F4F6F8] flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981]" />
              Pop-Up Message
            </h2>
            <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-0.5">
              Shows as a pop-up box when someone opens your shop. Turn ON or OFF anytime.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowPreview(true)}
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
              <span>{popup.enabled ? "Active (ON)" : "Off"}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Fields */}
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
                placeholder="e.g. Weekend Mega Promo!"
                className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-sm text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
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
                placeholder="Write a message for your shop visitors..."
                className="w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                  Button Label
                </label>
                <input
                  type="text"
                  value={popup.buttonLabel}
                  onChange={(e) => setPopup((p) => ({ ...p, buttonLabel: e.target.value }))}
                  maxLength={40}
                  placeholder="Got it"
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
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
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                />
              </div>
            </div>
          </div>

          {/* Image Upload */}
          <div className="lg:col-span-5 space-y-3">
            <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] block">
              Pop-Up Image (Optional)
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageUpload(file);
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
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] text-xs text-[#5A6270] dark:text-[#98A2B3] hover:border-[#0B6E4F] dark:hover:border-[#10B981] hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition cursor-pointer"
              >
                {uploading ? (
                  <Spinner className="h-6 w-6 text-[#0B6E4F] dark:text-[#10B981]" />
                ) : (
                  <ImagePlus className="h-7 w-7 opacity-60" />
                )}
                <span className="font-semibold">
                  {uploading ? "Uploading..." : "Click to upload image"}
                </span>
                <span className="text-[11px] opacity-75">PNG, JPG, WEBP, GIF · Max 5MB</span>
              </button>
            )}

            <input
              type="text"
              value={popup.imageUrl || ""}
              onChange={(e) => setPopup((p) => ({ ...p, imageUrl: e.target.value || null }))}
              placeholder="Or paste an image URL (https://...)"
              className="w-full h-9 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-[11px] font-mono text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
            />
          </div>
        </div>
      </div>

      {/* Live Preview Modal */}
      {showPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14181F]/65 backdrop-blur-xs p-4"
          onClick={() => setShowPreview(false)}
        >
          <div
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-[#E6E1D8] bg-white dark:border-[#2A3441] dark:bg-[#151B23]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            {popup.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={popup.imageUrl} alt="Preview" className="max-h-64 w-full object-cover" />
            )}
            <div className="p-6 text-center space-y-3">
              <h3 className="text-lg font-bold text-[#14181F] dark:text-[#F4F6F8]">
                {popup.title || "Your Pop-Up Title"}
              </h3>
              <p className="text-sm text-[#5A6270] dark:text-[#98A2B3] whitespace-pre-line">
                {popup.message || "Your pop-up message will appear here for visitors to your shop."}
              </p>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="w-full h-10 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] text-xs font-bold text-white cursor-pointer"
              >
                {popup.buttonLabel || "Got it"}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
