"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChatComposer, ChatMessageBody, formatChatPreview } from "@/components/chat/chat-composer";
import {
  MessageSquare,
  X,
  Send,
  Headphones,
  Sparkles,
  Search,
  Trash2,
  Check,
  CheckCheck,
  Maximize2,
  Minimize2,
  ExternalLink,
  ArrowDown,
  MessageCircle,
  Megaphone,
} from "lucide-react";
import type { AuthUser } from "@/lib/types";

interface Message {
  id: string;
  userId: string;
  sender: "USER" | "ADMIN";
  message: string;
  read: boolean;
  createdAt: string;
}

interface Conversation {
  userId: string;
  userName: string;
  userEmail: string;
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

export function SystemChatWidget({ user }: { user: AuthUser }) {
  const pathname = usePathname();
  const isStaff = user.role === "ADMIN" || user.role === "MANAGER" || user.role === "SECRETARY";
  const [open, setOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [supportLinks, setSupportLinks] = React.useState<{
    whatsappNumber: string;
    whatsappChatEnabled: boolean;
    whatsappChannelUrl: string;
    whatsappChannelEnabled: boolean;
    telegramUrl: string;
    telegramEnabled: boolean;
    liveChatEnabled: boolean;
  }>({
    whatsappNumber: "",
    whatsappChatEnabled: true,
    whatsappChannelUrl: "",
    whatsappChannelEnabled: true,
    telegramUrl: "",
    telegramEnabled: false,
    liveChatEnabled: true,
  });
  const menuRef = React.useRef<HTMLDivElement>(null);
  const [isExpanded, setIsExpanded] = React.useState(false);

  React.useEffect(() => {
    if (isStaff) return;
    fetch("/api/chat/support-links")
      .then((r) => r.json())
      .then((d) => {
        setSupportLinks({
          whatsappNumber: String(d?.whatsappNumber || "").trim(),
          whatsappChatEnabled: d?.whatsappChatEnabled !== false,
          whatsappChannelUrl: String(d?.whatsappChannelUrl || "").trim(),
          whatsappChannelEnabled: d?.whatsappChannelEnabled !== false,
          telegramUrl: String(d?.telegramUrl || "").trim(),
          telegramEnabled: d?.telegramEnabled === true,
          liveChatEnabled: d?.liveChatEnabled !== false,
        });
      })
      .catch(() => {});
  }, [isStaff]);

  React.useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [menuOpen]);

  const cleanWaDigits = (() => {
    const d = supportLinks.whatsappNumber.replace(/\D/g, "");
    if (!d) return "";
    if (d.startsWith("0") && d.length === 10) return `233${d.slice(1)}`;
    return d;
  })();
  const waChatUrl = cleanWaDigits ? `https://wa.me/${cleanWaDigits}` : "";
  const waChannelUrl = supportLinks.whatsappChannelUrl
    ? /^https?:\/\//i.test(supportLinks.whatsappChannelUrl)
      ? supportLinks.whatsappChannelUrl
      : `https://${supportLinks.whatsappChannelUrl}`
    : "";
  const telegramUrl = supportLinks.telegramUrl
    ? supportLinks.telegramUrl.startsWith("@")
      ? `https://t.me/${supportLinks.telegramUrl.slice(1)}`
      : /^https?:\/\//i.test(supportLinks.telegramUrl)
        ? supportLinks.telegramUrl
        : `https://${supportLinks.telegramUrl}`
    : "";
  const showWaChannel = supportLinks.whatsappChannelEnabled && Boolean(waChannelUrl);
  const showWaChat = supportLinks.whatsappChatEnabled && Boolean(waChatUrl);
  const showTelegram = supportLinks.telegramEnabled && Boolean(telegramUrl);
  const showLiveChat = supportLinks.liveChatEnabled;
  const hasAnySupportOption = showWaChannel || showWaChat || showTelegram || showLiveChat;
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [unreadCount, setUnreadCount] = React.useState(0);
  const [showScrollBottom, setShowScrollBottom] = React.useState(false);

  // Admin staff view state
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [selectedUserId, setSelectedUserId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = React.useState<string | null>(null);
  const [deletingMsgId, setDeletingMsgId] = React.useState<string | null>(null);
  const [confirmDeleteThread, setConfirmDeleteThread] = React.useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = React.useState<string | null>(null);
  const [readFilter, setReadFilter] = React.useState<"all" | "unread" | "read">("all");
  const [selectMode, setSelectMode] = React.useState(false);
  const [selectedBulkIds, setSelectedBulkIds] = React.useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = React.useState(false);
  const [deletingThread, setDeletingThread] = React.useState(false);

  const toggleBulkChat = (userId: string) => {
    setSelectedBulkIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleBulkDeleteChats = async () => {
    if (selectedBulkIds.length === 0 || bulkDeleting) return;
    if (!window.confirm(`Delete ${selectedBulkIds.length} selected chat(s)? This cannot be undone.`)) {
      return;
    }
    setBulkDeleting(true);
    try {
      const res = await fetch("/api/admin/chat", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selectedBulkIds }),
      });
      if (res.ok) {
        if (selectedUserId && selectedBulkIds.includes(selectedUserId)) {
          setSelectedUserId(null);
          setMessages([]);
        }
        setSelectedBulkIds([]);
        setSelectMode(false);
        loadAdminConversations(searchQuery.trim() || undefined);
      }
    } catch (err) {
      console.error("Failed to bulk delete chats:", err);
    } finally {
      setBulkDeleting(false);
    }
  };

  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const isNearBottomRef = React.useRef(true);
  const selectedUserIdRef = React.useRef<string | null>(selectedUserId);

