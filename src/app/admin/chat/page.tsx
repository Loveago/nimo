"use client";

import * as React from "react";
import {
  MessageSquare,
  Search,
  Trash2,
  Check,
  CheckCheck,
  RefreshCw,
  X,
  ArrowDown,
} from "lucide-react";
import { PageHeader, Spinner } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast";
import { ChatComposer, ChatMessageBody, formatChatPreview } from "@/components/chat/chat-composer";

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

export default function AdminChatPage() {
  const { toast } = useToast();
  const [conversations, setConversations] = React.useState<Conversation[]>([]);
  const [selectedUserId, setSelectedUserId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<Message[]>([]);
  const [input, setInput] = React.useState("");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [loadingList, setLoadingList] = React.useState(true);
  const [loadingThread, setLoadingThread] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = React.useState<string | null>(null);
  const [readFilter, setReadFilter] = React.useState<"all" | "unread" | "read">("all");
  const [selectMode, setSelectMode] = React.useState(false);
  const [selectedBulkIds, setSelectedBulkIds] = React.useState<string[]>([]);
  const [bulkDeleting, setBulkDeleting] = React.useState(false);
  const [confirmDeleteThread, setConfirmDeleteThread] = React.useState(false);
  const [deletingThread, setDeletingThread] = React.useState(false);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = React.useState<string | null>(null);
  const [deletingMsgId, setDeletingMsgId] = React.useState<string | null>(null);
  const [showScrollBottom, setShowScrollBottom] = React.useState(false);

  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const isNearBottomRef = React.useRef(true);
  const selectedUserIdRef = React.useRef<string | null>(selectedUserId);

  React.useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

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
        const count = selectedBulkIds.length;
        setSelectedBulkIds([]);
        setSelectMode(false);
        await loadConversations(searchQuery.trim() || undefined);
        toast(`Deleted ${count} chat(s)`, "success");
      } else {
        toast("Could not delete selected chats", "error");
      }
    } catch {
      toast("Could not delete selected chats", "error");
    } finally {
      setBulkDeleting(false);
    }
  };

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
    isNearBottomRef.current = distanceFromBottom < 90;
    setShowScrollBottom(distanceFromBottom > 160);
  };

  const loadConversations = React.useCallback(async (search?: string, silent = false) => {
    if (!silent) setLoadingList(true);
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
    } catch {
      // silent
    } finally {
      if (!silent) setLoadingList(false);
    }
  }, []);

  const loadThread = React.useCallback(async (targetUserId: string, silent = false) => {
    if (!silent) setLoadingThread(true);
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
      setConversations((prev) =>
        prev.map((c) => (c.userId === targetUserId ? { ...c, unreadCount: 0 } : c))
      );
    } finally {
      if (!silent) setLoadingThread(false);
    }
  }, []);

  // Initial load and periodic polling
  React.useEffect(() => {
    loadConversations(searchQuery.trim() || undefined);
    const interval = setInterval(() => {
      loadConversations(searchQuery.trim() || undefined, true);
    }, 10000);
    return () => clearInterval(interval);
  }, [searchQuery, loadConversations]);

  React.useEffect(() => {
    if (selectedUserId) {
      loadThread(selectedUserId, false);
      const interval = setInterval(() => loadThread(selectedUserId, true), 8000);
      return () => clearInterval(interval);
    }
  }, [selectedUserId, loadThread]);

  // Auto-scroll when switching user or message updates
  React.useEffect(() => {
    if (selectedUserId) {
      isNearBottomRef.current = true;
      const t = setTimeout(() => scrollToBottom(false), 80);
      return () => clearTimeout(t);
    }
  }, [selectedUserId, scrollToBottom]);

  React.useEffect(() => {
    if (isNearBottomRef.current) {
      const t = setTimeout(() => scrollToBottom(false), 50);
      return () => clearTimeout(t);
    }
  }, [messages, scrollToBottom]);

  const handleDeleteMessage = async (msgId: string) => {
    setDeletingMsgId(msgId);
    try {
      const res = await fetch(`/api/admin/chat?messageId=${msgId}`, { method: "DELETE" });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
        loadConversations(searchQuery.trim() || undefined, true);
        toast("Message deleted", "success");
      }
    } catch {
      toast("Could not delete message", "error");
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
        }
        setConfirmDeleteUserId(null);
        setConfirmDeleteThread(false);
        await loadConversations(searchQuery.trim() || undefined);
        toast("Chat deleted", "success");
      }
    } catch {
      toast("Could not delete chat", "error");
    } finally {
      setDeletingThread(false);
    }
  };

  const handleSendPayload = async (payload: string) => {
    const text = payload.trim();
    if (!text || sending || !selectedUserId) return;

    setSending(true);
    setInput("");

    try {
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
        loadConversations(searchQuery.trim() || undefined, true);
      } else {
        toast("Could not send message", "error");
      }
    } finally {
      setSending(false);
    }
  };

  const activeConversation = conversations.find((c) => c.userId === selectedUserId);
  const totalUnread = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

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

  return (
    <div className="space-y-4">
      <PageHeader
        title="Help Desk"
        description="Read and reply to customer messages in real time."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                loadConversations(searchQuery.trim() || undefined);
                if (selectedUserId) loadThread(selectedUserId);
              }}
              className="h-9 rounded-xl text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Main Support Console Workspace */}
      <div className="flex flex-col md:flex-row h-[calc(100vh-13rem)] min-h-[560px] overflow-hidden rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] dark:border-[#2A3441] dark:bg-[#151B23]">
        {/* Left Column: Conversations List */}
        <div
          className={`flex flex-col border-b md:border-b-0 md:border-r border-[#E6E1D8] bg-[#FAF9F6] dark:border-[#2A3441] dark:bg-[#0D1117] md:w-80 lg:w-96 shrink-0 ${
            selectedUserId ? "hidden md:flex" : "flex"
          }`}
        >
          {/* Search Header */}
          <div className="border-b border-[#E6E1D8] bg-[#FFFFFF] p-3 dark:border-[#2A3441] dark:bg-[#151B23]">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-[#5A6270] dark:text-[#98A2B3]" />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] pl-9 pr-8 text-base sm:text-sm text-[#14181F] placeholder:text-[#5A6270] focus:border-[#0B6E4F] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:placeholder:text-[#98A2B3] dark:focus:border-[#10B981]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 rounded-full p-1 text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-2.5 flex items-center gap-1.5">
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

            <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[#5A6270] dark:text-[#98A2B3]">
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
                <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                  Chats ({filteredConversations.length})
                </span>
              </div>
              {selectMode ? (
                <div className="flex items-center gap-2">
                  {selectedBulkIds.length > 0 && (
                    <button
                      type="button"
                      disabled={bulkDeleting}
                      onClick={() => void handleBulkDeleteChats()}
                      className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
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
                    className="text-xs font-medium text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                totalUnread > 0 && (
                  <span className="inline-flex items-center rounded-full bg-[#D97706] px-2 py-0.5 text-[11px] font-bold text-white">
                    {totalUnread} unread
                  </span>
                )
              )}
            </div>
          </div>

          {/* Conversations Scroll List */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-[#E6E1D8] dark:divide-[#2A3441]">
            {loadingList ? (
              <div className="flex justify-center py-16">
                <Spinner className="h-6 w-6 text-[#0B6E4F] dark:text-[#10B981]" />
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
                {searchQuery.trim() ? (
                  <p>No chats match &quot;{searchQuery}&quot;</p>
                ) : (
                  <p>No customer chats yet.</p>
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
                        ? "bg-[#F2EFE9] dark:bg-[#1D2530] border-l-4 border-[#0B6E4F] dark:border-[#10B981]"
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
                        setConversations((prev) =>
                          prev.map((item) =>
                            item.userId === c.userId ? { ...item, unreadCount: 0 } : item
                          )
                        );
                      }}
                      className="flex flex-1 items-start gap-3 p-3.5 text-left min-w-0"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] font-bold text-sm">
                        {c.userName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="truncate text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">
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

                    {/* Delete conversation action */}
                    <div className="pr-3 shrink-0">
                      {confirmDeleteUserId === c.userId ? (
                        <div className="flex items-center gap-1 rounded-xl bg-rose-50 px-2 py-1 border border-rose-200 dark:bg-rose-950/60 dark:border-rose-800 text-[11px] shadow-sm">
                          <span className="text-rose-600 dark:text-rose-400 font-medium">Delete?</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteThread(c.userId)}
                            disabled={deletingThread}
                            className="font-bold text-rose-600 hover:text-rose-800 dark:text-rose-400 hover:underline"
                          >
                            {deletingThread ? "…" : "Yes"}
                          </button>
                          <span className="text-[#E6E1D8]">|</span>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUserId(null)}
                            className="text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3]"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUserId(c.userId)}
                          title="Delete chat"
                          className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-[#5A6270] hover:text-rose-600 dark:text-[#98A2B3] dark:hover:text-rose-400 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Chat Thread & Reply Workspace */}
        <div
          className={`flex flex-1 flex-col min-h-0 bg-[#FFFFFF] dark:bg-[#151B23] ${
            !selectedUserId ? "hidden md:flex" : "flex"
          }`}
        >
          {selectedUserId && activeConversation ? (
            <>
              {/* Thread Header */}
              <div className="flex shrink-0 items-center justify-between border-b border-[#E6E1D8] bg-[#FAF9F6] px-4 py-3 dark:border-[#2A3441] dark:bg-[#1D2530]">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(null)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] px-2.5 py-1 text-xs font-semibold text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:hover:bg-[#2A3441] cursor-pointer shrink-0"
                  >
                    ← Back
                  </button>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981] font-bold text-sm">
                    {activeConversation.userName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8] truncate">
                      {activeConversation.userName}
                    </p>
                    <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] truncate">
                      {activeConversation.userEmail}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {confirmDeleteThread ? (
                    <div className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/50 dark:text-rose-300">
                      <span>Delete chat?</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteThread(selectedUserId)}
                        disabled={deletingThread}
                        className="font-bold underline hover:text-rose-900 dark:hover:text-rose-100"
                      >
                        {deletingThread ? "…" : "Confirm"}
                      </button>
                      <span>·</span>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteThread(false)}
                        className="hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmDeleteThread(true)}
                      className="h-8 rounded-xl text-xs text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Delete Chat
                    </Button>
                  )}
                </div>
              </div>

              {/* Messages Container */}
              <div className="relative flex-1 min-h-0">
                <div
                  ref={scrollContainerRef}
                  onScroll={handleMessagesScroll}
                  className="h-full overflow-y-auto overscroll-contain p-6 space-y-4 bg-[#FAF9F6] dark:bg-[#0D1117]"
                >
                  {loadingThread && (
                    <div className="flex justify-center py-6">
                      <Spinner className="h-6 w-6 text-[#0B6E4F] dark:text-[#10B981]" />
                    </div>
                  )}

                  {messages.length === 0 && !loadingThread && (
                    <div className="py-16 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
                      No messages in this chat yet.
                    </div>
                  )}

                  {messages.map((m) => {
                    const isMe = m.sender === "ADMIN";
                    return (
                      <div
                        key={m.id}
                        className={`group relative flex flex-col ${isMe ? "items-end" : "items-start"}`}
                      >
                        <div
                          className={`flex items-end gap-2 max-w-[80%] ${
                            isMe ? "flex-row-reverse" : "flex-row"
                          }`}
                        >
                          {!isMe && (
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F2EFE9] border border-[#E6E1D8] text-xs font-bold text-[#14181F] dark:bg-[#1D2530] dark:border-[#2A3441] dark:text-[#F4F6F8]">
                              U
                            </div>
                          )}
                          <div
                            className={`rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                              isMe
                                ? "bg-[#0B6E4F] text-white rounded-br-none dark:bg-[#10B981] dark:text-[#0D1117]"
                                : "bg-[#FFFFFF] text-[#14181F] border border-[#E6E1D8] rounded-bl-none dark:bg-[#151B23] dark:border-[#2A3441] dark:text-[#F4F6F8]"
                            }`}
                          >
                            <ChatMessageBody text={m.message} />
                          </div>

                          {/* Staff message deletion action */}
                          <div className="shrink-0 flex items-center self-center">
                            {confirmDeleteMsgId === m.id ? (
                              <div className="flex items-center gap-1 rounded-xl bg-rose-50 px-2 py-0.5 border border-rose-200 dark:bg-rose-950/70 dark:border-rose-800 text-[10px] shadow-sm">
                                <span className="text-rose-600 dark:text-rose-400 font-medium">Delete?</span>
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
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="mt-1 flex items-center gap-1.5 px-1 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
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
                            <span className="flex items-center gap-0.5 ml-0.5 text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                              · {m.read ? "Read" : "Sent"}
                              {m.read ? (
                                <CheckCheck className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                              ) : (
                                <Check className="h-3.5 w-3.5 text-[#5A6270] dark:text-[#98A2B3]" />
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
                    className="absolute bottom-4 right-6 z-10 flex items-center gap-1.5 rounded-full bg-[#14181F]/85 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md backdrop-blur hover:bg-[#14181F] dark:bg-[#F4F6F8]/90 dark:text-[#0D1117] transition"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                    <span>Jump to latest</span>
                  </button>
                )}
              </div>

              {/* Message Composer Bar */}
              <ChatComposer
                value={input}
                onChange={setInput}
                onSubmit={handleSendPayload}
                onBack={() => setSelectedUserId(null)}
                disabled={sending}
                placeholder="Write a reply…"
                sendLabel="Send Reply"
              />
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-12 text-center text-[#5A6270] dark:text-[#98A2B3]">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F2EFE9] dark:bg-[#1D2530] text-[#0B6E4F] dark:text-[#10B981] mb-4">
                <MessageSquare className="h-8 w-8" />
              </div>
              <h3 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                No Customer Selected
              </h3>
              <p className="mt-1 text-xs text-[#5A6270] dark:text-[#98A2B3] max-w-sm">
                Pick a customer from the left to read their messages and reply.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
