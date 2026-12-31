"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Zap,
  ShoppingCart,
  ClipboardList,
  Users,
  Package,
  Wallet,
  ArrowLeftRight,
  ShieldCheck,
  Code2,
  Store,
  BarChart3,
  Shield,
  Search,
  Sun,
  Moon,
  Headphones,
  Menu,
  X,
  LogOut,
  Share2,
  Plus,
  Clock,
  HelpCircle,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useTheme } from "next-themes";
import { NotificationCenter } from "@/components/notifications/notification-center";
import { AnnouncementBar } from "@/components/announcement-bar";
import { PopupAnnouncementModal, type PopupAnnouncementData } from "@/components/popup-announcement-modal";
import { UserWalkthrough, TourLauncherButton } from "@/components/onboarding/user-walkthrough";
import { SystemChatWidget } from "@/components/chat/system-chat-widget";
import { InstallAppButton, InstallAppPopup } from "@/components/home/install-app-prompt";
import { cn } from "@/lib/utils";
import { formatGHS } from "@/lib/types";
import type { AuthUser } from "@/lib/types";

interface BundlePortalShellProps {
  user: AuthUser;
  children: React.ReactNode;
  announcement?: string | null;
  offlineNotice?: string | null;
  popupAnnouncement?: PopupAnnouncementData | null;
}

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/dashboard/buy-now", label: "Buy Data", icon: Zap },
  { href: "/dashboard/send", label: "Send to Many", icon: ShoppingCart },
  { href: "/dashboard/orders", label: "Orders", icon: ClipboardList },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
  { href: "/dashboard/packages", label: "Data Plans", icon: Package },
  { href: "/dashboard/billing", label: "My Money", icon: Wallet },
  { href: "/dashboard/transactions", label: "History", icon: ArrowLeftRight },
  { href: "/dashboard/mtn-verification", label: "Check MTN", icon: ShieldCheck },
  { href: "/dashboard/afa", label: "AFA Sign Up", icon: ShieldCheck },
  { href: "/dashboard/api", label: "API", icon: Code2 },
  { href: "/dashboard/storefront", label: "My Storefront", icon: Store },
  { href: "/dashboard/affiliate", label: "Subagent", icon: Share2 },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin", label: "Admin", icon: Shield, adminOnly: true },
];

const BOTTOM_NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/dashboard/send", label: "Send Many", icon: ShoppingCart },
  { href: "/dashboard/orders", label: "Orders", icon: ClipboardList },
  { href: "/dashboard/billing", label: "My Money", icon: Wallet },
];

