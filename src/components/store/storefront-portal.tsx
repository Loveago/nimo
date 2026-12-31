"use client";

import * as React from "react";
import {
  Signal,
  ClipboardList,
  Star,
  Phone,
  MessageCircle,
  Users,
  Search,
  CheckCircle2,
  AlertCircle,
  Lock,
  Loader2,
  X,
  ShieldCheck,
  Sparkles,
  Calendar,
  ArrowRight,
} from "lucide-react";
import { buildWhatsAppLink } from "@/lib/storefront-utils";
import { NetworkLogo } from "@/components/store/network-logo";
import { MomoNameLookup } from "@/components/paystack/momo-name-lookup";
import { PortedNumberWarningModal } from "@/components/ported-number-warning-modal";
import { checkNetworkPrefixMismatch } from "@/lib/phone-utils";
import { useRecipientMtnCheck } from "@/components/mtn/recipient-verification-badge";
import type { NetworkProvider } from "@/lib/types";

export interface StorefrontProductItem {
  packageId: string;
  gbAmount: number;
  name: string;
  price: number; // in GHS
  network: string;
  validity?: string;
  available?: boolean;
  unavailableReason?: string | null;
}

interface StorefrontPortalProps {
  storefront: {
    id: string;
    name: string;
    slug: string;
    description?: string | null;
    phone?: string | null;
    whatsapp?: string | null;
    whatsappGroupLink?: string | null;
    logoUrl?: string | null;
    reviewsEnabled?: boolean;
    afaEnabled?: boolean;
    afaPriceGHS?: number;
  };
  products: StorefrontProductItem[];
  availableNetworks: string[];
  networkAvailability?: Record<string, boolean>;
  networkReasons?: Record<string, string>;
}

