"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Lock,
  LogOut,
  MessageCircle,
  Signal,
  Wallet,
  Plus,
  Menu,
  X,
  Send,
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  ArrowUpRight,
  ExternalLink,
  ChevronRight,
  ShoppingBag,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { useToast } from "@/components/toast";
import {
  ThemeToggle,
  AppSidebarNav,
  adminNav,
  userNav,
  resolveNavIcon,
  useNavBadges,
  isActive,
  type NavItem,
  type ExtraNavItem,
} from "@/components/app-nav";
import { formatGHS, canAccessDeveloperApi, type AuthUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { SystemChatWidget } from "@/components/chat/system-chat-widget";
import { UserWalkthrough, TourLauncherButton } from "@/components/onboarding/user-walkthrough";
import { NotificationCenter } from "@/components/notifications/notification-center";

/** Seconds elapsed since the last user interaction (mouse, key, scroll, touch). */
function useIdleSeconds() {
  const [idle, setIdle] = React.useState(0);
  React.useEffect(() => {
    let last = Date.now();
    const bump = () => {
      last = Date.now();
    };
    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    const timer = window.setInterval(
      () => setIdle(Math.floor((Date.now() - last) / 1000)),
      1000
    );
    return () => {
      events.forEach((e) => window.removeEventListener(e, bump));
      window.clearInterval(timer);
    };
  }, []);
  return idle;
}

function IdleIndicator({ idle }: { idle: number }) {
  const active = idle < 5;
  return (
    <div
      className="hidden h-7 shrink-0 items-center gap-1.5 rounded-full bg-[#F2EFE9] px-2.5 text-[11px] font-semibold text-[#5A6270] md:flex dark:bg-[#1D2530] dark:text-[#98A2B3]"
      title={active ? "You are active" : `Idle for ~${idle}s`}
    >
      <Signal
        className={cn(
          "h-3.5 w-3.5",
          active ? "text-[#0B6E4F] dark:text-[#10B981]" : "text-[#5A6270] dark:text-[#98A2B3]"
        )}
      />
      {active ? "Active" : `Idle ~${idle}s`}
    </div>
  );
}

/** Global announcement banner */
function AnnouncementBar({ text }: { text: string }) {
  return (
    <div
      className="banner-container relative z-30 overflow-hidden bg-gradient-to-r from-[#0B6E4F] via-[#0B6E4F] to-[#08563D] py-2 border-b border-[#08563D]/40"
      role="region"
      aria-label="Site Notice"
    >
      <div className="relative flex w-full overflow-hidden">
        <div className="animate-banner-slide py-0.5 text-xs sm:text-sm font-bold tracking-wide text-white">
          <span className="inline-flex items-center gap-2 px-6">
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] uppercase tracking-wider font-extrabold text-amber-200">
              Notice
            </span>
            <span>{text}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function Avatar({ user, className }: { user: AuthUser; className?: string }) {
  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-[#0B6E4F] dark:bg-[#10B981] text-[10px] font-bold text-white dark:text-[#0D1117]",
        className
      )}
    >
      {initials}
    </span>
  );
}

function RoleBadge({ role, className }: { role: string; className?: string }) {
  const label = role.charAt(0) + role.slice(1).toLowerCase();
  return (
    <span
      className={cn(
        "shrink-0 rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#0B6E4F] dark:text-[#10B981]",
        className
      )}
    >
      {label}
    </span>
  );
}

