"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  SendHorizontal,
  ShoppingCart,
  Package,
  AlertCircle,
  Wallet,
  Users,
  Store,
  ShieldCheck,
  UserCircle,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatGHS, type AuthUser } from "@/lib/types";
import { useToast } from "@/components/toast";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  matchExact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Home", href: "/agent", icon: LayoutDashboard, matchExact: true },
  { label: "Buy Now", href: "/dashboard/buy-now", icon: ShoppingCart },
  { label: "Send to Many", href: "/dashboard/send", icon: SendHorizontal },
  { label: "Orders", href: "/dashboard/orders", icon: Package },
  { label: "Issues", href: "/dashboard/not-received", icon: AlertCircle },
  { label: "My Money", href: "/dashboard/billing", icon: Wallet },
  { label: "Subagent", href: "/dashboard/affiliate", icon: Users },
  { label: "My Storefront", href: "/dashboard/storefront", icon: Store },
  { label: "Check MTN", href: "/dashboard/mtn-verification", icon: ShieldCheck },
  { label: "Profile", href: "/dashboard/profile", icon: UserCircle },
];

export function AgentShell({
  user: initialUser,
  children,
}: {
  user: AuthUser | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast } = useToast();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(initialUser);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  // Close drawer on route change
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Public auth & recruitment routes (including subdomain-rewritten /:code URLs)
  // render cleanly without the dashboard shell; /agent and /dashboard/* stay inside AgentShell.
  const isAuthOrRecruitmentRoute =
    !user ||
    pathname === "/agent/login" ||
    pathname === "/agent/register" ||
    (pathname !== "/agent" && !pathname.startsWith("/dashboard"));

  if (isAuthOrRecruitmentRoute) {
    return <>{children}</>;
  }

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setDrawerOpen(false);
      toast("Signed out of Sub-Agent Hub", "info");
      window.location.assign("/agent/login?logged_out=1");
    } catch {
      toast("Failed to sign out. Please try again.", "error");
      setSigningOut(false);
    }
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  const isNavActive = (item: NavItem) => {
    if (item.matchExact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#14181F] dark:bg-[#0D1117] dark:text-[#F4F6F8] flex flex-col">
      {/* Top NimohDollar Partner Header */}
      <header className="sticky top-0 z-40 border-b border-[#E6E1D8] bg-white/95 backdrop-blur-md dark:border-[#2A3441] dark:bg-[#151B23]/95">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-4">
            {/* Left: Mobile Menu + Partner Brand */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-[#E6E1D8] bg-[#F2EFE9] text-[#0B6E4F] hover:bg-[#E6E1D8] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#10B981] dark:hover:bg-[#2A3441] transition-colors cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              <Link href="/agent" className="flex items-center gap-2 group min-w-0">
                <div className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] group-hover:scale-[1.03] transition-transform">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="leading-tight min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-sm sm:text-base font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8] truncate">
                      NimohDollar
                    </span>
                    <span className="hidden sm:inline-flex items-center rounded-full bg-[#0B6E4F]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B6E4F] dark:bg-[#10B981]/20 dark:text-[#10B981]">
                      Partner
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3] truncate">
                    Partner Hub
                  </p>
                </div>
              </Link>
            </div>

            {/* Right: Balance + User Badge + Theme Toggle + Log Out */}
            <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
              {user && (
                <Link
                  href="/dashboard/billing"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E1D8] bg-[#F2EFE9] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold text-[#14181F] hover:bg-[#E6E1D8] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:hover:bg-[#2A3441] transition-colors"
                >
                  <Wallet className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
                  <span className="font-mono tabular-nums">{formatGHS(user.balance)}</span>
                </Link>
              )}

              {user && (
                <div className="hidden md:flex items-center gap-2 rounded-full border border-[#E6E1D8] bg-[#FAF9F6] px-2.5 py-1 dark:border-[#2A3441] dark:bg-[#1D2530]">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#0B6E4F] dark:bg-[#10B981] text-[11px] font-bold text-white dark:text-[#0D1117] uppercase">
                    {(user.name || user.username || "A").slice(0, 1)}
                  </span>
                  <div className="flex items-center gap-1.5 pr-1">
                    <span className="max-w-[120px] truncate text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      {user.name || user.username}
                    </span>
                    <span className="rounded-full bg-[#0B6E4F]/10 px-2 py-0.5 text-[10px] font-bold text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                      Agent
                    </span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E1D8] bg-white text-[#5A6270] hover:border-[#0B6E4F] hover:text-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3] dark:hover:border-[#10B981] dark:hover:text-[#10B981] transition-colors cursor-pointer"
              >
                {mounted ? (
                  resolvedTheme === "dark" ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )
                ) : (
                  <Sun className="h-4 w-4 opacity-50" />
                )}
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                aria-label="Log out"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#E6E1D8] bg-white px-2.5 sm:px-3 text-xs font-semibold text-[#14181F] hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-300 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{signingOut ? "Logging out..." : "Log Out"}</span>
              </button>
            </div>
          </div>

          {/* Partner Pill Navigation Bar (Desktop) */}
          <nav
            aria-label="NimohDollar Partner navigation"
            className="hidden lg:flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-3 pt-0.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isNavActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all",
                    active
                      ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                      : "text-[#5A6270] hover:bg-[#F2EFE9] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl border-r border-[#E6E1D8] dark:bg-[#151B23] dark:border-[#2A3441]">
            <div className="flex h-16 items-center justify-between px-4 border-b border-[#E6E1D8] dark:border-[#2A3441]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117]">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <p className="font-display text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    NimohDollar Partner
                  </p>
                  <p className="text-[10px] font-medium text-[#5A6270] dark:text-[#98A2B3]">
                    Partner Home
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#5A6270] hover:bg-[#F2EFE9] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {user && (
              <div className="mx-3 mt-3 rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-3 dark:border-[#2A3441] dark:bg-[#1D2530]">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">
                      {user.name || user.username}
                    </p>
                    <p className="truncate text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                      {user.email}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#0B6E4F]/10 px-2 py-0.5 text-[10px] font-bold text-[#0B6E4F] dark:bg-[#10B981]/20 dark:text-[#10B981]">
                    Agent
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-[#E6E1D8] pt-2 dark:border-[#2A3441]">
                  <span className="text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3]">
                    Wallet Balance
                  </span>
                  <span className="font-mono text-xs font-bold text-[#0B6E4F] dark:text-[#10B981] tabular-nums">
                    {formatGHS(user.balance)}
                  </span>
                </div>
              </div>
            )}

            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isNavActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                        : "text-[#14181F] hover:bg-[#F2EFE9] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530]"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    <ChevronRight
                      className={cn(
                        "h-3.5 w-3.5",
                        active ? "opacity-80" : "opacity-30"
                      )}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="border-t border-[#E6E1D8] p-3 dark:border-[#2A3441]">
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E6E1D8] bg-[#FAF9F6] px-3 py-2.5 text-xs font-semibold text-[#14181F] hover:border-red-300 hover:bg-red-50 hover:text-red-700 dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:hover:border-red-500/40 dark:hover:bg-red-500/10 dark:hover:text-red-300 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>{signingOut ? "Logging out..." : "Log Out"}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 py-4 pb-24 sm:px-6 sm:py-6 lg:px-8 lg:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Partner navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6E1D8] bg-white/95 backdrop-blur-md dark:border-[#2A3441] dark:bg-[#151B23]/95 lg:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {[
            { label: "Home", href: "/agent", icon: LayoutDashboard, matchExact: true },
            { label: "Buy", href: "/dashboard/buy-now", icon: ShoppingCart },
            { label: "Bulk", href: "/dashboard/send", icon: SendHorizontal },
            { label: "Orders", href: "/dashboard/orders", icon: Package },
            { label: "Subagent", href: "/dashboard/affiliate", icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition-colors",
                  active
                    ? "text-[#0B6E4F] dark:text-[#10B981]"
                    : "text-[#5A6270] dark:text-[#98A2B3]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Subtle Partner Footer */}
      <footer className="hidden lg:block border-t border-[#E6E1D8] bg-white/80 py-4 dark:border-[#2A3441] dark:bg-[#151B23]/80">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#0B6E4F] dark:text-[#10B981]">
              NimohDollar Partner
            </span>
            <span>·</span>
            <span>Simple Data &amp; Airtime</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/terms" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981]">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981]">
              Privacy
            </Link>
            <Link href="/refund-policy" className="hover:text-[#0B6E4F] dark:hover:text-[#10B981]">
              Refund Policy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