function normalizeNetKey(network: string): string {
  const upper = (network || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (upper === "AT_ISHARE" || upper === "AIRTELTIGO_ISHARE" || upper === "AT") {
    return "AIRTELTIGO";
  }
  if (upper === "AT_BIGTIME" || upper === "AIRTELTIGO_BIG_TIME" || upper === "AT_BIG_TIME") {
    return "AIRTELTIGO_BIGTIME";
  }
  return upper;
}

// Carrier prefix detection helper for Ghana
function detectCarrier(phone: string): { network: string; label: string; color: string } | null {
  const clean = phone.replace(/\D/g, "");
  if (clean.length < 3) return null;
  const prefix = clean.slice(0, 3);

  if (["024", "025", "053", "054", "055", "059"].includes(prefix)) {
    return { network: "MTN", label: "MTN Ghana", color: "#D97706" };
  }
  if (["020", "050"].includes(prefix)) {
    return { network: "TELECEL", label: "Telecel", color: "#DC2626" };
  }
  if (["027", "057", "026", "056"].includes(prefix)) {
    return { network: "AIRTELTIGO", label: "AirtelTigo", color: "#005FB8" };
  }
  return null;
}

function whatsappDirectLink(phone: string | null | undefined): string {
  const link = buildWhatsAppLink(phone);
  return link || "#";
}

function carrierMeta(network: string) {
  switch (network) {
    case "MTN":
      return {
        label: "MTN",
        barColor: "bg-[#FFCB05]",
        dotColor: "bg-[#FFCB05]",
        badgeBg: "bg-[#FFCB05]/15 text-[#92400E] dark:text-[#FBBF24]",
        arrowPill: "bg-[#FFCB05] text-[#14181F]",
      };
    case "TELECEL":
      return {
        label: "Telecel",
        barColor: "bg-[#E4002B]",
        dotColor: "bg-[#E4002B]",
        badgeBg: "bg-[#E4002B]/10 text-[#B91C1C] dark:text-[#F87171]",
        arrowPill: "bg-[#E4002B] text-white",
      };
    case "AIRTELTIGO_BIGTIME":
      return {
        label: "AT Big Time",
        barColor: "bg-[#0284C7]",
        dotColor: "bg-[#0284C7]",
        badgeBg: "bg-[#0284C7]/10 text-[#0369A1] dark:text-[#38BDF8]",
        arrowPill: "bg-[#0284C7] text-white",
      };
    case "AIRTELTIGO":
    case "AIRTELTIGO_ISHARE":
      return {
        label: "AT iShare",
        barColor: "bg-[#005FB8]",
        dotColor: "bg-[#005FB8]",
        badgeBg: "bg-[#005FB8]/10 text-[#005FB8] dark:text-[#60A5FA]",
        arrowPill: "bg-[#005FB8] text-white",
      };
    default:
      if (network.toUpperCase().includes("MTN")) {
        return {
          label: network,
          barColor: "bg-[#FFCB05]",
          dotColor: "bg-[#FFCB05]",
          badgeBg: "bg-[#FFCB05]/15 text-[#92400E] dark:text-[#FBBF24]",
          arrowPill: "bg-[#FFCB05] text-[#14181F]",
        };
      }
      return {
        label: network,
        barColor: "bg-[#0B6E4F] dark:bg-[#10B981]",
        dotColor: "bg-[#0B6E4F] dark:bg-[#10B981]",
        badgeBg: "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]",
        arrowPill: "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117]",
      };
  }
}

export function StorefrontPortal({
  storefront,
  products: initialProducts,
  availableNetworks,
  networkAvailability: initialNetworkAvailability,
  networkReasons: initialNetworkReasons,
}: StorefrontPortalProps) {
  const [liveProducts, setLiveProducts] = React.useState<StorefrontProductItem[]>(initialProducts);
  const [netAvailability, setNetAvailability] = React.useState<Record<string, boolean>>(
    initialNetworkAvailability ?? {}
  );
  const [netReasons, setNetReasons] = React.useState<Record<string, string>>(
    initialNetworkReasons ?? {}
  );
  React.useEffect(() => {
    setLiveProducts(initialProducts);
  }, [initialProducts]);
  React.useEffect(() => {
    if (initialNetworkAvailability) setNetAvailability(initialNetworkAvailability);
  }, [initialNetworkAvailability]);
  React.useEffect(() => {
    if (initialNetworkReasons) setNetReasons(initialNetworkReasons);
  }, [initialNetworkReasons]);

  const isNetEnabled = React.useCallback(
    (network: string) => netAvailability[normalizeNetKey(network)] !== false,
    [netAvailability]
  );
  const getNetReason = React.useCallback(
    (network: string) => netReasons[normalizeNetKey(network)]?.trim() || null,
    [netReasons]
  );

  // Navigation tabs: data | track | afa | reviews
  const isReviewsEnabled = storefront.reviewsEnabled ?? true;
  const isAfaEnabled = Boolean(storefront.afaEnabled);
  const [activeTab, setActiveTab] = React.useState<"data" | "track" | "afa" | "reviews">("data");

  // Storefront AFA form state
  const [afaFullName, setAfaFullName] = React.useState("");
  const [afaPhone, setAfaPhone] = React.useState("");
  const [afaGhanaCard, setAfaGhanaCard] = React.useState("");
  const [afaLocation, setAfaLocation] = React.useState("");
  const [afaSubmitting, setAfaSubmitting] = React.useState(false);
  const [afaError, setAfaError] = React.useState("");

  React.useEffect(() => {
    if (!isReviewsEnabled && activeTab === "reviews") {
      setActiveTab("data");
    }
  }, [isReviewsEnabled, activeTab]);

  // Carrier filter: default to MTN if available, else first network
  const defaultNetwork = availableNetworks.includes("MTN")
    ? "MTN"
    : availableNetworks[0] || "MTN";
  const [activeNetwork, setActiveNetwork] = React.useState<string>(defaultNetwork);

  // Buy checkout modal state
  const [selectedProduct, setSelectedProduct] = React.useState<StorefrontProductItem | null>(null);
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [checkingOut, setCheckingOut] = React.useState(false);
  const [portedWarning, setPortedWarning] = React.useState<{
    phone: string;
    detected: string;
    selected: string;
  } | null>(null);
  const [checkoutError, setCheckoutError] = React.useState("");
  const [priceNotice, setPriceNotice] = React.useState("");
  const [unavailableReason, setUnavailableReason] = React.useState<string | null>(null);

  const syncLiveProducts = React.useCallback(async () => {
    try {
      const res = await fetch(`/api/store/${storefront.slug}/products`, {
        cache: "no-store",
      });
      if (res.status === 404) {
        setUnavailableReason("This store is currently unavailable or has been disabled.");
        setSelectedProduct(null);
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      if (
        data?.storeEnabled === false ||
        data?.storefrontFeatureEnabled === false ||
        data?.isActive === false ||
        data?.availability?.available === false
      ) {
        setUnavailableReason(
          data?.reason ||
            data?.availability?.message ||
            "This store is temporarily paused and not accepting orders right now."
        );
        setSelectedProduct(null);
        return;
      }
      setUnavailableReason(null);
      const nextMap: Record<string, boolean> | undefined =
        data?.networkAvailability && typeof data.networkAvailability === "object"
          ? data.networkAvailability
          : undefined;
      const nextReasons: Record<string, string> | undefined =
        data?.networkReasons && typeof data.networkReasons === "object"
          ? data.networkReasons
          : undefined;
      if (nextMap) setNetAvailability(nextMap);
      if (nextReasons) setNetReasons(nextReasons);
      if (!Array.isArray(data?.products)) return;
      const fresh: StorefrontProductItem[] = data.products;
      setLiveProducts(fresh);
      setSelectedProduct((prev) => {
        if (!prev) return prev;
        const match = fresh.find((p) => p.packageId === prev.packageId);
        if (!match) {
          setCheckoutError("This bundle or network is currently unavailable. Please choose another option.");
          return prev;
        }
        const netKey = normalizeNetKey(match.network);
        const netOff = nextMap ? nextMap[netKey] === false : match.available === false;
        if (netOff) {
          const r = nextReasons?.[netKey]?.trim() || match.unavailableReason || null;
          setCheckoutError(
            r
              ? `${carrierMeta(match.network).label} is currently unavailable: ${r}.`
              : `${carrierMeta(match.network).label} is currently turned off. Please try again later.`
          );
          return { ...match, available: false, unavailableReason: r };
        }
        if (Math.abs(match.price - prev.price) >= 0.01) {
          setPriceNotice(
            `Price updated from GHS ${prev.price.toFixed(2)} to GHS ${match.price.toFixed(2)}. Please review before paying.`
          );
          return match;
        }
        return match;
      });
    } catch {
      // ignore transient background sync errors
    }
  }, [storefront.slug]);

  React.useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncLiveProducts();
      }
    }, 15000);
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void syncLiveProducts();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [syncLiveProducts]);

  React.useEffect(() => {
    try {
      const savedPhone = localStorage.getItem("storefront_customer_phone");
      const savedEmail = localStorage.getItem("storefront_customer_email");
      if (savedPhone) {
        setPhone((prev) => prev || savedPhone.replace(/\D/g, "").slice(0, 10));
        setAfaPhone((prev) => prev || savedPhone);
        setTrackQuery((prev) => prev || savedPhone);
      }
      if (savedEmail) {
        setEmail((prev) => prev || savedEmail);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Tracking query & date filter state
  const [trackQuery, setTrackQuery] = React.useState("");
  const [trackDate, setTrackDate] = React.useState<string>("");
  const [trackDateMode, setTrackDateMode] = React.useState<"all" | "today" | "yesterday" | "past7" | "custom">("all");
  const [trackStartDate, setTrackStartDate] = React.useState<string>("");
  const [trackEndDate, setTrackEndDate] = React.useState<string>("");
  const [trackLoading, setTrackLoading] = React.useState(false);
  const [trackResult, setTrackResult] = React.useState<any[] | null>(null);
  const [trackError, setTrackError] = React.useState("");

  // Review states (real approved reviews)
  const [reviewsList, setReviewsList] = React.useState<any[]>([]);
  const [reviewsStats, setReviewsStats] = React.useState<{ averageRating: number; totalCount: number }>({
    averageRating: 5.0,
    totalCount: 0,
  });
  const [reviewsLoading, setReviewsLoading] = React.useState(false);
  const [reviewModalOpen, setReviewModalOpen] = React.useState(false);
  const [reviewRating, setReviewRating] = React.useState(5);
  const [reviewName, setReviewName] = React.useState("");
  const [reviewComment, setReviewComment] = React.useState("");
  const [submittingReview, setSubmittingReview] = React.useState(false);
  const [reviewSubmitted, setReviewSubmitted] = React.useState(false);
  const [reviewSubmitFeedback, setReviewSubmitFeedback] = React.useState<string>("");

  // Filter products by selected network
  const filteredProducts = React.useMemo(() => {
    return liveProducts
      .filter((p) => {
        if (activeNetwork === "ALL") return true;
        if (activeNetwork === "AIRTELTIGO_ISHARE" || activeNetwork === "AIRTELTIGO") {
          return p.network === "AIRTELTIGO";
        }
        return p.network === activeNetwork;
      })
      .sort((a, b) => a.gbAmount - b.gbAmount || a.price - b.price);
  }, [liveProducts, activeNetwork]);

  // Customer contact details
  const rawContact = storefront.whatsapp || storefront.phone || "";
  const displayPhone = rawContact || "0240000000";
  const waChatUrl = whatsappDirectLink(rawContact);
  const waGroupUrl = storefront.whatsappGroupLink || waChatUrl;

  // Real-time phone carrier check
  const carrierInfo = detectCarrier(phone);
  const recipientCheck = useRecipientMtnCheck(
    phone,
    selectedProduct?.network,
    selectedProduct?.gbAmount
  );
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const handleOpenBuy = (pkg: StorefrontProductItem) => {
    if (pkg.available === false || !isNetEnabled(pkg.network)) return;
    setSelectedProduct(pkg);
    setCheckoutError("");
    setPriceNotice("");
    void syncLiveProducts();
  };

  const handleCloseBuy = () => {
    if (checkingOut) return;
    setSelectedProduct(null);
    setCheckoutError("");
    setPriceNotice("");
  };

  const executeProceedCheckout = async (cleanPhone: string) => {
    if (!selectedProduct) return;
    if (selectedProduct.available === false || !isNetEnabled(selectedProduct.network)) {
      const r = selectedProduct.unavailableReason || getNetReason(selectedProduct.network);
      setCheckoutError(
        r
          ? `${carrierMeta(selectedProduct.network).label} is currently unavailable: ${r}.`
          : `${carrierMeta(selectedProduct.network).label} is currently turned off. Please try again later.`
      );
      return;
    }

    setCheckingOut(true);
    setCheckoutError("");

    try {
      const res = await fetch(`/api/store/${storefront.slug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedProduct.packageId,
          customerPhone: cleanPhone,
          customerEmail: email.trim() || undefined,
          expectedPrice: selectedProduct.price,
        }),
      });

      const data = await res.json();
      if (res.status === 409 && data?.code === "PRICE_CHANGED") {
        await syncLiveProducts();
        setPriceNotice(data.error || "Price has changed. Prices have been updated.");
        setCheckingOut(false);
        return;
      }
      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to initialize payment.");
      }

      // Save customer info in localStorage for future convenience
      try {
        localStorage.setItem("storefront_customer_phone", cleanPhone);
        if (email.trim()) localStorage.setItem("storefront_customer_email", email.trim());
      } catch {}

      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
      } else {
        throw new Error("No payment link returned by gateway.");
      }
    } catch (err: any) {
      setCheckoutError(err.message || "Failed to process payment. Please try again.");
      setCheckingOut(false);
    }
  };

  // Submit MoMo payment
  const handleProceedCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const cleanPhone = phone.replace(/\D/g, "").slice(0, 10);
    if (cleanPhone.length !== 10 || !cleanPhone.startsWith("0")) {
      setCheckoutError("Please enter a valid 10-digit Ghana mobile number (e.g. 0244123456).");
      return;
    }
    if (recipientCheck.blockedByLimit) {
      setCheckoutError(
        recipientCheck.message ||
          `Unknown or unverified numbers cannot buy more than ${recipientCheck.maxGb}GB`
      );
      return;
    }
    if (!emailValid) {
      setCheckoutError("Please enter a valid email address to receive your order receipt.");
      return;
    }

    const check = checkNetworkPrefixMismatch(cleanPhone, selectedProduct.network);
    if (check.mismatch) {
      setPortedWarning({
        phone: check.normalized,
        detected: check.detectedLabel,
        selected: check.selectedLabel,
      });
      return;
    }

    await executeProceedCheckout(cleanPhone);
  };

  const handleSetTrackPreset = (mode: "all" | "today" | "yesterday" | "past7" | "custom") => {
    setTrackDateMode(mode);
    const now = new Date();
    const toYMD = (d: Date) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    if (mode === "all") {
      setTrackDate("");
      setTrackStartDate("");
      setTrackEndDate("");
    } else if (mode === "today") {
      setTrackDate(toYMD(now));
      setTrackStartDate("");
      setTrackEndDate("");
    } else if (mode === "yesterday") {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      setTrackDate(toYMD(y));
      setTrackStartDate("");
      setTrackEndDate("");
    } else if (mode === "past7") {
      const past = new Date(now);
      past.setDate(past.getDate() - 7);
      setTrackDate("");
      setTrackStartDate(toYMD(past));
      setTrackEndDate(toYMD(now));
    }
  };

  // Execute tracking search with date filter
  const handleExecuteTrack = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = trackQuery.trim();
    if (!q) {
      setTrackError("Please enter a phone number or order reference.");
      return;
    }
    setTrackLoading(true);
    setTrackError("");
    setTrackResult(null);

    try {
      const res = await fetch(`/api/store/${storefront.slug}/track`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: q,
          date: trackDate || undefined,
          startDate: trackStartDate || undefined,
          endDate: trackEndDate || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error looking up order.");
      setTrackResult(data.orders || []);
      if ((data.orders || []).length === 0) {
        setTrackError("No orders found matching this search criteria and date filter.");
      }
    } catch (err: any) {
      setTrackError(err.message || "Unable to retrieve order status.");
    } finally {
      setTrackLoading(false);
    }
  };

  // Load real approved storefront reviews
  const loadStoreReviews = React.useCallback(async () => {
    try {
      setReviewsLoading(true);
      const res = await fetch(`/api/store/${storefront.slug}/reviews`);
      const data = await res.json();
      if (res.ok) {
        setReviewsList(data.reviews || []);
        if (data.stats) setReviewsStats(data.stats);
      }
    } catch (err) {
      console.error("Failed to load storefront reviews:", err);
    } finally {
      setReviewsLoading(false);
    }
  }, [storefront.slug]);

  React.useEffect(() => {
    if (isReviewsEnabled) {
      loadStoreReviews();
    }
  }, [isReviewsEnabled, loadStoreReviews]);

  // Handle customer review submission
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewName.trim() || !reviewComment.trim()) return;

    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/store/${storefront.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: reviewName.trim(),
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to submit review.");
        return;
      }
      setReviewSubmitFeedback(data.message || "Thank you! Your review has been submitted for approval.");
      setReviewSubmitted(true);
      setReviewComment("");
    } catch {
      alert("Network error while submitting review.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const storeTitle = storefront.name || "NimohDollar Data Shop";

  if (unavailableReason) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-8 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/10 text-[#D97706] dark:text-[#F59E0B] border border-amber-500/25">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold">{storeTitle}</h2>
          <p className="mt-2 text-xs text-[#5A6270] dark:text-[#98A2B3] leading-relaxed">
            {unavailableReason}
          </p>
          <p className="mt-4 text-[11px] font-mono text-[#5A6270] dark:text-[#98A2B3]">
            Checking again soon…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#F4F6F8] font-sans pb-16">
      {/* ── 1. CLEAN SHOP HEADER ─────────────────────────────────────────────── */}
      <header className="bg-white dark:bg-[#151B23] border-b border-[#E6E1D8] dark:border-[#2A3441]">
        <div className="h-[3px] w-full bg-gradient-to-r from-[#0B6E4F] via-[#10B981] to-[#D97706]" />
        <div className="mx-auto max-w-xl px-4 py-6">
          <div className="flex flex-col items-center text-center gap-3">
            {/* Store Logo (Custom uploaded or Default Site Logo) */}
            <div className="h-12 w-12 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] flex items-center justify-center overflow-hidden shrink-0">
              {storefront.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={storefront.logoUrl}
                  alt={storeTitle}
                  className="h-full w-full object-cover"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src="/icon.svg"
                  alt={storeTitle}
                  className="h-9 w-9 object-contain"
                />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                  {storeTitle}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#0B6E4F]/25 dark:border-[#10B981]/25 bg-[#0B6E4F]/10 dark:bg-[#10B981]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
                  Online
                </span>
              </div>

              {storefront.description && (
                <p className="text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3] max-w-md mx-auto leading-relaxed">
                  {storefront.description}
                </p>
              )}
            </div>

            {/* Contact Action Pills */}
            <div className="pt-1 flex items-center justify-center gap-2 flex-wrap">
              <a
                href={`tel:${displayPhone.replace(/\s+/g, "")}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] px-3 py-1.5 text-xs font-medium font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8] transition-colors"
              >
                <Phone className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                <span>{displayPhone}</span>
              </a>

              <a
                href={waChatUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] px-3 py-1.5 text-xs font-medium text-[#14181F] dark:text-[#F4F6F8] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                <span>WhatsApp</span>
              </a>

              <a
                href={waGroupUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] px-3 py-1.5 text-xs font-medium text-[#14181F] dark:text-[#F4F6F8] transition-colors"
              >
                <Users className="h-3.5 w-3.5 text-[#D97706] dark:text-[#F59E0B]" />
                <span>WA Group</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* ── 2. SEGMENTED TABS BAR (Buy Data | Track Order | Reviews) ─────────── */}
      <nav className="sticky top-0 z-30 bg-[#FAF9F6]/95 dark:bg-[#0D1117]/95 backdrop-blur-md border-b border-[#E6E1D8] dark:border-[#2A3441] px-3 sm:px-4 py-2.5">
        <div className="mx-auto max-w-xl">
          <div className="flex items-center gap-1 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530] p-1 border border-[#E6E1D8] dark:border-[#2A3441] overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setActiveTab("data")}
              className={`flex-1 whitespace-nowrap py-2 px-2.5 sm:px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "data"
                  ? "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] font-semibold shadow-xs border border-[#E6E1D8]/80 dark:border-[#2A3441]"
                  : "text-[#5A6270] dark:text-[#98A2B3] font-medium hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
              }`}
            >
              <Signal className={`h-3.5 w-3.5 shrink-0 ${activeTab === "data" ? "text-[#0B6E4F] dark:text-[#10B981]" : ""}`} />
              <span>Buy Data</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("track")}
              className={`flex-1 whitespace-nowrap py-2 px-2.5 sm:px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                activeTab === "track"
                  ? "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] font-semibold shadow-xs border border-[#E6E1D8]/80 dark:border-[#2A3441]"
                  : "text-[#5A6270] dark:text-[#98A2B3] font-medium hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
              }`}
            >
              <ClipboardList className={`h-3.5 w-3.5 shrink-0 ${activeTab === "track" ? "text-[#0B6E4F] dark:text-[#10B981]" : ""}`} />
              <span>Track Order</span>
            </button>

            {isAfaEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab("afa")}
                className={`flex-1 whitespace-nowrap py-2 px-2.5 sm:px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === "afa"
                    ? "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] font-semibold shadow-xs border border-[#E6E1D8]/80 dark:border-[#2A3441]"
                    : "text-[#5A6270] dark:text-[#98A2B3] font-medium hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
                }`}
              >
                <ShieldCheck className={`h-3.5 w-3.5 shrink-0 ${activeTab === "afa" ? "text-[#0B6E4F] dark:text-[#10B981]" : ""}`} />
                <span>AFA</span>
              </button>
            )}

            {isReviewsEnabled && (
              <button
                type="button"
                onClick={() => setActiveTab("reviews")}
                className={`flex-1 whitespace-nowrap py-2 px-2.5 sm:px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === "reviews"
                    ? "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] font-semibold shadow-xs border border-[#E6E1D8]/80 dark:border-[#2A3441]"
                    : "text-[#5A6270] dark:text-[#98A2B3] font-medium hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
                }`}
              >
                <Star className="h-3.5 w-3.5 shrink-0 fill-[#D97706] text-[#D97706] dark:fill-[#F59E0B] dark:text-[#F59E0B]" />
                <span>Reviews</span>
              </button>
            )}

            <a
              href="https://verify.dollargh.net"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 whitespace-nowrap py-2 px-2.5 sm:px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all text-[#D97706] dark:text-[#F59E0B] font-semibold hover:bg-white/70 dark:hover:bg-[#151B23]"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Check MTN</span>
            </a>
          </div>
        </div>
      </nav>

      {/* ── 3. DATA PACKAGES VIEW ────────────────────────────────────────────── */}
      {activeTab === "data" && (
        <main className="mx-auto max-w-xl px-3 sm:px-4 pt-5">
          {/* Network Pills Toolbar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none justify-start sm:justify-center">
            {/* MTN */}
            <button
              type="button"
              onClick={() => setActiveNetwork("MTN")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                activeNetwork === "MTN"
                  ? "bg-[#FFCB05] text-[#14181F] border-[#EAB308]"
                  : "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${!isNetEnabled("MTN") ? "bg-rose-500" : activeNetwork === "MTN" ? "bg-[#14181F]" : "bg-[#FFCB05]"}`} />
              <span>MTN</span>
              {!isNetEnabled("MTN") && (
                <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-600 dark:text-rose-400">
                  Off
                </span>
              )}
            </button>

            {/* Telecel */}
            <button
              type="button"
              onClick={() => setActiveNetwork("TELECEL")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                activeNetwork === "TELECEL"
                  ? "bg-[#E4002B] text-white border-[#E4002B]"
                  : "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${!isNetEnabled("TELECEL") ? "bg-rose-500" : activeNetwork === "TELECEL" ? "bg-white" : "bg-[#E4002B]"}`} />
              <span>Telecel</span>
              {!isNetEnabled("TELECEL") && (
                <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-600 dark:text-rose-400">
                  Off
                </span>
              )}
            </button>

            {/* AirtelTigo iShare */}
            <button
              type="button"
              onClick={() => setActiveNetwork("AIRTELTIGO_ISHARE")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                activeNetwork === "AIRTELTIGO_ISHARE" || activeNetwork === "AIRTELTIGO"
                  ? "bg-[#005FB8] text-white border-[#005FB8]"
                  : "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  !isNetEnabled("AIRTELTIGO")
                    ? "bg-rose-500"
                    : activeNetwork === "AIRTELTIGO_ISHARE" || activeNetwork === "AIRTELTIGO"
                      ? "bg-white"
                      : "bg-[#005FB8]"
                }`}
              />
              <span>AT iShare</span>
              {!isNetEnabled("AIRTELTIGO") && (
                <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-600 dark:text-rose-400">
                  Off
                </span>
              )}
            </button>

            {/* AirtelTigo Big Time */}
            {availableNetworks.includes("AIRTELTIGO_BIGTIME") && (
              <button
                type="button"
                onClick={() => setActiveNetwork("AIRTELTIGO_BIGTIME")}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                  activeNetwork === "AIRTELTIGO_BIGTIME"
                    ? "bg-[#0284C7] text-white border-[#0284C7]"
                    : "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${!isNetEnabled("AIRTELTIGO_BIGTIME") ? "bg-rose-500" : activeNetwork === "AIRTELTIGO_BIGTIME" ? "bg-white" : "bg-[#0284C7]"}`} />
                <span>AT Big Time</span>
                {!isNetEnabled("AIRTELTIGO_BIGTIME") && (
                  <span className="rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-rose-600 dark:text-rose-400">
                    Off
                  </span>
                )}
              </button>
            )}

            {/* Dynamic / Custom Categories (e.g. MTN OBOLO) */}
            {availableNetworks
              .filter(
                (net) =>
                  !["MTN", "TELECEL", "AIRTELTIGO", "AIRTELTIGO_ISHARE", "AIRTELTIGO_BIGTIME"].includes(
                    net
                  )
              )
              .map((net) => {
                const meta = carrierMeta(net);
                const isSelected = activeNetwork === net;
                return (
                  <button
                    key={net}
                    type="button"
                    onClick={() => setActiveNetwork(net)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                      isSelected
                        ? net.toUpperCase().includes("MTN")
                          ? "bg-[#FFCB05] text-[#14181F] border-[#FFCB05]"
                          : "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] border-[#0B6E4F] dark:border-[#10B981]"
                        : "bg-white dark:bg-[#151B23] text-[#14181F] dark:text-[#F4F6F8] border-[#E6E1D8] dark:border-[#2A3441] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isSelected
                          ? net.toUpperCase().includes("MTN")
                            ? "bg-[#14181F]"
                            : "bg-white dark:bg-[#0D1117]"
                          : meta.dotColor
                      }`}
                    />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
          </div>

          {/* Disabled Network Banner */}
          {!isNetEnabled(activeNetwork) && (
            <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 p-3.5 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-rose-700 dark:text-rose-300">
                    {carrierMeta(activeNetwork).label}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    Unavailable
                  </span>
                </div>
                <p className="mt-1 text-xs text-rose-700/90 dark:text-rose-300/90">
                  {getNetReason(activeNetwork) ||
                    "This network is currently turned off. Please try again later."}
                </p>
              </div>
            </div>
          )}

          {/* Neutral High-Contrast Bundle Card Grid */}
          {filteredProducts.length === 0 ? (
            <div className="mt-6 rounded-2xl bg-white dark:bg-[#151B23] p-8 text-center text-xs text-[#5A6270] dark:text-[#98A2B3] border border-[#E6E1D8] dark:border-[#2A3441]">
              No data plans for this network right now. Pick another network above.
            </div>
          ) : (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {filteredProducts.map((pkg) => {
                const meta = carrierMeta(pkg.network);
                const pkgAvailable = pkg.available !== false && isNetEnabled(pkg.network);

                return (
                  <button
                    key={pkg.packageId}
                    type="button"
                    disabled={!pkgAvailable}
                    onClick={() => handleOpenBuy(pkg)}
                    className={`group flex flex-col justify-between rounded-2xl bg-white dark:bg-[#151B23] border p-3.5 text-left transition-all ${
                      pkgAvailable
                        ? "border-[#E6E1D8] dark:border-[#2A3441] hover:border-[#0B6E4F]/50 dark:hover:border-[#10B981]/60 hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530] active:scale-[0.98] cursor-pointer"
                        : "border-rose-200 dark:border-rose-900/50 opacity-60 cursor-not-allowed"
                    }`}
                  >
                    {/* Top Row: Network Logo + Validity + Status Dot / Unavailable Pill */}
                    <div className="flex items-center justify-between gap-2 w-full">
                      <div className="flex items-center gap-2 min-w-0">
                        <NetworkLogo
                          network={pkg.network}
                          className="h-8 w-8 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0"
                        />
                        <span className="text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3] truncate">
                          {pkg.validity || "Non-Expiry"}
                        </span>
                      </div>
                      {pkgAvailable ? (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
                      ) : (
                        <span className="inline-flex shrink-0 items-center rounded-full bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                          Off
                        </span>
                      )}
                    </div>

                    {/* Center: Bold Centered GB Size */}
                    <div className="my-4 text-center">
                      <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                        {pkg.gbAmount}
                      </span>
                      <span className="ml-0.5 text-xs sm:text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                        GB
                      </span>
                    </div>

                    {/* Bottom Row: Price + Circular Arrow CTA */}
                    <div className="flex items-center justify-between gap-2 w-full pt-2.5 border-t border-[#E6E1D8]/80 dark:border-[#2A3441]">
                      <span className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8]">
                        ₵{pkg.price.toFixed(2)}
                      </span>
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform ${
                          pkgAvailable
                            ? `group-hover:translate-x-0.5 ${meta.arrowPill}`
                            : "bg-slate-200 dark:bg-slate-800 text-slate-400"
                        }`}
                      >
                        <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </main>
      )}

      {/* ── 4. ORDER STATUS / TRACKING TAB VIEW ──────────────────────────────── */}
      {activeTab === "track" && (
        <section className="mx-auto max-w-xl px-4 pt-5">
          <div className="rounded-2xl bg-white dark:bg-[#151B23] p-5 border border-[#E6E1D8] dark:border-[#2A3441] space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                Track Order
              </h2>
              <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                Type your phone number, email, or order code to check your order.
              </p>
            </div>

            <form onSubmit={handleExecuteTrack} className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#5A6270] dark:text-[#98A2B3]" />
                <input
                  type="text"
                  placeholder="e.g. 0244123456, email@gmail.com, or order code"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  className="w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] pl-9 pr-3 py-2 text-xs font-mono text-[#14181F] dark:text-[#F4F6F8] placeholder:font-sans placeholder:text-[#5A6270]/60 dark:placeholder:text-[#98A2B3]/60 focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none transition-colors"
                />
              </div>

              {/* Date Filter Controls */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-[#5A6270] dark:text-[#98A2B3] uppercase tracking-wider flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    <span>Order Date</span>
                  </label>
                  {(trackDate || trackStartDate) && (
                    <button
                      type="button"
                      onClick={() => handleSetTrackPreset("all")}
                      className="text-[10px] font-semibold text-[#DC2626] dark:text-[#EF4444] hover:underline cursor-pointer"
                    >
                      Clear Date
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {[
                    { id: "all", label: "All Dates" },
                    { id: "today", label: "Today" },
                    { id: "yesterday", label: "Yesterday" },
                    { id: "past7", label: "Last 7 Days" },
                    { id: "custom", label: "Pick Date" },
                  ].map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSetTrackPreset(preset.id as any)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                        trackDateMode === preset.id
                          ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] border-[#0B6E4F] dark:border-[#10B981]"
                          : "bg-[#FAF9F6] dark:bg-[#0D1117] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] text-[#5A6270] dark:text-[#98A2B3] border-[#E6E1D8] dark:border-[#2A3441]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {trackDateMode === "custom" && (
                  <div className="pt-1">
                    <input
                      type="date"
                      value={trackDate}
                      onChange={(e) => setTrackDate(e.target.value)}
                      className="w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 py-1.5 text-xs text-[#14181F] dark:text-[#F4F6F8] font-mono outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={trackLoading}
                className="w-full py-2.5 bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {trackLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Checking...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-3.5 w-3.5" />
                    <span>Track Order</span>
                  </>
                )}
              </button>
            </form>

            {trackError && (
              <div className="rounded-lg bg-[#B45309]/10 dark:bg-[#F59E0B]/10 border border-[#B45309]/25 dark:border-[#F59E0B]/25 p-3 text-xs text-[#B45309] dark:text-[#F59E0B] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{trackError}</span>
              </div>
            )}

            {/* Tracking Results */}
            {trackResult && trackResult.length > 0 && (
              <div className="space-y-3 pt-3 border-t border-[#E6E1D8] dark:border-[#2A3441]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                  Found {trackResult.length} order(s)
                </span>

                {trackResult.map((ord: any) => {
                  const isDelivered =
                    ord.status === "COMPLETED" || ord.status === "DELIVERED";
                  const isProcessing =
                    ord.status === "PROCESSING" || ord.status === "PENDING";

                  return (
                    <div
                      key={ord.id || ord.reference}
                      className="p-3.5 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-[#14181F] dark:text-[#F4F6F8]">
                          {ord.package?.name || `${ord.network} ${ord.size || `${ord.gbAmount ?? ""}GB`}`}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isDelivered
                              ? "bg-[#0B6E4F]/10 text-[#0B6E4F] dark:bg-[#10B981]/15 dark:text-[#10B981]"
                              : isProcessing
                              ? "bg-[#D97706]/10 text-[#D97706] dark:bg-[#F59E0B]/15 dark:text-[#F59E0B]"
                              : "bg-[#DC2626]/10 text-[#DC2626] dark:bg-[#EF4444]/15 dark:text-[#EF4444]"
                          }`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono tabular-nums flex items-center justify-between">
                        <span>Phone: {ord.phone || ord.phoneNumber || "—"}</span>
                        <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                          GH₵{(ord.amount ?? ord.price) != null ? Number(ord.amount ?? ord.price).toFixed(2) : "—"}
                        </span>
                      </div>

                      <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono tabular-nums flex flex-wrap items-center justify-between gap-1">
                        <span>
                          Placed on{" "}
                          {(() => {
                            const d = new Date(ord.createdAt);
                            const dd = String(d.getDate()).padStart(2, "0");
                            const mm = String(d.getMonth() + 1).padStart(2, "0");
                            const yyyy = d.getFullYear();
                            return `${dd}-${mm}-${yyyy}`;
                          })()}{" "}
                          at{" "}
                          {new Date(ord.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {(ord.code || ord.reference) && (
                          <span>Ref: {ord.code || ord.reference}</span>
                        )}
                      </div>

                      {/* Not Received Help Button */}
                      {isProcessing && (
                        <div className="pt-1 flex justify-end">
                          <a
                            href={waChatUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-semibold text-[#0B6E4F] dark:text-[#10B981] hover:underline flex items-center gap-1"
                          >
                            <span>Need help with this order?</span>
                            <span>→</span>
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── 4B. AFA REGISTRATION TAB VIEW ────────────────────────────────────── */}
      {isAfaEnabled && activeTab === "afa" && (
        <section className="mx-auto max-w-xl px-4 pt-5">
          <div className="rounded-2xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] overflow-hidden">
            <div className="bg-[#0B6E4F] dark:bg-[#10B981] px-5 py-4 text-white dark:text-[#0D1117]">
              <h2 className="text-base font-bold">AFA Sign Up</h2>
              <p className="mt-0.5 text-xs text-white/85 dark:text-[#0D1117]/80">
                Enter your details and pay with MoMo.
              </p>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAfaError("");
                setAfaSubmitting(true);
                try {
                  const res = await fetch(`/api/store/${storefront.slug}/afa`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      fullName: afaFullName.trim(),
                      phone: afaPhone.trim().replace(/\D/g, "").slice(0, 10),
                      ghanaCard: afaGhanaCard.trim().toUpperCase(),
                      location: afaLocation.trim(),
                    }),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setAfaError(data.error || "Unable to initialize AFA registration.");
                    return;
                  }
                  if (data.authorizationUrl) {
                    window.location.href = data.authorizationUrl;
                  }
                } catch {
                  setAfaError("Network error. Please try again.");
                } finally {
                  setAfaSubmitting(false);
                }
              }}
              className="p-5 space-y-4"
            >
              <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-4 py-3 flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                  Sign Up Fee
                </span>
                <span className="text-base font-bold font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8]">
                  GHS {(storefront.afaPriceGHS ?? 11).toFixed(2)}
                </span>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Kofi Mensah"
                  value={afaFullName}
                  onChange={(e) => setAfaFullName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-sm text-[#14181F] dark:text-[#F4F6F8] focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                  Phone
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  placeholder="0241234567"
                  value={afaPhone}
                  onChange={(e) => setAfaPhone(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-sm font-mono text-[#14181F] dark:text-[#F4F6F8] focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                  Ghana Card (GHA-#########-#)
                </label>
                <input
                  type="text"
                  required
                  placeholder="GHA-123456789-0"
                  value={afaGhanaCard}
                  onChange={(e) => setAfaGhanaCard(e.target.value.toUpperCase())}
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-sm font-mono text-[#14181F] dark:text-[#F4F6F8] focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                  Location
                </label>
                <input
                  type="text"
                  required
                  placeholder="Accra / Kumasi / Cape Coast"
                  value={afaLocation}
                  onChange={(e) => setAfaLocation(e.target.value)}
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-sm text-[#14181F] dark:text-[#F4F6F8] focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none"
                />
              </div>

              {afaError && (
                <div className="rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2 text-xs text-[#DC2626] dark:text-[#EF4444]">
                  {afaError}
                </div>
              )}

              <button
                type="submit"
                disabled={afaSubmitting}
                className="w-full h-11 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-xs font-semibold text-white dark:text-[#0D1117] transition-colors disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                {afaSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Opening MoMo...</span>
                  </>
                ) : (
                  <span>Pay GHS {(storefront.afaPriceGHS ?? 11).toFixed(2)} &amp; Sign Up</span>
                )}
              </button>
            </form>
          </div>
        </section>
      )}

      {/* ── 5. REVIEWS TAB VIEW ──────────────────────────────────────────────── */}
      {isReviewsEnabled && activeTab === "reviews" && (
        <section className="mx-auto max-w-xl px-4 pt-5 space-y-4">
          {/* Rating Summary Card */}
          <div className="rounded-2xl bg-white dark:bg-[#151B23] p-5 border border-[#E6E1D8] dark:border-[#2A3441] text-center space-y-2">
            <div className="flex items-center justify-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} className="h-5 w-5 fill-[#D97706] text-[#D97706] dark:fill-[#F59E0B] dark:text-[#F59E0B]" />
              ))}
            </div>

            <div className="text-2xl font-bold font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8]">
              {reviewsStats.totalCount > 0 ? reviewsStats.averageRating.toFixed(1) : "5.0"} / 5.0
            </div>
            <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] max-w-sm mx-auto">
              {reviewsStats.totalCount > 0 ? (
                <>
                  Based on{" "}
                  <strong className="text-[#14181F] dark:text-[#F4F6F8]">
                    {reviewsStats.totalCount} customer review{reviewsStats.totalCount === 1 ? "" : "s"}
                  </strong>
                  .
                </>
              ) : (
                <>Customer rating for this shop.</>
              )}
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#D97706]/10 hover:bg-[#D97706]/15 dark:bg-[#F59E0B]/15 dark:hover:bg-[#F59E0B]/20 border border-[#D97706]/25 dark:border-[#F59E0B]/25 px-4 py-2 text-xs font-semibold text-[#D97706] dark:text-[#F59E0B] transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Leave a Review</span>
              </button>
            </div>
          </div>

          {/* Testimonial Cards */}
          <div className="space-y-3">
            {reviewsLoading ? (
              <div className="py-12 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#10B981] mx-auto" />
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] mt-2">Loading reviews...</p>
              </div>
            ) : reviewsList.length > 0 ? (
              reviewsList.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-2xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="h-7 w-7 rounded-xl bg-[#0B6E4F]/10 dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981] font-bold text-xs flex items-center justify-center">
                        {rev.customerName ? rev.customerName[0].toUpperCase() : "C"}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">
                          {rev.customerName}
                        </div>
                        <div className="text-[10px] text-[#0B6E4F] dark:text-[#10B981] font-medium flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Verified Buyer</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-3 w-3 ${
                            s <= rev.rating
                              ? "fill-[#D97706] text-[#D97706] dark:fill-[#F59E0B] dark:text-[#F59E0B]"
                              : "text-[#E6E1D8] dark:text-[#2A3441]"
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] leading-relaxed pt-0.5">
                    &ldquo;{rev.comment}&rdquo;
                  </p>

                  <div className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono tabular-nums text-right">
                    {new Date(rev.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            ) : (
              <div className="py-10 text-center rounded-2xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] p-6 space-y-2">
                <Star className="h-8 w-8 text-[#D97706]/50 dark:text-[#F59E0B]/50 mx-auto" />
                <h4 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">No reviews yet</h4>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] max-w-xs mx-auto">
                  Be the first to share what you think of this shop!
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setReviewModalOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B6E4F]/10 hover:bg-[#0B6E4F]/15 dark:bg-[#10B981]/15 dark:hover:bg-[#10B981]/20 border border-[#0B6E4F]/20 dark:border-[#10B981]/25 px-3.5 py-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981] transition-colors cursor-pointer"
                  >
                    <span>Write First Review</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ── 6. PAY & GET DATA POPUP MODAL ────────────────────────────────────── */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs transition-opacity"
            onClick={handleCloseBuy}
          />

          <div className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] shadow-xl z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className={`h-[3px] w-full ${carrierMeta(selectedProduct.network).barColor}`} />

            <div className="p-5 space-y-4">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-[#E6E1D8] dark:border-[#2A3441] pb-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      carrierMeta(selectedProduct.network).badgeBg
                    }`}
                  >
                    {carrierMeta(selectedProduct.network).label}
                  </span>
                  <span className="text-xs font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    Buy Data
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCloseBuy}
                  className="p-1 rounded-xl text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Selected Plan Summary */}
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0D1117] p-3.5 border border-[#E6E1D8] dark:border-[#2A3441] flex items-center justify-between">
                <div>
                  <div className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8] leading-tight">
                    {selectedProduct.gbAmount}GB Data Plan
                  </div>
                  <div className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium mt-0.5">
                    {selectedProduct.validity || "Non-Expiry"}
                  </div>
                </div>
                <span className="text-base font-bold text-[#14181F] dark:text-[#F4F6F8] font-mono tabular-nums">
                  GH₵{selectedProduct.price.toFixed(2)}
                </span>
              </div>

              {/* Checkout Form */}
              <form onSubmit={handleProceedCheckout} className="space-y-3.5">
                {/* Recipient Phone */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] flex items-center justify-between">
                    <span>Phone Number</span>
                    <span className="text-[10px] font-normal text-[#5A6270] dark:text-[#98A2B3]">Ghana SIM</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    maxLength={10}
                    required
                    autoFocus
                    placeholder="0241234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className={`w-full rounded-xl border bg-[#FAF9F6] dark:bg-[#0D1117] px-3.5 py-2.5 text-sm font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/50 dark:placeholder:text-[#98A2B3]/50 outline-none transition-colors ${
                      recipientCheck.borderClass ||
                      "border-[#E6E1D8] dark:border-[#2A3441] focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                    }`}
                  />
                  {recipientCheck.message && (
                    <p className="pt-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                      {recipientCheck.message}
                    </p>
                  )}
                  {!recipientCheck.message && recipientCheck.verificationEnabled && recipientCheck.status && (
                    <p
                      className={`pt-0.5 text-[11px] font-semibold ${
                        recipientCheck.status === "verified"
                          ? "text-[#0B6E4F] dark:text-[#10B981]"
                          : recipientCheck.status === "unverified"
                            ? "text-[#D97706] dark:text-[#F59E0B]"
                            : "text-[#5A6270] dark:text-[#98A2B3]"
                      }`}
                    >
                      {recipientCheck.status === "verified"
                        ? "Verified MTN number — can buy any size."
                        : recipientCheck.status === "unverified"
                          ? `Unverified number — up to ${recipientCheck.maxGb}GB.`
                          : `Unknown — up to ${recipientCheck.maxGb}GB.`}
                    </p>
                  )}

                  {/* Carrier detection badge */}
                  {carrierInfo && (
                    <div className="pt-1 flex items-center gap-1.5 text-[11px] font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{carrierInfo.label} number</span>
                    </div>
                  )}
                  <MomoNameLookup phone={phone} network={selectedProduct.network} />
                </div>

                {/* Customer Email */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] flex items-center justify-between">
                    <span>Email <span className="text-rose-500">*</span></span>
                    <span className="text-[10px] font-normal text-[#5A6270] dark:text-[#98A2B3]">For your receipt</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="your-email@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3.5 py-2 text-xs text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/50 dark:placeholder:text-[#98A2B3]/50 focus:border-[#0B6E4F] dark:focus:border-[#10B981] outline-none transition-colors"
                  />
                </div>

                {priceNotice && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-2.5 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-1.5">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{priceNotice}</span>
                  </div>
                )}

                {checkoutError && (
                  <div className="rounded-xl bg-[#DC2626]/10 dark:bg-[#EF4444]/10 border border-[#DC2626]/25 dark:border-[#EF4444]/25 p-2.5 text-xs text-[#DC2626] dark:text-[#EF4444] flex items-start gap-1.5">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                {/* Fee Calculation Breakdown (below inputs) */}
                {(() => {
                  const sellingPesewas = Math.round(selectedProduct.price * 100);
                  const feePesewas = Math.round(sellingPesewas * 0.02);
                  const totalPesewas = sellingPesewas + feePesewas;
                  return (
                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0D1117] p-3 border border-[#E6E1D8] dark:border-[#2A3441] space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3]">
                        <span>Data Price</span>
                        <span className="font-mono tabular-nums">
                          GH₵{selectedProduct.price.toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3]">
                        <span>Fee (2%)</span>
                        <span className="font-mono tabular-nums">
                          GH₵{(feePesewas / 100).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between font-bold text-[#14181F] dark:text-[#F4F6F8] pt-1.5 border-t border-[#E6E1D8] dark:border-[#2A3441]">
                        <span>Total</span>
                        <span className="text-sm text-[#0B6E4F] dark:text-[#10B981] font-mono tabular-nums">
                          GH₵{(totalPesewas / 100).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* Pay Button */}
                <button
                  type="submit"
                  disabled={
                    checkingOut ||
                    recipientCheck.blockedByLimit ||
                    !emailValid ||
                    selectedProduct.available === false ||
                    !isNetEnabled(selectedProduct.network)
                  }
                  className="w-full py-3 bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] font-semibold text-sm rounded-xl transition-colors active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {checkingOut ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Opening MoMo...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      <span className="font-mono tabular-nums">
                        Pay GH₵{((Math.round(selectedProduct.price * 100) + Math.round(Math.round(selectedProduct.price * 100) * 0.02)) / 100).toFixed(2)} with MoMo
                      </span>
                    </>
                  )}
                </button>

                {/* Security Footnote */}
                <div className="text-center pt-1 space-y-1">
                  <p className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] flex items-center justify-center gap-1">
                    <ShieldCheck className="h-3 w-3 text-[#0B6E4F] dark:text-[#10B981]" />
                    <span>Safe MoMo Payment · Fast Data Delivery</span>
                  </p>
                  <p className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">
                    MTN MoMo · Telecel Cash · AT Money
                  </p>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── 7. LEAVE A REVIEW MODAL ─────────────────────────────────────────── */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
            onClick={() => setReviewModalOpen(false)}
          />

          <div className="relative w-full max-w-sm rounded-2xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] p-5 shadow-xl z-10 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E6E1D8] dark:border-[#2A3441] pb-3">
              <h3 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                Write a Review
              </h3>
              <button
                type="button"
                onClick={() => setReviewModalOpen(false)}
                className="p-1 rounded-xl text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {reviewSubmitted ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="h-10 w-10 text-[#0B6E4F] dark:text-[#10B981] mx-auto" />
                <h4 className="text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  Thank you for your review!
                </h4>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  {reviewSubmitFeedback || "Your review was sent and will show once the shop owner approves it."}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReviewModalOpen(false);
                    setReviewSubmitted(false);
                  }}
                  className="mt-3 px-4 py-1.5 bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleReviewSubmit}
                className="space-y-3"
              >
                <div>
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] block mb-1">
                    Your Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => setReviewRating(s)}
                        className="p-1 hover:scale-110 transition-transform cursor-pointer"
                      >
                        <Star
                          className={`h-6 w-6 ${
                            s <= reviewRating
                              ? "fill-[#D97706] text-[#D97706] dark:fill-[#F59E0B] dark:text-[#F59E0B]"
                              : "text-[#E6E1D8] dark:text-[#2A3441]"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Samuel K."
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 py-2 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8]">Comment</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Tell others about delivery speed, prices, etc."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3 text-xs text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981] resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-2.5 bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] disabled:opacity-60 text-white dark:text-[#0D1117] rounded-xl text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  {submittingReview ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    "Submit Review"
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      <PortedNumberWarningModal
        open={!!portedWarning}
        phoneNumber={portedWarning?.phone ?? ""}
        detectedNetwork={portedWarning?.detected ?? ""}
        selectedNetwork={portedWarning?.selected ?? ""}
        onCancel={() => setPortedWarning(null)}
        onConfirmPorted={() => {
          const target = portedWarning?.phone;
          setPortedWarning(null);
          if (target) void executeProceedCheckout(target);
        }}
      />
    </div>
  );
}