export function AppShell({
  user,
  children,
  admin,
  announcement,
  extraNavItems,
  supportWhatsapp,
  supportPhone,
  supportTelegram,
  supportEmail,
  footerText,
  allowedNavHrefs,
}: {
  user: AuthUser;
  children: React.ReactNode;
  admin?: boolean;
  announcement?: string | null;
  extraNavItems?: ExtraNavItem[];
  supportWhatsapp?: string;
  supportPhone?: string;
  supportTelegram?: string;
  supportEmail?: string;
  footerText?: string;
  allowedNavHrefs?: string[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const idle = useIdleSeconds();

  const [mobileDrawerOpen, setMobileDrawerOpen] = React.useState(false);
  const [balance, setBalance] = React.useState<number>(user.balance ?? 0);

  // Close mobile drawer on route change
  React.useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile drawer is open
  React.useEffect(() => {
    if (mobileDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileDrawerOpen]);

  const resolvedExtras: NavItem[] = (extraNavItems ?? []).map((item) => ({
    ...item,
    icon: resolveNavIcon(item.icon),
  }));

  let userItems: NavItem[] = [];
  if (!admin) {
    const buyNow = userNav.find((i) => i.href === "/dashboard/buy-now");
    const bulkOrder = userNav.find((i) => i.href === "/dashboard/send");
    const sentOrders = userNav.find((i) => i.href === "/dashboard/orders");
    const notReceived = userNav.find((i) => i.href === "/dashboard/not-received");
    const billing = userNav.find((i) => i.href === "/dashboard/billing");
    const mtn = userNav.find((i) => i.href === "/dashboard/mtn-verification");
    const api = userNav.find((i) => i.href === "/dashboard/api");
    const others = userNav.filter(
      (i) =>
        ![
          "/dashboard/buy-now",
          "/dashboard/send",
          "/dashboard/orders",
          "/dashboard/not-received",
          "/dashboard/billing",
          "/dashboard/mtn-verification",
          "/dashboard/api",
        ].includes(i.href)
    );

    userItems = [
      buyNow,
      bulkOrder,
      sentOrders,
      notReceived,
      billing,
      ...resolvedExtras,
      mtn,
      api,
      ...others,
    ].filter(Boolean) as NavItem[];
  }

  React.useEffect(() => {
    setBalance(user.balance ?? 0);
  }, [user.balance]);

  React.useEffect(() => {
    let isMounted = true;
    const refreshBalance = async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (res.ok) {
          const data = await res.json();
          if (isMounted && data.user && typeof data.user.balance === "number") {
            setBalance(data.user.balance);
          }
        }
      } catch {}
    };

    refreshBalance();

    const handleCustomUpdate = (e: Event) => {
      const customEvent = e as CustomEvent<{ balance?: number }>;
      if (customEvent.detail && typeof customEvent.detail.balance === "number") {
        setBalance(customEvent.detail.balance);
      } else {
        refreshBalance();
      }
    };

    window.addEventListener("balance-update", handleCustomUpdate);
    window.addEventListener("focus", refreshBalance);

    return () => {
      isMounted = false;
      window.removeEventListener("balance-update", handleCustomUpdate);
      window.removeEventListener("focus", refreshBalance);
    };
  }, [pathname]);

  let adminItems = adminNav;
  if (admin && user.role === "SECRETARY" && allowedNavHrefs && allowedNavHrefs.length > 0) {
    adminItems = adminNav.filter((i) => allowedNavHrefs.includes(i.href) || i.href === "/admin");
  }
  const isSecretaryRestricted = Boolean(
    admin &&
      user.role === "SECRETARY" &&
      allowedNavHrefs &&
      allowedNavHrefs.length > 0 &&
      pathname !== "/admin" &&
      !allowedNavHrefs.some((h) => pathname === h || pathname.startsWith(`${h}/`))
  );

  const items: NavItem[] = admin ? adminItems : userItems;
  const badges = useNavBadges(admin);

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    toast("Signed out", "info");
    router.push("/login");
    router.refresh();
  };

  const isStaffRole = user.role === "ADMIN" || user.role === "MANAGER" || user.role === "SECRETARY";

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] flex flex-col selection:bg-[#0B6E4F] selection:text-white">
      {announcement && <AnnouncementBar text={announcement} />}

      {/* Top Bar Header */}
      <header className="sticky top-0 z-40 border-b border-[#E6E1D8] bg-[#FFFFFF]/95 backdrop-blur-2xl dark:border-[#2A3441] dark:bg-[#151B23]/95">
        <div className="mx-auto flex h-14 w-full max-w-[1536px] items-center justify-between px-3 sm:px-6">
          <div className="flex items-center gap-3">
            {/* Mobile Drawer Trigger Button */}
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <BrandLogo href={admin ? "/admin" : "/dashboard/buy-now"} size="sm" />

            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-[#E6E1D8] dark:border-[#2A3441]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0B6E4F]/25 bg-[#0B6E4F]/10 px-2.5 py-1 text-[10px] font-bold tracking-tight text-[#0B6E4F] dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#10B981]">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0B6E4F] dark:bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
                </span>
                Fast Delivery · Online
              </span>
            </div>

            <IdleIndicator idle={idle} />
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Mobile Compact Balance */}
            {!admin && (
              <Link
                href="/dashboard/billing"
                className="flex sm:hidden items-center gap-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] px-2.5 py-1 text-xs font-bold text-[#14181F] dark:text-[#F4F6F8] shrink-0 whitespace-nowrap"
                title="My Money"
              >
                <div className="flex h-4 w-4 items-center justify-center rounded-full bg-[#0B6E4F]/15 dark:bg-[#10B981]/20 text-[#0B6E4F] dark:text-[#10B981]">
                  <Wallet className="h-2.5 w-2.5" />
                </div>
                <span className="font-mono">{formatGHS(balance)}</span>
              </Link>
            )}

            {/* Desktop Available Balance & + Add Money (User Dashboard) */}
            {!admin && (
              <div className="hidden sm:flex items-center gap-1.5 sm:gap-2 rounded-full border border-[#E6E1D8] bg-[#F2EFE9] p-1 text-xs dark:border-[#2A3441] dark:bg-[#1D2530]">
                <Link
                  href="/dashboard/billing"
                  className="flex items-center gap-2 whitespace-nowrap rounded-full px-2.5 py-1 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                  title="My Money"
                >
                  <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0B6E4F]/15 dark:bg-[#10B981]/20 text-[#0B6E4F] dark:text-[#10B981]">
                    <Wallet className="h-3 w-3" />
                  </div>
                  <span className="font-mono font-bold tabular-nums text-[#14181F] dark:text-[#F4F6F8] text-xs sm:text-sm">
                    {formatGHS(balance)}
                  </span>
                </Link>
                <Link
                  href="/dashboard/billing"
                  className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-3 py-1.5 text-[11px] font-bold text-white dark:text-[#0D1117] transition active:scale-95"
                  title="Add Money"
                >
                  <Plus className="h-3 w-3 stroke-[3]" />
                  <span>Add Money</span>
                </Link>
              </div>
            )}

            {/* Portal Switcher (My Account <-> Admin) */}
            {isStaffRole && (
              <Link
                href={admin ? "/dashboard/buy-now" : "/admin"}
                className="hidden sm:flex h-8 shrink-0 items-center gap-1.5 rounded-xl border border-[#0B6E4F]/30 bg-[#0B6E4F]/10 px-3 text-[11px] font-bold text-[#0B6E4F] transition hover:bg-[#0B6E4F]/20 dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#10B981] dark:hover:bg-[#10B981]/25"
                title={admin ? "Go to User View" : "Go to Admin"}
              >
                <span>{admin ? "User View" : "Admin"}</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
            )}

            {/* Notification Center */}
            <NotificationCenter
              user={user}
              admin={admin}
              announcement={announcement}
            />

            <div className="hidden sm:flex items-center gap-1.5">
              <ThemeToggle />
              {!admin && <TourLauncherButton />}
            </div>

            {/* User Profile Pill & Log Out */}
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#E6E1D8] bg-[#F2EFE9] p-1 dark:border-[#2A3441] dark:bg-[#1D2530]">
              <Link
                href={admin ? "/admin/settings" : "/dashboard/profile"}
                title={admin ? "Settings" : "My Profile"}
                className="flex items-center gap-2 pl-1 pr-2 py-0.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
              >
                <Avatar user={user} className="h-6 w-6" />
                <span className="max-w-[120px] truncate text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  {user.name}
                </span>
                <RoleBadge role={user.role} />
              </Link>

              <button
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#5A6270] hover:bg-red-50 hover:text-red-600 dark:text-[#98A2B3] dark:hover:bg-red-500/10 dark:hover:text-red-400 transition-colors cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Workspace Layout with Sidebar Rail */}
      <div className="mx-auto flex w-full max-w-[1536px] flex-1">
        {/* Desktop Left Sidebar Rail */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#E6E1D8] bg-[#FFFFFF] dark:border-[#2A3441] dark:bg-[#151B23] px-4 py-5 sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto no-scrollbar justify-between">
          <div className="space-y-6">
            {/* Quick Portal Switcher Tile */}
            {isStaffRole && (
              <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-3">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-[#5A6270] dark:text-[#98A2B3]">Current View</span>
                  <span className="rounded-full bg-[#0B6E4F]/15 dark:bg-[#10B981]/20 px-2 py-0.5 text-[9px] font-bold uppercase text-[#0B6E4F] dark:text-[#10B981]">
                    {admin ? "Admin" : "User"}
                  </span>
                </div>
                <Link
                  href={admin ? "/dashboard/buy-now" : "/admin"}
                  className="mt-2.5 flex items-center justify-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-3 py-1.5 text-xs font-bold text-white dark:text-[#0D1117] transition-colors"
                >
                  <span>Switch to {admin ? "User View" : "Admin"}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {/* Categorized Navigation */}
            <AppSidebarNav items={items} admin={admin} />
          </div>

          {/* Sidebar Footer Support Card */}
          <div className="pt-6 border-t border-[#E6E1D8] dark:border-[#2A3441] space-y-2 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-[#14181F] dark:text-[#F4F6F8]">NimohDollar</span>
              <span className="text-[10px] text-[#0B6E4F] dark:text-[#10B981] font-bold">v2.4</span>
            </div>
            {supportPhone && <p className="truncate">📞 {supportPhone}</p>}
            {supportTelegram && <p className="truncate">✈️ {supportTelegram}</p>}
            <div className="pt-2 border-t border-[#E6E1D8]/60 dark:border-[#2A3441]/60">
              <span className="inline-flex items-center gap-1 text-[10px] text-[#5A6270] dark:text-[#98A2B3]">
                <span>Powered by</span>
                <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                  NimohDollar
                </span>
              </span>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 pb-28 sm:pb-20 flex flex-col justify-between">
          <div>
            {isSecretaryRestricted ? (
              <div className="mx-auto my-16 max-w-md rounded-2xl border border-[#D97706]/30 bg-[#FEF3C7] p-8 text-center dark:border-[#F59E0B]/20 dark:bg-[#F59E0B]/10">
                <Lock className="mx-auto h-10 w-10 text-[#D97706] dark:text-[#F59E0B]" />
                <h2 className="mt-3 text-base font-bold text-[#92400E] dark:text-[#FBBF24]">
                  No Access
                </h2>
                <p className="mt-1 text-xs text-[#92400E]/90 dark:text-[#FBBF24]/90">
                  You don&apos;t have permission to view this page. Ask an admin if you need access.
                </p>
                <Link
                  href="/admin"
                  className="mt-5 inline-flex items-center rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-4 py-2 text-xs font-semibold text-white dark:text-[#0D1117] transition"
                >
                  Back to Admin Home
                </Link>
              </div>
            ) : (
              children
            )}
          </div>

          {/* Desktop/Tablet Global Bottom Footer */}
          <footer className="mt-12 border-t border-[#E6E1D8] dark:border-[#2A3441] pt-5 text-xs text-[#5A6270] dark:text-[#98A2B3]">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                <p>{footerText || "NimohDollar © 2026 · All Rights Reserved"}</p>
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
              <span className="inline-flex items-center gap-1.5 text-[#5A6270] dark:text-[#98A2B3] font-medium">
                <span>Powered by</span>
                <span className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  NimohDollar
                </span>
              </span>
            </div>
          </footer>
        </main>
      </div>

      {/* Mobile Off-Canvas Slide Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
          />

          <div className="fixed inset-y-0 left-0 w-80 max-w-[85vw] bg-[#FFFFFF] dark:bg-[#151B23] flex flex-col justify-between p-5 overflow-y-auto border-r border-[#E6E1D8] dark:border-[#2A3441] animate-in slide-in-from-left duration-200">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[#E6E1D8] pb-4 dark:border-[#2A3441]">
                <BrandLogo href={admin ? "/admin" : "/dashboard/buy-now"} size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="rounded-xl p-1.5 text-[#5A6270] hover:bg-[#F2EFE9] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* User Profile Card */}
              <div className="rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-3.5 dark:border-[#2A3441] dark:bg-[#1D2530] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <Avatar user={user} className="h-8 w-8" />
                    <div className="min-w-0">
                      <p className="font-bold text-xs truncate text-[#14181F] dark:text-[#F4F6F8]">
                        {user.name}
                      </p>
                      <RoleBadge role={user.role} />
                    </div>
                  </div>
                  <ThemeToggle />
                </div>

                {!admin && (
                  <div className="flex items-center justify-between border-t border-[#E6E1D8] pt-2.5 dark:border-[#2A3441]">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-[#5A6270] dark:text-[#98A2B3]">My Balance</span>
                      <p className="text-sm font-black text-[#14181F] dark:text-[#F4F6F8] tabular-nums">
                        {formatGHS(balance)}
                      </p>
                    </div>
                    <Link
                      href="/dashboard/billing"
                      onClick={() => setMobileDrawerOpen(false)}
                      className="rounded-full bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-3 py-1.5 text-xs font-bold text-white dark:text-[#0D1117]"
                    >
                      + Add Money
                    </Link>
                  </div>
                )}
              </div>

              {/* Portal Switcher Pill (if staff) */}
              {isStaffRole && (
                <Link
                  href={admin ? "/dashboard/buy-now" : "/admin"}
                  onClick={() => setMobileDrawerOpen(false)}
                  className="flex items-center justify-between rounded-xl border border-[#0B6E4F]/30 bg-[#0B6E4F]/10 px-3 py-2 text-xs font-bold text-[#0B6E4F] dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#10B981]"
                >
                  <span>Switch to {admin ? "User View" : "Admin"}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}

              {/* Categorized Links */}
              <AppSidebarNav items={items} admin={admin} onNavigate={() => setMobileDrawerOpen(false)} />
            </div>

            {/* Drawer Signout Button & Branding */}
            <div className="pt-4 border-t border-[#E6E1D8] dark:border-[#2A3441] mt-6 space-y-3">
              <button
                onClick={onLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-red-600 hover:bg-red-100 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400 transition cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Log Out
              </button>
              <div className="text-center">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                  <span>Powered by</span>
                  <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                    NimohDollar
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Quick Action Navigation Dock */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-[#FFFFFF]/95 border-t border-[#E6E1D8] px-4 py-2 backdrop-blur-xl dark:bg-[#151B23]/95 dark:border-[#2A3441] lg:hidden">
        <div className="flex items-center justify-around">
          <Link
            href={admin ? "/admin" : "/dashboard/buy-now"}
            className={cn(
              "flex flex-col items-center gap-1 py-1 text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981]",
              isActive(pathname, admin ? "/admin" : "/dashboard/buy-now") && "text-[#0B6E4F] dark:text-[#10B981] font-bold"
            )}
          >
            {admin ? <LayoutDashboard className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
            <span className="text-[10px]">{admin ? "Home" : "Buy Data"}</span>
          </Link>

          {!admin && (
            <Link
              href="/dashboard/send"
              className={cn(
                "flex flex-col items-center gap-1 py-1 text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981]",
                isActive(pathname, "/dashboard/send") && "text-[#0B6E4F] dark:text-[#10B981] font-bold"
              )}
            >
              <Send className="h-4 w-4" />
              <span className="text-[10px]">Send Many</span>
            </Link>
          )}

          <Link
            href={admin ? "/admin/orders" : "/dashboard/orders"}
            className={cn(
              "flex flex-col items-center gap-1 py-1 text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981] relative",
              isActive(pathname, admin ? "/admin/orders" : "/dashboard/orders") && "text-[#0B6E4F] dark:text-[#10B981] font-bold"
            )}
          >
            <ClipboardList className="h-4 w-4" />
            <span className="text-[10px]">Orders</span>
            {badges[admin ? "/admin/orders" : "/dashboard/orders"]?.count > 0 && (
              <span className="absolute top-0 right-2 h-2 w-2 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
            )}
          </Link>

          <Link
            href={admin ? "/admin/wallets" : "/dashboard/billing"}
            className={cn(
              "flex flex-col items-center gap-1 py-1 text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981]",
              isActive(pathname, admin ? "/admin/wallets" : "/dashboard/billing") && "text-[#0B6E4F] dark:text-[#10B981] font-bold"
            )}
          >
            <Wallet className="h-4 w-4" />
            <span className="text-[10px]">{admin ? "Wallets" : "My Money"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="flex flex-col items-center gap-1 py-1 text-[#5A6270] dark:text-[#98A2B3] hover:text-[#0B6E4F] dark:hover:text-[#10B981]"
          >
            <Menu className="h-4 w-4" />
            <span className="text-[10px]">Menu</span>
          </button>
        </div>
      </div>

      <SystemChatWidget user={user} />
      {!admin && <UserWalkthrough userName={user.name} />}
    </div>
  );
}
