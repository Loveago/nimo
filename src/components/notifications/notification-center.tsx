"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  Megaphone,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  ClipboardList,
  ExternalLink,
  X,
  Radio,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCheck,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatGHS, type AuthUser } from "@/lib/types";

interface NotificationCenterProps {
  user: AuthUser;
  admin?: boolean;
  announcement?: string | null;
  className?: string;
}

interface ServerNotification {
  id: string;
  userId?: string | null;
  targetRole?: string | null;
  type: string; // "INFO" | "SUCCESS" | "WARNING" | "DANGER" | "SYSTEM"
  title: string;
  message: string;
  link?: string | null;
  read: boolean;
  createdAt: string;
}

export function NotificationCenter({
  user,
  admin,
  announcement,
  className,
}: NotificationCenterProps) {
  const [open, setOpen] = React.useState(false);
  const [dbNotifications, setDbNotifications] = React.useState<ServerNotification[]>([]);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [currentAnnouncement, setCurrentAnnouncement] = React.useState<string | null>(announcement ?? null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    setCurrentAnnouncement(announcement ?? null);
  }, [announcement]);

  // Fetch real notifications from API
  const fetchNotifications = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?limit=30", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setDbNotifications(data.notifications || []);
        setUnreadCount(typeof data.unreadCount === "number" ? data.unreadCount : 0);
        if (data.announcement !== undefined) {
          setCurrentAnnouncement(data.announcement);
          window.dispatchEvent(
            new CustomEvent("site-announcement-update", {
              detail: { announcement: data.announcement },
            })
          );
        }
      }
    } catch {
      // ignore
    }
  }, []);

  React.useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 20000);
    const onFocus = () => fetchNotifications();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [fetchNotifications]);

  // Mark single as read
  const markAsRead = async (id: string) => {
    try {
      setDbNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    } catch {
      // ignore
    }
  };

  // Mark all as read
  const markAllRead = async () => {
    try {
      setDbNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
    } catch {
      // ignore
    }
  };

  // Dismiss / delete notification
  const dismiss = async (id: string) => {
    try {
      setDbNotifications((prev) => prev.filter((n) => n.id !== id));
      await fetch(`/api/notifications?id=${id}`, {
        method: "DELETE",
      });
    } catch {
      // ignore
    }
  };

  // Close when clicking outside or pressing Escape
  React.useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // Format relative time helper
  const formatTimeAgo = (dateStr: string) => {
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const diffMins = Math.floor(diffMs / (60 * 1000));
      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch {
      return "Recently";
    }
  };

  return (
    <div ref={containerRef} className={cn("relative inline-block text-left", className)}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Open notifications"
        className={cn(
          "relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200 outline-none",
          open
            ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] dark:border-[#10B981] dark:text-[#10B981]"
            : "border-[#E6E1D8] bg-[#FFFFFF] text-[#5A6270] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3] dark:hover:bg-[#1D2530]"
        )}
      >
        {unreadCount > 0 ? (
          <BellRing className="h-4 w-4 text-[#0B6E4F] dark:text-[#10B981] animate-wiggle" />
        ) : (
          <Bell className="h-4 w-4" />
        )}

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white ring-2 ring-[#FFFFFF] dark:ring-[#151B23] animate-pulse">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Panel */}
      {open && (
        <div className="fixed left-3 right-3 top-24 sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-96 max-h-[75vh] overflow-y-auto rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] p-4 shadow-xl dark:border-[#2A3441] dark:bg-[#151B23] z-50 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#E6E1D8] dark:border-[#2A3441]">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                <Bell className="h-3.5 w-3.5" />
              </span>
              <div>
                <h3 className="text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">Alerts</h3>
                <span className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                  {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="flex items-center gap-1 text-[11px] font-semibold text-[#0B6E4F] hover:text-[#08563D] dark:text-[#10B981] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] p-1 rounded-xl"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Site Notice Banner if available */}
          {currentAnnouncement && currentAnnouncement.trim() && (
            <div className="mt-3 rounded-xl border border-[#D97706]/30 bg-[#FEF3C7] p-2.5 text-xs text-[#92400E] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/10 dark:text-[#FBBF24] flex items-start gap-2">
              <Megaphone className="h-4 w-4 text-[#D97706] dark:text-[#F59E0B] shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-[11px] uppercase tracking-wider text-[#D97706] dark:text-[#F59E0B]">
                  Site Notice
                </div>
                <p className="text-[11px] leading-relaxed mt-0.5">{currentAnnouncement}</p>
              </div>
            </div>
          )}

          {/* Notifications Scroll Area */}
          <div className="mt-3 max-h-80 overflow-y-auto space-y-2 pr-1">
            {dbNotifications.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3] space-y-1">
                <CheckCircle2 className="h-8 w-8 text-[#0B6E4F]/40 dark:text-[#10B981]/40 mx-auto" />
                <p className="font-medium text-[#14181F] dark:text-[#F4F6F8]">No new alerts</p>
                <p className="text-[11px]">You&apos;re all caught up.</p>
              </div>
            ) : (
              dbNotifications.map((n) => {
                const isSuccess = n.type === "SUCCESS";
                const isWarning = n.type === "WARNING";
                const isDanger = n.type === "DANGER";

                return (
                  <div
                    key={n.id}
                    className={cn(
                      "relative rounded-xl border p-3 text-xs transition-all group",
                      !n.read
                        ? "border-[#0B6E4F]/30 bg-[#0B6E4F]/5 dark:bg-[#10B981]/10 dark:border-[#10B981]/30 font-medium"
                        : "border-[#E6E1D8] bg-[#FAF9F6] dark:border-[#2A3441] dark:bg-[#1D2530]/60 opacity-85 hover:opacity-100"
                    )}
                  >
                    <div className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg",
                          isSuccess
                            ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                            : isWarning
                            ? "bg-[#D97706] text-white dark:bg-[#F59E0B] dark:text-[#0D1117]"
                            : isDanger
                            ? "bg-rose-600 text-white"
                            : "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                        )}
                      >
                        {isSuccess ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : isWarning ? (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        ) : isDanger ? (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        ) : (
                          <Megaphone className="h-3.5 w-3.5" />
                        )}
                      </span>

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-[#14181F] dark:text-[#F4F6F8] truncate">
                            {n.title}
                          </span>
                          <span className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono shrink-0">
                            {formatTimeAgo(n.createdAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
                          {n.message}
                        </p>

                        <div className="flex items-center justify-between pt-1.5">
                          {n.link ? (
                            <Link
                              href={n.link}
                              onClick={() => {
                                markAsRead(n.id);
                                setOpen(false);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B6E4F] hover:text-[#08563D] dark:text-[#10B981] dark:hover:text-[#34D399]"
                            >
                              <span>Open</span>
                              <ArrowRight className="h-3 w-3" />
                            </Link>
                          ) : (
                            <span />
                          )}

                          <div className="flex items-center gap-2">
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => markAsRead(n.id)}
                                className="text-[10px] text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8]"
                              >
                                Mark read
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => dismiss(n.id)}
                              className="text-[#5A6270] hover:text-rose-500 transition-colors p-0.5"
                              title="Remove"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Status */}
          <div className="mt-3 border-t border-[#E6E1D8] dark:border-[#2A3441] pt-2 flex items-center justify-between text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
            <div className="flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981] animate-pulse" />
              <span>Live Updates</span>
            </div>
            {admin && (
              <Link
                href="/admin/notifications"
                onClick={() => setOpen(false)}
                className="text-[#0B6E4F] dark:text-[#10B981] font-semibold hover:underline"
              >
                Messages →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