  React.useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  const scrollToBottom = React.useCallback((smooth = false) => {
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: smooth ? "smooth" : "auto",
      });
      isNearBottomRef.current = true;
      setShowScrollBottom(false);
    }
  }, []);

  const handleMessagesScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    const distanceFromBottom = scrollHeight - (scrollTop + clientHeight);
    const isNear = distanceFromBottom < 90;
    isNearBottomRef.current = isNear;
    setShowScrollBottom(distanceFromBottom > 160);
  };

  const loadUserMessages = React.useCallback(async () => {
    try {
      const res = await fetch("/api/chat/messages");
      if (!res.ok) return;
      const json = await res.json();
      const msgs: Message[] = json.messages ?? [];
      setMessages((prev) => {
        if (
          prev.length === msgs.length &&
          prev[prev.length - 1]?.id === msgs[msgs.length - 1]?.id
        ) {
          return prev;
        }
        return msgs;
      });
      const unread = msgs.filter((m) => m.sender === "ADMIN" && !m.read).length;
      setUnreadCount(unread);
    } catch {
      // silent
    }
  }, []);

  const loadAdminConversations = React.useCallback(async (search?: string) => {
    try {
      const url = search ? `/api/admin/chat?search=${encodeURIComponent(search)}` : "/api/admin/chat";
      const res = await fetch(url);
      if (!res.ok) return;
      const json = await res.json();
      const convs: Conversation[] = json.conversations ?? [];
      const currentActiveId = selectedUserIdRef.current;
      const updatedConvs = convs.map((c) =>
        c.userId === currentActiveId ? { ...c, unreadCount: 0 } : c
      );
      setConversations(updatedConvs);
      const totalUnread = updatedConvs.reduce((sum, c) => sum + c.unreadCount, 0);
      setUnreadCount(totalUnread);
    } catch {
      // silent
    }
  }, []);

  const loadAdminThread = React.useCallback(async (targetUserId: string, isPoll = false) => {
    if (!isPoll) setLoading(true);
    try {
      const res = await fetch(`/api/admin/chat?userId=${targetUserId}`);
      if (!res.ok) return;
      const json = await res.json();
      const newMsgs: Message[] = json.messages ?? [];
      setMessages((prev) => {
        if (
          prev.length === newMsgs.length &&
          prev[prev.length - 1]?.id === newMsgs[newMsgs.length - 1]?.id
        ) {
          return prev;
        }
        return newMsgs;
      });
      setConversations((prev) => {
        const next = prev.map((c) =>
          c.userId === targetUserId ? { ...c, unreadCount: 0 } : c
        );
        const totalUnread = next.reduce((sum, c) => sum + c.unreadCount, 0);
        setUnreadCount(totalUnread);
        return next;
      });
    } finally {
      if (!isPoll) setLoading(false);
    }
  }, []);

  const unreadConvCount = React.useMemo(
    () => conversations.filter((c) => c.unreadCount > 0).length,
    [conversations]
  );
  const readConvCount = conversations.length - unreadConvCount;

  const filteredConversations = React.useMemo(() => {
    let list = conversations;
    if (readFilter === "unread") list = list.filter((c) => c.unreadCount > 0);
    else if (readFilter === "read") list = list.filter((c) => c.unreadCount === 0);
    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase().trim();
    return list.filter(
      (c) =>
        c.userName.toLowerCase().includes(q) ||
        c.userEmail.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery, readFilter]);

  // Polling for conversations or messages
  React.useEffect(() => {
    if (isStaff) {
      loadAdminConversations(searchQuery.trim() || undefined);
      const interval = setInterval(() => {
        loadAdminConversations(searchQuery.trim() || undefined);
      }, 12000);
      return () => clearInterval(interval);
    } else {
      loadUserMessages();
      const interval = setInterval(loadUserMessages, 10000);
      return () => clearInterval(interval);
    }
  }, [isStaff, searchQuery, loadAdminConversations, loadUserMessages]);

  React.useEffect(() => {
    if (isStaff && selectedUserId) {
      loadAdminThread(selectedUserId, false);
      const interval = setInterval(() => loadAdminThread(selectedUserId, true), 8000);
      return () => clearInterval(interval);
    }
  }, [isStaff, selectedUserId, loadAdminThread]);

  // Auto-scroll when messages change or thread changes
  React.useEffect(() => {
    if (!open) return;
    if (isNearBottomRef.current) {
      const t = setTimeout(() => scrollToBottom(false), 50);
      return () => clearTimeout(t);
    }
  }, [messages, open, selectedUserId, scrollToBottom]);

  // Scroll to bottom when window is opened or thread is switched
  React.useEffect(() => {
    if (open) {
      isNearBottomRef.current = true;
      const t = setTimeout(() => scrollToBottom(false), 100);
      if (!isStaff) {
        setUnreadCount(0);
      }
      return () => clearTimeout(t);
    }
  }, [open, selectedUserId, isStaff, scrollToBottom]);

  const handleDeleteMessage = async (msgId: string) => {
    setDeletingMsgId(msgId);
    try {
      const res = await fetch(`/api/admin/chat?messageId=${msgId}`, { method: "DELETE" });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
        loadAdminConversations(searchQuery.trim() || undefined);
      }
    } catch (err) {
      console.error("Failed to delete message:", err);
    } finally {
      setDeletingMsgId(null);
      setConfirmDeleteMsgId(null);
    }
  };

  const handleDeleteThread = async (targetUserId: string) => {
    setDeletingThread(true);
    try {
      const res = await fetch(`/api/admin/chat?userId=${targetUserId}`, { method: "DELETE" });
      if (res.ok) {
        if (selectedUserId === targetUserId) {
          setMessages([]);
          setSelectedUserId(null);
          setConfirmDeleteThread(false);
        }
        setConfirmDeleteUserId(null);
        await loadAdminConversations(searchQuery.trim() || undefined);
      }
    } catch (err) {
      console.error("Failed to delete chat:", err);
    } finally {
      setDeletingThread(false);
    }
  };

  const handleSendPayload = async (payload: string) => {
    const text = payload.trim();
    if (!text || sending) return;

    setSending(true);
    setInput("");

    try {
      if (isStaff && selectedUserId) {
        const res = await fetch("/api/admin/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId: selectedUserId, message: text }),
        });
        if (res.ok) {
          const json = await res.json();
          setMessages((prev) => [...prev, json.message]);
          isNearBottomRef.current = true;
          setTimeout(() => scrollToBottom(true), 50);
          loadAdminConversations();
        }
      } else {
        const res = await fetch("/api/chat/messages", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        });
        if (res.ok) {
          const json = await res.json();
          setMessages((prev) => [...prev, json.message]);
          isNearBottomRef.current = true;
          setTimeout(() => scrollToBottom(true), 50);
        }
      }
    } finally {
      setSending(false);
    }
  };

  const activeConversation = isStaff && selectedUserId
    ? conversations.find((c) => c.userId === selectedUserId)
    : null;

  if (pathname === "/admin/chat") return null;
  if (!isStaff && !hasAnySupportOption) return null;

  return (
    <>
      {/* Floating Chat Trigger Button (+ User Support Menu) */}
      <div ref={menuRef} className="fixed bottom-24 lg:bottom-6 right-4 lg:right-6 z-40">
        {!isStaff && menuOpen && !open && (
          <div className="mb-3 w-64 overflow-hidden rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] shadow-lg dark:border-[#2A3441] dark:bg-[#151B23]">
            <div className="border-b border-[#E6E1D8] bg-[#F2EFE9] px-4 py-2.5 dark:border-[#2A3441] dark:bg-[#1D2530]">
              <p className="text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">Need help?</p>
              <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Pick how you want to reach us</p>
            </div>
            <div className="p-1.5 space-y-1">
              {showWaChannel && (
                <a
                  href={waChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#14181F] transition hover:bg-[#F2EFE9] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-[#0B6E4F] dark:text-[#10B981]">
                    <Megaphone className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">WhatsApp Channel</span>
                    <span className="block text-[10px] font-normal text-[#5A6270] dark:text-[#98A2B3]">
                      News &amp; updates
                    </span>
                  </span>
                </a>
              )}

              {showWaChat && (
                <a
                  href={waChatUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#14181F] transition hover:bg-[#F2EFE9] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#16A34A] dark:text-[#4ADE80]">
                    <MessageCircle className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">Chat on WhatsApp</span>
                    <span className="block text-[10px] font-normal text-[#5A6270] dark:text-[#98A2B3]">
                      Message us on WhatsApp
                    </span>
                  </span>
                </a>
              )}

              {showTelegram && (
                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#14181F] transition hover:bg-[#F2EFE9] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
                    <Send className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate">Telegram</span>
                    <span className="block text-[10px] font-normal text-[#5A6270] dark:text-[#98A2B3]">
                      Message us on Telegram
                    </span>
                  </span>
                </a>
              )}

              {showLiveChat && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setOpen(true);
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#14181F] transition hover:bg-[#F2EFE9] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530] cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/15 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                    <Headphones className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">Live Chat</span>
                    <span className="block text-[10px] font-normal text-[#5A6270] dark:text-[#98A2B3]">
                      Talk with us here
                    </span>
                  </span>
                  {unreadCount > 0 && (
                    <span className="rounded-full bg-[#D97706] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            onClick={() => {
              if (isStaff) {
                setOpen((v) => !v);
              } else if (open) {
                setOpen(false);
                setMenuOpen(false);
              } else {
                setMenuOpen((v) => !v);
              }
            }}
            aria-label="Open help options"
            className="flex h-13 w-13 items-center justify-center rounded-full bg-[#0B6E4F] text-white shadow-md transition-all duration-200 hover:bg-[#08563D] hover:scale-105 active:scale-95 dark:bg-[#10B981] dark:hover:bg-[#34D399] dark:text-[#0D1117] cursor-pointer relative"
          >
            <div className="relative flex items-center justify-center">
              {menuOpen && !open && !isStaff ? (
                <X className="h-6 w-6" />
              ) : (
                <MessageSquare className="h-6 w-6" />
              )}
              <span className="absolute -top-1 -right-1 flex h-3 w-3">
                <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-[#FFFFFF] bg-[#D97706] dark:border-[#0D1117] dark:bg-[#F59E0B]" />
              </span>
            </div>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#D97706] px-1.5 text-[11px] font-bold text-white ring-2 ring-[#FAF9F6] dark:ring-[#0D1117]">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Chat Box Modal Window */}
      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            className={`fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] shadow-xl transition-all duration-200 dark:border-[#2A3441] dark:bg-[#151B23] ${
              isExpanded
                ? "bottom-4 right-4 left-4 top-4 md:left-auto md:top-auto md:bottom-6 md:right-6 md:w-[860px] md:h-[640px] max-w-[96vw] max-h-[92vh]"
                : `${isStaff ? "bottom-20 right-4 sm:right-6" : "bottom-24 lg:bottom-20 right-4 sm:right-6"} w-[92vw] sm:w-[430px] max-w-[440px] h-[540px] max-h-[82vh]`
            }`}
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#08563D] bg-[#0B6E4F] px-4 py-3 text-white dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white dark:bg-[#10B981]/15 dark:text-[#10B981]">
                  <Headphones className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold leading-none truncate">
                    {isStaff ? "Staff Help Desk" : "NimohDollar Help"}
                  </p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-white/85 dark:text-[#98A2B3] font-medium">
                    <span className="h-2 w-2 rounded-full bg-[#34D399] shrink-0" />
                    <span className="truncate">
                      {isStaff
                        ? selectedUserId
                          ? `Chat with ${activeConversation?.userName || "User"}`
                          : `${conversations.length} Customer Chats`
                        : "Online · Fast Replies"}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {isStaff && (
                  <Link
                    href="/admin/chat"
                    title="Open full screen"
                    className="rounded-xl p-1.5 text-white/80 hover:bg-white/20 hover:text-white dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8] transition"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  title={isExpanded ? "Smaller view" : "Larger view"}
                  className="rounded-xl p-1.5 text-white/80 hover:bg-white/20 hover:text-white dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8] transition hidden sm:inline-flex"
                >
                  {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  title="Close chat"
                  className="rounded-xl p-1.5 text-white/80 hover:bg-white/20 hover:text-white dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8] transition"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* MAIN BODY */}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {/* Conversation List Panel */}
              {isStaff && (!selectedUserId || isExpanded) && (
                <div
                  className={`flex flex-col min-h-0 border-r border-[#E6E1D8] bg-[#FAF9F6] dark:border-[#2A3441] dark:bg-[#0D1117] ${
                    isExpanded ? "w-full md:w-[320px] shrink-0" : "w-full"
                  }`}
                >
                  {/* Search Bar & Filters */}
                  <div className="border-b border-[#E6E1D8] bg-[#FFFFFF] p-2.5 dark:border-[#2A3441] dark:bg-[#151B23]">
                    <div className="relative flex items-center">
                      <Search className="absolute left-2.5 h-3.5 w-3.5 text-[#5A6270] dark:text-[#98A2B3] pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by name or email..."
                        className="w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] py-1.5 pl-8 pr-7 text-base sm:text-sm text-[#14181F] placeholder:text-[#5A6270] focus:border-[#0B6E4F] focus:outline-none dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:placeholder:text-[#98A2B3] dark:focus:border-[#10B981]"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="absolute right-2 rounded-full p-0.5 text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8]"
                          title="Clear search"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    <div className="mt-2 flex items-center gap-1.5">
                      {(
                        [
                          { key: "all", label: `All (${conversations.length})` },
                          { key: "unread", label: `Unread (${unreadConvCount})` },
                          { key: "read", label: `Read (${readConvCount})` },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            setReadFilter(opt.key);
                            setSelectedBulkIds([]);
                          }}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            readFilter === opt.key
                              ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                              : "bg-[#F2EFE9] text-[#5A6270] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#98A2B3] dark:hover:bg-[#2A3441]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2 px-0.5 text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3]">
                      <div className="flex items-center gap-2">
                        {selectMode ? (
                          filteredConversations.length > 0 && (
                            <input
                              type="checkbox"
                              checked={
                                filteredConversations.length > 0 &&
                                filteredConversations.every((c) => selectedBulkIds.includes(c.userId))
                              }
                              onChange={() => {
                                const allSelected = filteredConversations.every((c) =>
                                  selectedBulkIds.includes(c.userId)
                                );
                                if (allSelected) {
                                  setSelectedBulkIds((prev) =>
                                    prev.filter((id) => !filteredConversations.some((c) => c.userId === id))
                                  );
                                } else {
                                  setSelectedBulkIds((prev) =>
                                    Array.from(new Set([...prev, ...filteredConversations.map((c) => c.userId)]))
                                  );
                                }
                              }}
                              className="rounded border-[#E6E1D8] text-[#0B6E4F] focus:ring-[#0B6E4F] cursor-pointer"
                              title="Select all chats"
                            />
                          )
                        ) : (
                          filteredConversations.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setSelectMode(true)}
                              className="font-semibold text-[#0B6E4F] hover:text-[#08563D] dark:text-[#10B981] dark:hover:text-[#34D399] cursor-pointer"
                            >
                              Select
                            </button>
                          )
                        )}
                        <span>Chats</span>
                      </div>
                      {selectMode ? (
                        <div className="flex items-center gap-2">
                          {selectedBulkIds.length > 0 && (
                            <button
                              type="button"
                              disabled={bulkDeleting}
                              onClick={() => void handleBulkDeleteChats()}
                              className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" />
                              {bulkDeleting ? "Deleting…" : `Delete (${selectedBulkIds.length})`}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectMode(false);
                              setSelectedBulkIds([]);
                            }}
                            className="text-[11px] font-medium text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <span>
                          {filteredConversations.length}
                          {searchQuery.trim() ? " found" : " total"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Conversation items list */}
                  <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
                    {filteredConversations.length === 0 ? (
                      <div className="py-16 px-4 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
                        {searchQuery.trim() ? (
                          <div className="space-y-2">
                            <p>No chats match &quot;{searchQuery}&quot;</p>
                            <button
                              type="button"
                              onClick={() => setSearchQuery("")}
                              className="text-[11px] font-semibold text-[#0B6E4F] hover:underline dark:text-[#10B981]"
                            >
                              Clear search
                            </button>
                          </div>
                        ) : (
                          "No customer chats yet."
                        )}
                      </div>
                    ) : (
                      filteredConversations.map((c) => {
                        const isSelected = selectedUserId === c.userId;
                        const isBulkChecked = selectedBulkIds.includes(c.userId);
                        return (
                          <div
                            key={c.userId}
                            className={`group relative flex w-full items-center transition ${
                              isBulkChecked
                                ? "bg-rose-50/70 dark:bg-rose-950/20"
                                : isSelected
                                ? "bg-[#F2EFE9] dark:bg-[#1D2530] border-l-3 border-[#0B6E4F] dark:border-[#10B981]"
                                : "hover:bg-[#F2EFE9]/70 dark:hover:bg-[#1D2530]/60"
                            }`}
                          >
                            {selectMode && (
                              <div className="pl-3 shrink-0" onClick={(e) => e.stopPropagation()}>
                                <input
                                  type="checkbox"
                                  checked={isBulkChecked}
                                  onChange={() => toggleBulkChat(c.userId)}
                                  aria-label={`Select chat with ${c.userName}`}
                                  className="rounded border-[#E6E1D8] text-[#0B6E4F] focus:ring-[#0B6E4F] cursor-pointer"
                                />
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                if (selectMode) {
                                  toggleBulkChat(c.userId);
                                  return;
                                }
                                setSelectedUserId(c.userId);
                                setConversations((prev) => {
                                  const next = prev.map((item) =>
                                    item.userId === c.userId ? { ...item, unreadCount: 0 } : item
                                  );
                                  const totalUnread = next.reduce((sum, item) => sum + item.unreadCount, 0);
                                  setUnreadCount(totalUnread);
                                  return next;
                                });
                              }}
                              className="flex flex-1 items-start gap-3 p-3 text-left min-w-0"
                            >
                              <div className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] font-bold text-xs">
                                {c.userName.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between">
                                  <p className="truncate text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                                    {c.userName}
                                  </p>
                                  {c.unreadCount > 0 && (
                                    <span className="rounded-full bg-[#0B6E4F] dark:bg-[#10B981] dark:text-[#0D1117] px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0 ml-1">
                                      {c.unreadCount}
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-[11px] text-[#5A6270] dark:text-[#98A2B3]">{c.userEmail}</p>
                                <p className="mt-1 truncate text-xs text-[#5A6270] dark:text-[#98A2B3]">
                                  {formatChatPreview(c.lastMessage)}
                                </p>
                              </div>
                            </button>

                            {/* Delete conversation button */}
                            <div className="pr-2 shrink-0">
                              {confirmDeleteUserId === c.userId ? (
                                <div className="flex items-center gap-1 rounded-xl bg-rose-50 px-1.5 py-1 border border-rose-200 dark:bg-rose-950/60 dark:border-rose-800 text-[10px] shadow-sm">
                                  <span className="text-rose-600 dark:text-rose-400 font-medium">Del?</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteThread(c.userId);
                                    }}
                                    disabled={deletingThread}
                                    className="font-bold text-rose-600 hover:text-rose-800 dark:text-rose-400 hover:underline"
                                  >
                                    {deletingThread ? "…" : "Yes"}
                                  </button>
                                  <span className="text-[#E6E1D8]">|</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setConfirmDeleteUserId(null);
                                    }}
                                    className="text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3]"
                                  >
                                    No
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setConfirmDeleteUserId(c.userId);
                                  }}
                                  title="Delete chat"
                                  className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-[#5A6270] hover:text-rose-600 dark:text-[#98A2B3] dark:hover:text-rose-400 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Chat Thread Panel */}
              {(!isStaff || selectedUserId || isExpanded) && (
                <div className="flex flex-1 flex-col min-h-0 bg-[#FFFFFF] dark:bg-[#151B23]">
                  {/* Empty State when in expanded PC view and no conversation selected */}
                  {isStaff && isExpanded && !selectedUserId ? (
                    <div className="flex flex-1 flex-col items-center justify-center p-8 text-center text-[#5A6270] dark:text-[#98A2B3]">
                      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F2EFE9] dark:bg-[#1D2530] text-[#0B6E4F] dark:text-[#10B981] mb-3">
                        <MessageSquare className="h-7 w-7" />
                      </div>
                      <p className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                        No Chat Selected
                      </p>
                      <p className="mt-1 text-xs text-[#5A6270] dark:text-[#98A2B3] max-w-xs">
                        Pick a customer on the left to read their messages and reply.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Thread Sub-Header for Staff */}
                      {isStaff && selectedUserId && (
                        <div className="flex shrink-0 items-center justify-between border-b border-[#E6E1D8] bg-[#FAF9F6] px-3.5 py-2 text-xs dark:border-[#2A3441] dark:bg-[#1D2530]">
                          <div className="flex items-center gap-2 min-w-0">
                            {!isExpanded && (
                              <button
                                onClick={() => {
                                  setSelectedUserId(null);
                                  setConfirmDeleteThread(false);
                                  setConfirmDeleteMsgId(null);
                                  loadAdminConversations(searchQuery.trim() || undefined);
                                }}
                                className="text-[11px] font-bold text-[#0B6E4F] hover:underline dark:text-[#10B981] shrink-0"
                              >
                                ← Back
                              </button>
                            )}
                            {!isExpanded && <span className="text-[#E6E1D8] dark:text-[#2A3441]">|</span>}
                            <div className="min-w-0">
                              <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8] truncate block">
                                {activeConversation?.userName || "Customer Chat"}
                              </span>
                              <span className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] truncate block">
                                {activeConversation?.userEmail}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {confirmDeleteThread ? (
                              <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded-xl border border-rose-200 dark:border-rose-900/50 text-[10px]">
                                <span className="text-rose-600 dark:text-rose-400 font-medium">Delete chat?</span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteThread(selectedUserId)}
                                  disabled={deletingThread}
                                  className="font-bold text-rose-600 hover:text-rose-800 dark:text-rose-400 hover:underline"
                                >
                                  {deletingThread ? "…" : "Yes"}
                                </button>
                                <span className="text-rose-300">/</span>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteThread(false)}
                                  className="text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3]"
                                >
                                  No
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteThread(true)}
                                title="Delete entire chat"
                                className="flex items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium text-[#5A6270] transition hover:bg-rose-50 hover:text-rose-600 dark:text-[#98A2B3] dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span className="text-[10px]">Delete</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Messages Scroll Container */}
                      <div className="relative flex-1 min-h-0">
                        <div
                          ref={scrollContainerRef}
                          onScroll={handleMessagesScroll}
                          className="h-full overflow-y-auto overscroll-contain p-4 space-y-3 bg-[#FAF9F6] dark:bg-[#0D1117]"
                        >
                          {/* Welcome Card for Regular Users */}
                          {!isStaff && (
                            <div className="rounded-2xl border border-[#0B6E4F]/20 bg-[#F2EFE9] p-3 text-xs dark:border-[#10B981]/20 dark:bg-[#1D2530]">
                              <div className="flex items-center gap-1.5 font-bold text-[#0B6E4F] dark:text-[#10B981]">
                                <Sparkles className="h-3.5 w-3.5" />
                                <span>Welcome to NimohDollar Help</span>
                              </div>
                              <p className="mt-1 text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
                                Ask us anything about your data plans, deliveries, or money.
                              </p>
                            </div>
                          )}

                          {loading && (
                            <div className="flex justify-center py-6 text-xs text-[#5A6270] dark:text-[#98A2B3]">
                              Loading messages…
                            </div>
                          )}

                          {/* Message Bubbles */}
                          {messages.map((m) => {
                            const isMe = isStaff ? m.sender === "ADMIN" : m.sender === "USER";
                            return (
                              <div
                                key={m.id}
                                className={`group relative flex flex-col ${isMe ? "items-end" : "items-start"}`}
                              >
                                <div
                                  className={`flex items-end gap-1.5 max-w-[85%] ${
                                    isMe ? "flex-row-reverse" : "flex-row"
                                  }`}
                                >
                                  {!isMe && (
                                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F2EFE9] text-[10px] font-bold text-[#14181F] border border-[#E6E1D8] dark:bg-[#1D2530] dark:border-[#2A3441] dark:text-[#F4F6F8]">
                                      {isStaff ? "U" : "N"}
                                    </div>
                                  )}
                                  <div
                                    className={`rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                                      isMe
                                        ? "bg-[#0B6E4F] text-white rounded-br-none dark:bg-[#10B981] dark:text-[#0D1117]"
                                        : "bg-[#FFFFFF] text-[#14181F] border border-[#E6E1D8] rounded-bl-none dark:bg-[#151B23] dark:border-[#2A3441] dark:text-[#F4F6F8]"
                                    }`}
                                  >
                                    <ChatMessageBody text={m.message} />
                                  </div>

                                  {/* Staff single message deletion */}
                                  {isStaff && (
                                    <div className="shrink-0 flex items-center self-center">
                                      {confirmDeleteMsgId === m.id ? (
                                        <div className="flex items-center gap-1 rounded-xl bg-rose-50 px-1.5 py-0.5 border border-rose-200 dark:bg-rose-950/70 dark:border-rose-800 text-[10px] shadow-sm">
                                          <span className="text-rose-600 dark:text-rose-400 font-medium">Del?</span>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteMessage(m.id)}
                                            disabled={deletingMsgId === m.id}
                                            className="font-bold text-rose-600 hover:text-rose-800 dark:text-rose-400 hover:underline"
                                          >
                                            {deletingMsgId === m.id ? "…" : "Yes"}
                                          </button>
                                          <span className="text-[#E6E1D8]">|</span>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteMsgId(null)}
                                            className="text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3]"
                                          >
                                            No
                                          </button>
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteMsgId(m.id)}
                                          title="Delete message"
                                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-[#5A6270] hover:text-rose-600 dark:text-[#98A2B3] dark:hover:text-rose-400 rounded-lg"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                                <div className="mt-1 flex items-center gap-1 px-1 text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                                  <span>
                                    {new Date(m.createdAt).toLocaleString([], {
                                      day: "2-digit",
                                      month: "short",
                                      year: "numeric",
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    })}
                                  </span>
                                  {isMe && (
                                    <span className="flex items-center gap-0.5 ml-0.5 text-[9px] text-[#5A6270] dark:text-[#98A2B3]">
                                      · {m.read ? "Read" : "Sent"}
                                      {m.read ? (
                                        <CheckCheck className="h-3 w-3 text-[#0B6E4F] dark:text-[#10B981]" />
                                      ) : (
                                        <Check className="h-3 w-3 text-[#5A6270] dark:text-[#98A2B3]" />
                                      )}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Floating Jump to Latest Button */}
                        {showScrollBottom && (
                          <button
                            type="button"
                            onClick={() => scrollToBottom(true)}
                            className="absolute bottom-3 right-4 z-10 flex items-center gap-1.5 rounded-full bg-[#14181F]/85 px-3 py-1.5 text-[11px] font-semibold text-white shadow-md backdrop-blur hover:bg-[#14181F] dark:bg-[#F4F6F8]/90 dark:text-[#0D1117] transition"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                            <span>Jump to latest</span>
                          </button>
                        )}
                      </div>

                      {/* Message Input Bar */}
                      <ChatComposer
                        value={input}
                        onChange={setInput}
                        onSubmit={handleSendPayload}
                        onBack={isStaff && selectedUserId ? () => setSelectedUserId(null) : undefined}
                        disabled={sending}
                        placeholder="Write a message…"
                        compact
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}
