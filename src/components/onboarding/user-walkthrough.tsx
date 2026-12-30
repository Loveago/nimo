"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Wallet,
  Send,
  ClipboardList,
  CheckCircle2,
  MessageCircle,
  X,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  HelpCircle,
  ArrowRight,
  Check,
  Zap,
  LayoutDashboard,
  Store,
  Share2,
  RotateCcw,
  ShoppingBag,
  Navigation,
  SkipForward,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface TourStep {
  id: string;
  badge: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  iconBg: string;
  description: string;
  tip: string;
  targetHref: string;
  pageLabel: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: "dashboard",
    badge: "Step 1 of 8 • Home",
    title: "Your NimohDollar Home",
    icon: LayoutDashboard,
    iconColor: "text-[#0B6E4F] dark:text-[#10B981]",
    iconBg: "bg-[#0B6E4F]/10 dark:bg-[#10B981]/15",
    description:
      "See your money balance, recent orders, and how your data sales are going in one simple view.",
    tip: "Click Next and we'll take you right to each page so you can look around.",
    targetHref: "/dashboard",
    pageLabel: "/dashboard",
  },
  {
    id: "wallet",
    badge: "Step 2 of 8 • Add Money",
    title: "Fund Your Wallet & Top Up",
    icon: Wallet,
    iconColor: "text-teal-600 dark:text-teal-400",
    iconBg: "bg-teal-500/10 dark:bg-teal-500/20",
    description:
      "This is where you deposit funds via Mobile Money (MoMo) or Card before placing orders. Your balance updates in real time once confirmed.",
    tip: "Main wallet balance is reserved for purchasing data bundles and cannot be withdrawn.",
    targetHref: "/dashboard/billing",
    pageLabel: "/dashboard/billing",
  },
  {
    id: "buy-now",
    badge: "Step 3 of 8 • Quick Buy",
    title: "Buy Data Bundles Instantly",
    icon: ShoppingBag,
    iconColor: "text-indigo-600 dark:text-indigo-400",
    iconBg: "bg-indigo-500/10 dark:bg-indigo-500/20",
    description:
      "Use Buy Now for fast single data bundle orders. Pick a carrier (MTN, Telecel, or AT), choose your package, enter the recipient number, and send.",
    tip: "Great for quick individual top-ups directly from your main balance.",
    targetHref: "/dashboard/buy-now",
    pageLabel: "/dashboard/buy-now",
  },
  {
    id: "send",
    badge: "Step 4 of 8 • Bulk Order",
    title: "Place Bulk Data Orders",
    icon: Send,
    iconColor: "text-violet-600 dark:text-violet-400",
    iconBg: "bg-violet-500/10 dark:bg-violet-500/20",
    description:
      "Paste multiple phone numbers with GB (e.g. 0244123456 5gb) or upload an Excel/CSV sheet. We automatically validate and clean every number for you.",
    tip: "Perfect for resellers dispatching dozens or hundreds of orders in one click.",
    targetHref: "/dashboard/send",
    pageLabel: "/dashboard/send",
  },
  {
    id: "orders",
    badge: "Step 5 of 8 • Order History",
    title: "Track Orders in Real-Time",
    icon: ClipboardList,
    iconColor: "text-indigo-600 dark:text-indigo-400",
    iconBg: "bg-indigo-500/10 dark:bg-indigo-500/20",
    description:
      "Monitor pending, processing, and completed orders live. Filter by date or carrier, search any phone number, download receipts, and retry failed dispatches.",
    tip: "Statuses refresh automatically without needing to reload the page.",
    targetHref: "/dashboard/orders",
    pageLabel: "/dashboard/orders",
  },
  {
    id: "storefront",
    badge: "Step 6 of 8 • Storefront",
    title: "Your Branded Storefront",
    icon: Store,
    iconColor: "text-teal-600 dark:text-teal-400",
    iconBg: "bg-teal-500/10 dark:bg-teal-500/20",
    description:
      "Launch and share your own storefront link so customers buy bundles under your brand. All storefront profits go into your withdrawable Storefront Wallet.",
    tip: "Set your custom selling prices and withdraw storefront earnings straight to MoMo.",
    targetHref: "/dashboard/storefront",
    pageLabel: "/dashboard/storefront",
  },
  {
    id: "affiliate",
    badge: "Step 7 of 8 • 3-Level Network",
    title: "Affiliate Network & Wallet",
    icon: Share2,
    iconColor: "text-indigo-600 dark:text-indigo-400",
    iconBg: "bg-indigo-500/10 dark:bg-indigo-500/20",
    description:
      "Refer sub-agents and earn cascading commissions up to 3 levels deep. From your separate Affiliate Wallet, withdraw to MoMo or transfer to your Storefront or Main Wallet.",
    tip: "Only Affiliate and Storefront balances are withdrawable.",
    targetHref: "/dashboard/affiliate",
    pageLabel: "/dashboard/affiliate",
  },
  {
    id: "support",
    badge: "Step 8 of 8 • Reports & Help",
    title: "Order Reports & 24/7 Support",
    icon: MessageCircle,
    iconColor: "text-emerald-600 dark:text-emerald-400",
    iconBg: "bg-emerald-500/10 dark:bg-emerald-500/20",
    description:
      "If a customer didn't receive a bundle, submit a delivery inquiry here. Need quick help anytime? Use the chat widget in the bottom-right corner.",
    tip: "Click the Tour button in the top navigation bar anytime to replay this interactive walkthrough.",
    targetHref: "/dashboard/not-received",
    pageLabel: "/dashboard/not-received",
  },
];