export function BundlePortalShell({ user, announcement, offlineNotice, popupAnnouncement, children }: BundlePortalShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isAdmin = user.role === "ADMIN" || user.role === "MANAGER";

  const visibleNavItems = NAV_ITEMS.filter((item) => {
    if (item.adminOnly && !isAdmin) return false;
    return true;
  });

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      router.push("/login");
    }
  };

  const getUserInitials = (name?: string, email?: string) => {
    if (name) {
      const parts = name.trim().split(" ");
      if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
      return name.slice(0, 2).toUpperCase();
    }
    if (email) return email.slice(0, 2).toUpperCase();
    return "CC";
  };

  const isDarkMode = mounted && (resolvedTheme === "dark" || theme === "dark");

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] flex flex-col font-sans transition-colors duration-200 antialiased selection:bg-[#0B6E4F] selection:text-white">
      <PopupAnnouncementModal announcement={popupAnnouncement} />

      {/* ── STICKY TOP CHROME (ANNOUNCEMENT BAR + 56px TOPBAR) ────────────── */}
      <div className="sticky top-0 z-30 w-full">
        {/* Global Announcement Bar */}
        {announcement && <AnnouncementBar text={announcement} />}

        {/* 56px Topbar */}
        <header className="relative h-14 border-b border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF]/95 dark:bg-[#151B23]/95 backdrop-blur-md flex items-center justify-between gap-2 px-2.5 sm:px-4 lg:px-5 w-full max-w-full">
        {/* Left: Mobile trigger & Brand */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 overflow-hidden">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-1.5 -ml-1 rounded-xl text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] shrink-0 transition-colors"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <BrandLogo
            size="sm"
            showTagline={true}
            taglineClassName="hidden sm:block"
            className="shrink min-w-0"
            href="/dashboard"
          />
        </div>

        {/* Center: ⌘K Search Bar */}
        <div className="hidden md:flex items-center max-w-md w-full mx-6">
          <div className="relative w-full">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#5A6270] dark:text-[#98A2B3] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plans, orders, or customers..."
              className="w-full h-9 bg-[#F2EFE9] dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] rounded-xl pl-8 pr-11 text-xs text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270] dark:placeholder:text-[#98A2B3] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981] transition-colors"
            />
            <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] bg-[#FFFFFF] dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] text-[#5A6270] dark:text-[#98A2B3] px-1.5 py-0.5 rounded font-mono pointer-events-none">
              ⌘K
            </kbd>
          </div>
        </div>

        {/* Right: Desktop Balance + Add Money, Tour, Notifications, Theme Pill, User Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Monospace Balance Pill + Add Money (Desktop) */}
          <div className="hidden lg:flex items-center rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] overflow-hidden shrink-0">
            <Link
              href="/dashboard/billing"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold tabular-nums text-[#14181F] dark:text-[#F4F6F8] hover:bg-black/5 dark:hover:bg-white/5 transition-colors whitespace-nowrap"
              title="My Money"
            >
              <Wallet className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
              <span>{formatGHS(user.balance || 0)}</span>
            </Link>
            <Link
              href="/dashboard/billing/top-up"
              className="flex items-center gap-1 px-3 py-1.5 bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] text-[11px] font-semibold transition-colors whitespace-nowrap"
              title="Top Up Wallet"
            >
              <Plus className="h-3 w-3 shrink-0" />
              <span>Top Up</span>
            </Link>
            <Link
              href="/dashboard/billing/send-claim"
              className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 text-white text-[11px] font-semibold transition-colors whitespace-nowrap border-l border-white/15"
              title="Send & Claim"
            >
              <span>Send &amp; Claim</span>
            </Link>
          </div>

          {/* Install App Button (auto-hides if already installed) */}
          <InstallAppButton variant="header" />

          {/* Interactive Tour Launcher (Desktop) */}
          <TourLauncherButton className="hidden lg:flex" />

          {/* Notification Center */}
          <NotificationCenter user={user} admin={isAdmin} announcement={announcement} />

          {/* Theme Toggle Pill (Sun / Moon) — visible on both mobile & desktop */}
          {mounted && (
            <div
              className="flex items-center rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] p-0.5 shrink-0"
              role="group"
              aria-label="Theme toggle"
            >
              <button
                type="button"
                onClick={() => setTheme("light")}
                aria-label="Switch to Light Mode"
                title="Light Mode"
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer",
                  !isDarkMode
                    ? "bg-[#FEF3C7] text-[#D97706] shadow-xs"
                    : "text-[#98A2B3] hover:text-[#F4F6F8]"
                )}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                aria-label="Switch to Dark Mode"
                title="Dark Mode"
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full transition-colors cursor-pointer",
                  isDarkMode
                    ? "bg-[#10B981]/20 text-[#10B981] shadow-xs"
                    : "text-[#5A6270] hover:text-[#14181F]"
                )}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* User Profile Menu (Desktop) */}
          <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-[#E6E1D8] dark:border-[#2A3441]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:pointer-events-none shrink-0"
              title="View account"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] font-bold text-xs shadow-xs">
                {getUserInitials(user.name, user.email)}
              </div>
            </button>

            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] leading-tight max-w-[110px] truncate">
                  {user.username || user.name || "Account"}
                </span>
                <span className="rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981] border border-[#0B6E4F]/20 dark:border-[#10B981]/30 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                  {user.role}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="flex p-1.5 rounded-xl text-[#5A6270] dark:text-[#98A2B3] hover:text-[#DC2626] dark:hover:text-[#EF4444] hover:bg-[#DC2626]/10 transition-colors cursor-pointer"
              title="Log Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
      </div>

      {/* ── BODY: 240px SIDEBAR + CONTENT ─────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* DESKTOP SIDEBAR (240px / w-60) */}
        <aside className="hidden lg:flex flex-col w-60 border-r border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] shrink-0 overflow-y-auto p-3 space-y-5">
          {/* Main Navigation List */}
          <nav className="space-y-1">
            {visibleNavItems.map((item) => {
              const isActive =
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-medium transition-colors group",
                    isActive
                      ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] font-semibold"
                      : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors",
                      isActive
                        ? "text-white dark:text-[#0D1117]"
                        : "text-[#5A6270] dark:text-[#98A2B3] group-hover:text-[#14181F] dark:group-hover:text-[#F4F6F8]"
                    )}
                  />
                  <span className="truncate flex-1">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* NimohDollar Support & Status Footer */}
          <div className="mt-auto pt-3 space-y-2.5 border-t border-[#E6E1D8] dark:border-[#2A3441]">
            <Link
              href="/admin/chat"
              className="group flex items-center justify-between p-3 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] hover:border-[#0B6E4F]/40 dark:hover:border-[#10B981]/40 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981]">
                  <Headphones className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">NimohDollar Help</div>
                  <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">24/7 Live Chat</div>
                </div>
              </div>
              <span className="text-xs text-[#5A6270] dark:text-[#98A2B3] group-hover:text-[#0B6E4F] dark:group-hover:text-[#10B981] group-hover:translate-x-0.5 transition-all">
                →
              </span>
            </Link>

            <div className="flex items-center justify-between px-2 py-1 text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
                <span>All Networks Online</span>
              </span>
              <span className="font-mono">GMT</span>
            </div>
          </div>
        </aside>

        {/* MOBILE DRAWER */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden animate-in fade-in duration-200">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative flex flex-col w-[85%] max-w-xs bg-[#FFFFFF] dark:bg-[#151B23] border-r border-[#E6E1D8] dark:border-[#2A3441] p-4 space-y-4 z-10 overflow-y-auto">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#E6E1D8] dark:border-[#2A3441]">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] p-1 rounded-xl"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* User Account Brief */}
              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-3 flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] font-bold text-xs shadow-xs">
                  {getUserInitials(user.name, user.email)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] truncate">
                      {user.name || "Account"}
                    </p>
                    <span className="rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider shrink-0">
                      {user.role}
                    </span>
                  </div>
                  <p className="text-[11px] font-mono tabular-nums text-[#0B6E4F] dark:text-[#10B981] font-semibold mt-0.5">
                    {formatGHS(user.balance || 0)}
                  </p>
                </div>
              </div>

              <nav className="space-y-1">
                {visibleNavItems.map((item) => {
                  const isActive =
                    item.href === "/dashboard"
                      ? pathname === "/dashboard"
                      : pathname.startsWith(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium min-h-[42px]",
                        isActive
                          ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] font-semibold"
                          : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>

              <div className="pt-2 border-t border-[#E6E1D8] dark:border-[#2A3441] mt-auto space-y-1">
                {mounted && (
                  <button
                    type="button"
                    onClick={() => setTheme(isDarkMode ? "light" : "dark")}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      {isDarkMode ? <Moon className="h-4 w-4 text-[#10B981]" /> : <Sun className="h-4 w-4 text-[#D97706]" />}
                      <span>{isDarkMode ? "Dark Mode" : "Light Mode"}</span>
                    </span>
                    <span className="text-[10px] text-[#5A6270] dark:text-[#98A2B3]">Switch</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-[#DC2626] dark:text-[#EF4444] hover:bg-[#DC2626]/10 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log Out</span>
                </button>
                <div className="pt-2 text-center text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                  NimohDollar · Simple Data &amp; Airtime
                </div>
              </div>
            </div>
          </div>
        )}

        {/* MAIN PAGE VIEWPORT */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 lg:p-6 pb-28 lg:pb-6 flex flex-col justify-between w-full max-w-full">
          <div className="max-w-7xl mx-auto space-y-5 w-full">
            {/* ── MOBILE ACCOUNT & BALANCE STRIP ── */}
            <div className="lg:hidden space-y-2.5">
              {/* Row 1: User Pill + Tour + Log Out */}
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard/profile"
                  className="flex items-center gap-2.5 flex-1 min-w-0 rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] pl-1.5 pr-3 py-1.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] font-bold text-xs">
                    {getUserInitials(user.name, user.email)}
                  </div>
                  <span className="text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8] truncate flex-1">
                    {user.username || user.name || "Account"}
                  </span>
                  <span className="rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0">
                    {user.role}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("open-user-walkthrough"))}
                  className="flex h-11 items-center gap-1.5 rounded-full border border-[#D97706]/30 dark:border-[#F59E0B]/30 bg-[#FEF3C7] dark:bg-[#F59E0B]/15 px-3.5 text-xs font-semibold text-[#92400E] dark:text-[#FBBF24] shrink-0 cursor-pointer"
                >
                  <HelpCircle className="h-4 w-4 text-[#D97706] dark:text-[#F59E0B] shrink-0" />
                  <span>Tour</span>
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Log out"
                  title="Log out"
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#DC2626] dark:hover:text-[#EF4444] shrink-0 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

              {/* Row 2: My Money Card + Top Up & Send & Claim Pills */}
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] px-3 py-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981]">
                    <Wallet className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                      My Balance
                    </div>
                    <div className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8] truncate">
                      {formatGHS(user.balance || 0)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href="/dashboard/billing/top-up"
                    className="inline-flex items-center gap-1 rounded-full bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-2.5 py-2 text-[11px] font-semibold text-white dark:text-[#0D1117] shrink-0 whitespace-nowrap transition-colors"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Top Up</span>
                  </Link>
                  <Link
                    href="/dashboard/billing/send-claim"
                    className="inline-flex items-center gap-1 rounded-full bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-400 px-2.5 py-2 text-[11px] font-semibold text-white shrink-0 whitespace-nowrap transition-colors"
                  >
                    <span>Send &amp; Claim</span>
                  </Link>
                </div>
              </div>
            </div>

            {offlineNotice && (
              <div className="flex items-start gap-3 rounded-2xl border border-[#D97706]/35 bg-[#FEF3C7] px-4 py-3 text-xs text-[#92400E] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/10 dark:text-[#FBBF24]">
                <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Data Plans Paused Right Now</p>
                  <p className="mt-0.5 opacity-90">{offlineNotice}</p>
                </div>
              </div>
            )}
            {children}
          </div>

          {/* Global Bottom Footer */}
          <footer className="mt-10 border-t border-[#E6E1D8] dark:border-[#2A3441] pt-4 text-xs text-[#5A6270] dark:text-[#98A2B3] w-full max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <span>NimohDollar © {new Date().getFullYear()} · All Rights Reserved</span>
                <span>·</span>
                <Link href="/about" target="_blank" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors">
                  About Us
                </Link>
                <span>·</span>
                <Link href="/faq" target="_blank" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors">
                  FAQs
                </Link>
                <span>·</span>
                <Link href="/reviews" target="_blank" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors">
                  Reviews
                </Link>
                <span>·</span>
                <Link href="/terms" target="_blank" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors">
                  Terms
                </Link>
                <span>·</span>
                <Link href="/refund-policy" target="_blank" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors">
                  Refunds
                </Link>
                <span>·</span>
                <Link href="/privacy" target="_blank" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981] transition-colors">
                  Privacy
                </Link>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <span>
                  Powered by <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">NimohDollar</span>
                </span>
                <span>·</span>
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
                  <span>Network: Online</span>
                </div>
              </div>
            </div>
          </footer>
        </main>
      </div>

      {/* ── MOBILE BOTTOM NAVIGATION BAR ──────────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FFFFFF]/95 dark:bg-[#151B23]/95 backdrop-blur-xl border-t border-[#E6E1D8] dark:border-[#2A3441] px-1 pt-1.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] flex items-center justify-around">
        {BOTTOM_NAV_ITEMS.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center py-0.5 px-1 rounded-xl transition-colors min-w-[52px] text-center",
                isActive
                  ? "text-[#0B6E4F] dark:text-[#10B981]"
                  : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
              )}
            >
              <div
                className={cn(
                  "p-1 rounded-xl transition-colors",
                  isActive && "bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981]"
                )}
              >
                <Icon className="h-5 w-5" />
              </div>
              <span
                className={cn(
                  "text-[10px] mt-0.5 tracking-tight leading-none truncate max-w-[62px]",
                  isActive ? "font-semibold text-[#0B6E4F] dark:text-[#10B981]" : "font-medium"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>

      {/* Floating System Support Chat Bubble */}
      <SystemChatWidget user={user} />

      {/* Interactive Page-by-Page Walkthrough Tour */}
      <UserWalkthrough userName={user.name} />

      {/* Install App Prompt & Guide (auto-hides if already installed) */}
      <InstallAppPopup />
    </div>
  );
}

export { BundlePortalShell as CommonTechShell };
export type { BundlePortalShellProps as CommonTechShellProps };