const STORAGE_KEY = "nimo_user_walkthrough_completed_v2";

export function UserWalkthrough({ userName }: { userName?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"welcome" | "tour" | "completed">("welcome");
  const [currentStep, setCurrentStep] = React.useState(0);

  // Navigate the user to the step's live page whenever the step changes during tour mode
  const goToStep = React.useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, TOUR_STEPS.length - 1));
      setCurrentStep(clamped);
      const target = TOUR_STEPS[clamped].targetHref;
      if (pathname !== target) {
        router.push(target);
      }
    },
    [pathname, router]
  );

  // Check if first-time visitor on mount
  React.useEffect(() => {
    try {
      const completed = localStorage.getItem(STORAGE_KEY);
      if (!completed) {
        const timer = setTimeout(() => {
          setMode("welcome");
          setIsOpen(true);
        }, 800);
        return () => clearTimeout(timer);
      }
    } catch {
      // localStorage disabled or unavailable
    }
  }, []);

  // Listen for custom trigger event (e.g. from header "Tour" button)
  React.useEffect(() => {
    const handleOpen = () => {
      setMode("tour");
      setIsOpen(true);
      goToStep(0);
    };

    window.addEventListener("open-user-walkthrough", handleOpen);
    return () => window.removeEventListener("open-user-walkthrough", handleOpen);
  }, [goToStep]);

  const handleClose = React.useCallback(() => {
    setIsOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {}
  }, []);

  const handleStartTour = () => {
    setMode("tour");
    goToStep(0);
  };

  const handleNext = React.useCallback(() => {
    if (currentStep < TOUR_STEPS.length - 1) {
      goToStep(currentStep + 1);
    } else {
      setMode("completed");
    }
  }, [currentStep, goToStep]);

  const handlePrev = React.useCallback(() => {
    if (currentStep > 0) {
      goToStep(currentStep - 1);
    }
  }, [currentStep, goToStep]);

  const handleFinish = (targetHref?: string) => {
    handleClose();
    if (targetHref && pathname !== targetHref) {
      router.push(targetHref);
    }
  };

  // Keyboard navigation
  React.useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      } else if (mode === "tour") {
        if (e.key === "ArrowRight") {
          handleNext();
        } else if (e.key === "ArrowLeft") {
          handlePrev();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, mode, handleClose, handleNext, handlePrev]);

  if (!isOpen) return null;

  const step = TOUR_STEPS[currentStep];
  const StepIcon = step?.icon;
  const progressPercent = ((currentStep + 1) / TOUR_STEPS.length) * 100;

  // ── MODE 2: FLOATING INTERACTIVE TOUR (non-blocking so user sees the live page!) ──
  if (mode === "tour" && step) {
    return (
      <div
        className="fixed bottom-20 right-3 left-3 sm:left-auto sm:bottom-6 sm:right-6 z-50 sm:w-[400px] max-h-[75vh] overflow-y-auto animate-in fade-in slide-in-from-bottom-4 duration-200"
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-heading"
      >
        <div className="overflow-hidden rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF]/95 backdrop-blur-md shadow-xl dark:border-[#2A3441] dark:bg-[#151B23]/95 dark:text-[#F4F6F8]">
          {/* Progress Bar */}
          <div className="relative h-1.5 w-full bg-[#F2EFE9] dark:bg-[#1D2530]">
            <div
              className="h-full bg-[#0B6E4F] dark:bg-[#10B981] transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div className="p-4 sm:p-5 space-y-3 sm:space-y-4">
            {/* Top row: Step badge + live page pill + Skip */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-[#10B981] truncate">
                  {step.badge}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-semibold text-[#5A6270] hover:bg-[#F2EFE9] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8] cursor-pointer transition-colors"
              >
                <SkipForward className="h-3 w-3" />
                <span>Skip Tour</span>
              </button>
            </div>

            {/* Live Page Indicator */}
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E1D8] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-medium text-[#5A6270] dark:border-[#2A3441] dark:bg-[#1D2530] dark:text-[#98A2B3]">
              <Navigation className="h-3 w-3 text-[#0B6E4F] dark:text-[#10B981]" />
              <span>Now showing:</span>
              <code className="font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                {step.pageLabel}
              </code>
            </div>

            {/* Icon + Title + Description */}
            <div className="flex items-start gap-3.5">
              <div
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
                  step.iconBg,
                  step.iconColor
                )}
              >
                <StepIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 id="tour-heading" className="font-display text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5A6270] dark:text-[#98A2B3]">
                  {step.description}
                </p>
              </div>
            </div>

            {/* Tip */}
            <div className="rounded-xl border border-[#0B6E4F]/15 bg-[#0B6E4F]/5 px-3 py-2 text-[11px] text-[#14181F] dark:border-[#10B981]/20 dark:bg-[#10B981]/10 dark:text-[#F4F6F8]">
              {step.tip}
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={handlePrev}
                disabled={currentStep === 0}
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer",
                  currentStep === 0
                    ? "opacity-30 cursor-not-allowed text-[#5A6270]"
                    : "text-[#5A6270] hover:bg-[#F2EFE9] dark:text-[#98A2B3] dark:hover:bg-[#1D2530]"
                )}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>

              {/* Step dots */}
              <div className="flex items-center gap-1">
                {TOUR_STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToStep(idx)}
                    aria-label={`Go to step ${idx + 1}: ${s.title}`}
                    className={cn(
                      "h-1.5 rounded-full transition-all cursor-pointer",
                      idx === currentStep
                        ? "w-5 bg-[#0B6E4F] dark:bg-[#10B981]"
                        : "w-1.5 bg-[#E6E1D8] hover:bg-[#5A6270]/40 dark:bg-[#2A3441] dark:hover:bg-[#98A2B3]/40"
                    )}
                  />
                ))}
              </div>

              <Button
                onClick={handleNext}
                className="h-8 gap-1 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-3.5 text-xs font-semibold text-white dark:text-[#0D1117] cursor-pointer"
              >
                <span>{currentStep === TOUR_STEPS.length - 1 ? "Finish" : "Next"}</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── MODE 1 (WELCOME) & MODE 3 (COMPLETED) — Centered Dialog ──
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div
        className="absolute inset-0 bg-slate-950/65 backdrop-blur-xs transition-opacity"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div
        className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#E6E1D8] bg-[#FFFFFF] shadow-xl transition-all duration-300 dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-heading"
      >
        <div className="h-1 w-full bg-[#0B6E4F] dark:bg-[#10B981]" />

        {/* ── MODE 1: WELCOME SCREEN ── */}
        {mode === "welcome" && (
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117]">
                <Sparkles className="h-5 w-5" />
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Skip welcome guide"
                className="rounded-xl p-1.5 text-[#5A6270] hover:bg-[#F2EFE9] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 px-3 py-1 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                <Zap className="h-3.5 w-3.5" /> Welcome to NimohDollar
              </div>
              <h2 id="tour-heading" className="font-display mt-2.5 text-2xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                {userName ? `Welcome, ${userName}` : "Welcome to NimohDollar"}
              </h2>
              <p className="mt-2 text-sm text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
                Take a quick tour — we&apos;ll show you how to add money, buy data, send to many people, run your own shop, and earn by inviting friends.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 py-1 text-xs">
              <div className="flex items-center gap-2 rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-2.5 dark:border-[#2A3441] dark:bg-[#1D2530]">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                  <Wallet className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">Fast Add Money</div>
                  <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">MoMo &amp; Card</div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-2.5 dark:border-[#2A3441] dark:bg-[#1D2530]">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                  <Send className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">Buy &amp; Send Many</div>
                  <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">MTN, Telecel, AT</div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-2.5 dark:border-[#2A3441] dark:bg-[#1D2530]">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#D97706]/10 text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]">
                  <Store className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">My Storefront</div>
                  <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Sell with your name</div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-2.5 dark:border-[#2A3441] dark:bg-[#1D2530]">
                <div className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                  <Share2 className="h-4 w-4" />
                </div>
                <div>
                  <div className="font-bold text-[#14181F] dark:text-[#F4F6F8]">Invite &amp; Earn</div>
                  <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Earn cash rewards</div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <Button
                onClick={handleStartTour}
                className="w-full sm:flex-1 h-10 gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] font-semibold cursor-pointer"
              >
                <span>Start Tour</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                onClick={handleClose}
                className="w-full sm:w-auto h-10 rounded-xl text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] cursor-pointer"
              >
                Skip for now
              </Button>
            </div>
          </div>
        )}

        {/* ── MODE 3: CELEBRATION / COMPLETION SCREEN ── */}
        {mode === "completed" && (
          <div className="p-6 sm:p-8 space-y-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
              <Check className="h-8 w-8 stroke-[3]" />
            </div>

            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0B6E4F]/10 px-3 py-0.5 text-xs font-semibold text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                <Sparkles className="h-3.5 w-3.5" /> Tour Done
              </span>
              <h2 id="tour-heading" className="font-display mt-2 text-2xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
                You&apos;re Ready!
              </h2>
              <p className="mt-2 text-sm text-[#5A6270] dark:text-[#98A2B3]">
                You can replay this tour anytime by clicking{" "}
                <span className="font-semibold text-[#0B6E4F] dark:text-[#10B981]">Tour</span> at the top of the page.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-left">
              <button
                type="button"
                onClick={() => handleFinish("/dashboard/billing")}
                className="group relative flex flex-col justify-between rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 transition-all hover:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#1D2530] dark:hover:border-[#10B981] cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                    <Wallet className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#5A6270] transition-transform group-hover:translate-x-1 group-hover:text-[#0B6E4F] dark:group-hover:text-[#10B981]" />
                </div>
                <div className="mt-4">
                  <div className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">Add Money</div>
                  <div className="text-xs text-[#5A6270] dark:text-[#98A2B3]">Top up with MoMo or Card</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleFinish("/dashboard/buy-now")}
                className="group relative flex flex-col justify-between rounded-2xl border border-[#E6E1D8] bg-[#FAF9F6] p-4 transition-all hover:border-[#0B6E4F] dark:border-[#2A3441] dark:bg-[#1D2530] dark:hover:border-[#10B981] cursor-pointer"
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]">
                    <Send className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#5A6270] transition-transform group-hover:translate-x-1 group-hover:text-[#0B6E4F] dark:group-hover:text-[#10B981]" />
                </div>
                <div className="mt-4">
                  <div className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">Buy Data</div>
                  <div className="text-xs text-[#5A6270] dark:text-[#98A2B3]">Pick a plan and send</div>
                </div>
              </button>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleStartTour}
                className="flex-1 h-11 rounded-xl font-bold gap-2 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                Replay Tour
              </Button>
              <Button
                onClick={() => handleFinish()}
                className="flex-1 h-11 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] font-bold text-white dark:text-[#0D1117] cursor-pointer"
              >
                Done
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Header trigger button allowing users to reopen the walkthrough at any time. */
export function TourLauncherButton({ className }: { className?: string }) {
  const triggerTour = () => {
    window.dispatchEvent(new CustomEvent("open-user-walkthrough"));
  };

  return (
    <button
      type="button"
      onClick={triggerTour}
      title="Take a quick tour of NimohDollar"
      aria-label="Take a quick tour of NimohDollar"
      className={cn(
        "group flex h-8 sm:h-7 items-center gap-1.5 rounded-full border border-[#D97706]/30 bg-[#FEF3C7] px-2.5 text-[11px] font-bold text-[#92400E] transition-all hover:bg-[#FDE68A]/70 active:scale-95 dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/15 dark:text-[#FBBF24] dark:hover:bg-[#F59E0B]/25 cursor-pointer shrink-0",
        className
      )}
    >
      <HelpCircle className="h-3.5 w-3.5 text-[#D97706] transition-transform group-hover:rotate-12 dark:text-[#F59E0B] shrink-0" />
      <span className="hidden sm:inline">Tour</span>
    </button>
  );
}
