"use client";

import * as React from "react";
import {
  Loader2,
  X,
  ShoppingBag,
  Smartphone,
  Mail,
  ShieldCheck,
  Zap,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ArrowRight,
  Sparkles,
  Flame,
  Check,
  Signal,
  Radio,
  Lock,
} from "lucide-react";
import { NetworkLogo } from "@/components/store/network-logo";
import { NETWORK_BRANDS, ghs } from "@/components/store/brands";
import { MomoNameLookup } from "@/components/paystack/momo-name-lookup";
import { PortedNumberWarningModal } from "@/components/ported-number-warning-modal";
import { checkNetworkPrefixMismatch } from "@/lib/phone-utils";
import { useRecipientMtnCheck } from "@/components/mtn/recipient-verification-badge";
import type { NetworkProvider } from "@/lib/types";

export interface Product {
  packageId: string;
  gbAmount: number;
  name: string;
  price: number; // GHS
  network?: NetworkProvider;
  available?: boolean;
  unavailableReason?: string | null;
}

interface NetworkBuyFormProps {
  slug: string;
  products: Product[];
  network?: NetworkProvider;
  storeName?: string;
  showCarrierFilter?: boolean;
  networkAvailable?: boolean;
  networkUnavailableReason?: string | null;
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
function detectCarrier(phone: string): { network: NetworkProvider; label: string; color: string } | null {
  const clean = phone.replace(/\D/g, "");
  if (clean.length < 3) return null;
  const prefix = clean.slice(0, 3);

  // MTN prefixes: 024, 025, 053, 054, 055, 059
  if (["024", "025", "053", "054", "055", "059"].includes(prefix)) {
    return { network: "MTN", label: "MTN Ghana", color: "#f59e0b" };
  }
  // Telecel prefixes: 020, 050
  if (["020", "050"].includes(prefix)) {
    return { network: "TELECEL", label: "Telecel", color: "#f43f5e" };
  }
  // AirtelTigo prefixes: 027, 057, 026, 056
  if (["027", "057", "026", "056"].includes(prefix)) {
    return { network: "AIRTELTIGO", label: "AT Ghana", color: "#38bdf8" };
  }
  return null;
}

export function NetworkBuyForm({
  slug,
  products: initialProducts,
  network,
  storeName,
  showCarrierFilter = false,
  networkAvailable: initialNetworkAvailable = true,
  networkUnavailableReason: initialNetworkUnavailableReason = null,
}: NetworkBuyFormProps) {
  const [liveProducts, setLiveProducts] = React.useState<Product[]>(initialProducts);
  const [netAvailability, setNetAvailability] = React.useState<Record<string, boolean>>(() =>
    network ? { [normalizeNetKey(network)]: initialNetworkAvailable } : {}
  );
  const [netReasons, setNetReasons] = React.useState<Record<string, string>>(() =>
    network && initialNetworkUnavailableReason
      ? { [normalizeNetKey(network)]: initialNetworkUnavailableReason }
      : {}
  );
  React.useEffect(() => {
    setLiveProducts(initialProducts);
  }, [initialProducts]);
  React.useEffect(() => {
    if (network) {
      const k = normalizeNetKey(network);
      setNetAvailability((prev) => ({ ...prev, [k]: initialNetworkAvailable }));
      if (initialNetworkUnavailableReason) {
        setNetReasons((prev) => ({ ...prev, [k]: initialNetworkUnavailableReason }));
      }
    }
  }, [network, initialNetworkAvailable, initialNetworkUnavailableReason]);

  const isNetEnabled = React.useCallback(
    (net: string) => netAvailability[normalizeNetKey(net)] !== false,
    [netAvailability]
  );
  const getNetReason = React.useCallback(
    (net: string) => netReasons[normalizeNetKey(net)]?.trim() || null,
    [netReasons]
  );

  // Modal & selected bundle state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<Product | null>(null);
  const [priceNotice, setPriceNotice] = React.useState("");
  const [unavailableReason, setUnavailableReason] = React.useState<string | null>(null);

  // Network filter for multi-network view
  const [activeNetwork, setActiveNetwork] = React.useState<string>(network || "MTN");

  // Active capacity filter tab
  const [filterTab, setFilterTab] = React.useState<"all" | "popular" | "light" | "heavy">("all");

  // Customer input state
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [feePercent, setFeePercent] = React.useState(2);
  const [portedWarning, setPortedWarning] = React.useState<{
    phone: string;
    detected: string;
    selected: string;
  } | null>(null);

  React.useEffect(() => {
    fetch("/api/payments/config")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.feePercent === "number") setFeePercent(d.feePercent);
      })
      .catch(() => {});
  }, []);

  const phoneInputRef = React.useRef<HTMLInputElement>(null);

  // Restore saved email/phone from previous checkout on mount
  React.useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("storefront_customer_email");
      if (savedEmail) setEmail(savedEmail);
      const savedPhone = localStorage.getItem("storefront_customer_phone");
      if (savedPhone) setPhone(savedPhone.replace(/\D/g, "").slice(0, 10));
    } catch {
      // Ignore localStorage read errors
    }
  }, []);

  // Handle escape key & body scroll lock when modal is open
  React.useEffect(() => {
    if (!modalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) {
        setModalOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      phoneInputRef.current?.focus();
    }, 150);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
      clearTimeout(timer);
    };
  }, [modalOpen, busy]);

  const phoneValid = /^0\d{9}$/.test(phone.trim());
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const detectedCarrier = React.useMemo(() => detectCarrier(phone), [phone]);
  const recipientCheck = useRecipientMtnCheck(
    phone,
    selected?.network ?? network,
    selected?.gbAmount
  );

  const syncLiveProducts = React.useCallback(async () => {
    try {
      const qs = network ? `?network=${encodeURIComponent(network)}` : "";
      const res = await fetch(`/api/store/${slug}/products${qs}`, { cache: "no-store" });
      if (res.status === 404) {
        setUnavailableReason("This store is currently unavailable or has been disabled.");
        setModalOpen(false);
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
        setModalOpen(false);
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
      const fresh: Product[] = data.products;
      setLiveProducts(fresh);
      setSelected((prev) => {
        if (!prev) return prev;
        const match = fresh.find((p) => p.packageId === prev.packageId);
        if (!match) {
          setError("This bundle or network is currently unavailable. Please choose another option.");
          return prev;
        }
        const netName = match.network || network || "";
        const netKey = normalizeNetKey(netName);
        const netOff = nextMap ? nextMap[netKey] === false : match.available === false;
        if (netOff) {
          const r = nextReasons?.[netKey]?.trim() || match.unavailableReason || null;
          const label =
            (netName && NETWORK_BRANDS[netName as NetworkProvider]?.label) || netName;
          setError(
            r
              ? `${label} is currently unavailable: ${r}.`
              : `${label} is currently turned off. Please try again later.`
          );
          return { ...match, available: false, unavailableReason: r };
        }
        if (Math.abs(match.price - prev.price) >= 0.01) {
          setPriceNotice(
            `Price updated from GHS ${prev.price.toFixed(2)} to GHS ${match.price.toFixed(2)}. Please review before paying.`
          );
          return match;
        }
        return prev;
      });
    } catch {
      // ignore transient background sync errors
    }
  }, [slug, network]);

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

  const openCheckout = (product: Product) => {
    const pkgNet = product.network || network || "MTN";
    if (product.available === false || !isNetEnabled(pkgNet)) return;
    setSelected(product);
    setError("");
    setPriceNotice("");
    setModalOpen(true);
    void syncLiveProducts();
  };

  const closeCheckout = () => {
    if (busy) return;
    setModalOpen(false);
    setPriceNotice("");
  };

  async function executeBuy(cleanPhone: string) {
    if (!selected) return;
    setBusy(true);
    setError("");

    try {
      try {
        localStorage.setItem("storefront_customer_email", email.trim().toLowerCase());
        localStorage.setItem("storefront_customer_phone", cleanPhone);
      } catch {}

      const res = await fetch(`/api/store/${slug}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selected.packageId,
          customerPhone: cleanPhone,
          customerEmail: email.trim().toLowerCase(),
          expectedPrice: selected.price,
        }),
      });

      const data = await res.json();
      if (res.status === 409 && data?.code === "PRICE_CHANGED") {
        await syncLiveProducts();
        setPriceNotice(data.error || "Price has changed. Prices have been updated.");
        setBusy(false);
        return;
      }
      if (!res.ok) throw new Error(data.error ?? "Could not start payment");

      window.location.href = data.authorizationUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start payment");
      setBusy(false);
    }
  }

  async function handleBuy(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;

    if (!phoneValid) {
      setError("Enter a valid 10-digit number starting with 0, e.g. 0241234567");
      phoneInputRef.current?.focus();
      return;
    }
    if (recipientCheck.blockedByLimit) {
      setError(
        recipientCheck.message ||
          `Unknown or unverified numbers cannot buy more than ${recipientCheck.maxGb}GB`
      );
      phoneInputRef.current?.focus();
      return;
    }
    if (!emailValid) {
      setError("A valid email address is required to receive your payment confirmation and receipt.");
      return;
    }

    const check = checkNetworkPrefixMismatch(phone.trim(), selected.network ?? network ?? "");
    if (check.mismatch) {
      setPortedWarning({
        phone: check.normalized,
        detected: check.detectedLabel,
        selected: check.selectedLabel,
      });
      return;
    }

    await executeBuy(phone.trim());
  }

  // Filter products based on selected network & size tab
  const filteredProducts = React.useMemo(() => {
    let list = liveProducts;
    if (activeNetwork !== "ALL") {
      list = list.filter((p) => (p.network || network) === activeNetwork);
    }
    if (filterTab === "popular") {
      list = list.filter((p) => [5, 10, 15, 20].includes(p.gbAmount) || list.length <= 4);
    } else if (filterTab === "light") {
      list = list.filter((p) => p.gbAmount < 5);
    } else if (filterTab === "heavy") {
      list = list.filter((p) => p.gbAmount >= 10);
    }
    return list.sort((a, b) => a.gbAmount - b.gbAmount || a.price - b.price);
  }, [liveProducts, network, activeNetwork, filterTab]);

  const targetNetwork = selected?.network || network || "MTN";
  const targetBrand = NETWORK_BRANDS[targetNetwork];
  const fee = selected ? Math.round(selected.price * (feePercent / 100) * 100) / 100 : 0;
  const total = selected ? Math.round((selected.price + fee) * 100) / 100 : 0;

  // Check if detected recipient phone number matches selected bundle's network
  const carrierMismatch =
    detectedCarrier &&
    targetNetwork &&
    detectedCarrier.network !== targetNetwork &&
    phoneValid;

  if (unavailableReason) {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-8 text-center">
        <AlertCircle className="mx-auto h-7 w-7 text-[#D97706] dark:text-[#F59E0B]" />
        <h3 className="mt-3 text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
          Orders Paused
        </h3>
        <p className="mt-1.5 text-xs text-[#5A6270] dark:text-[#98A2B3]">{unavailableReason}</p>
        <p className="mt-3 text-[11px] font-mono text-[#5A6270] dark:text-[#98A2B3]">
          Checking again soon…
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ── MULTI-CARRIER FILTER SWITCHBOARD (IF APPLICABLE) ────────────────── */}
      {showCarrierFilter && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
          {[
            { id: "MTN", label: "MTN Ghana" },
            { id: "TELECEL", label: "Telecel" },
            { id: "AIRTELTIGO", label: "AT iShare" },
          ].map((c) => {
            const active = activeNetwork === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveNetwork(c.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                    : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      )}

      {/* ── CAPACITY FILTER PILLS TOOLBAR ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-[#E6E1D8] dark:border-[#2A3441] pb-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none -mx-1 px-1 sm:mx-0 sm:px-0">
          <button
            type="button"
            onClick={() => setFilterTab("all")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filterTab === "all"
                ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
            }`}
          >
            All Sizes ({liveProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("popular")}
            className={`flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filterTab === "popular"
                ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
            }`}
          >
            <Flame className={`h-3.5 w-3.5 ${filterTab === "popular" ? "text-[#FBBF24]" : "text-[#D97706] dark:text-[#F59E0B]"}`} />
            <span>Popular (5GB–20GB)</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("light")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filterTab === "light"
                ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
            }`}
          >
            Small (&lt; 5GB)
          </button>
          <button
            type="button"
            onClick={() => setFilterTab("heavy")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filterTab === "heavy"
                ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                : "border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
            }`}
          >
            Big (25GB+)
          </button>
        </div>

        <span className="text-xs font-mono text-[#0B6E4F] dark:text-[#10B981] flex items-center gap-1.5 self-start sm:self-auto">
          <Zap className="h-3.5 w-3.5" /> Fast Data Delivery
        </span>
      </div>

      {/* ── UNAVAILABLE NETWORK BANNER ─────────────────────────────────────── */}
      {(() => {
        const currentNet = network || activeNetwork;
        if (!currentNet || isNetEnabled(currentNet)) return null;
        const label =
          NETWORK_BRANDS[currentNet as NetworkProvider]?.label || currentNet;
        const reason = getNetReason(currentNet);
        return (
          <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-rose-700 dark:text-rose-300">
                  {label}
                </span>
                <span className="inline-flex items-center rounded-md bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Unavailable
                </span>
              </div>
              <p className="mt-1 text-xs text-rose-700/90 dark:text-rose-300/90">
                {reason || "This network is currently turned off. Please try again later."}
              </p>
            </div>
          </div>
        );
      })()}

      {/* ── PACKAGE CARDS GRID ──────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {filteredProducts.map((p) => {
          const isPopular = [5, 10, 20].includes(p.gbAmount);
          const pkgNetwork = p.network || network || "MTN";
          const pkgBrand = NETWORK_BRANDS[pkgNetwork];
          const pkgAvailable = p.available !== false && isNetEnabled(pkgNetwork);

          return (
            <div
              key={p.packageId}
              onClick={() => pkgAvailable && openCheckout(p)}
              aria-disabled={!pkgAvailable}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border bg-white dark:bg-[#151B23] p-4 sm:p-5 transition-all duration-150 ${
                pkgAvailable
                  ? `hover:-translate-y-0.5 hover:border-[#0B6E4F]/60 dark:hover:border-[#10B981]/60 hover:shadow-sm active:scale-[0.98] cursor-pointer ${
                      isPopular
                        ? "border-[#0B6E4F]/40 dark:border-[#10B981]/40"
                        : "border-[#E6E1D8] dark:border-[#2A3441]"
                    }`
                  : "border-rose-200 dark:border-rose-900/50 opacity-60 cursor-not-allowed"
              }`}
            >
              {/* Top Row: Network Logo + Non-Expiry Badge */}
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <NetworkLogo
                    network={pkgNetwork}
                    className="h-7 w-7 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0"
                  />
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F2EFE9] dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3] truncate">
                    <Check className="h-2.5 w-2.5 text-[#0B6E4F] dark:text-[#10B981] shrink-0" />
                    Never Expires
                  </span>
                </div>
                {!pkgAvailable ? (
                  <span className="inline-flex items-center rounded-full bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                    Unavailable
                  </span>
                ) : isPopular ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#D97706]/10 border border-[#D97706]/30 px-2 py-0.5 text-[10px] font-bold text-[#D97706] dark:text-[#F59E0B]">
                    <Sparkles className="h-2.5 w-2.5" /> Popular
                  </span>
                ) : (
                  <span className="text-[10px] font-mono text-[#5A6270] dark:text-[#98A2B3]">
                    {pkgBrand?.label || pkgNetwork}
                  </span>
                )}
              </div>

              {/* Data Size Display */}
              <div className="my-4 text-center sm:text-left">
                <div className="flex items-baseline justify-center sm:justify-start gap-1">
                  <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-[#14181F] dark:text-[#F4F6F8] group-hover:text-[#0B6E4F] dark:group-hover:text-[#10B981] transition-colors">
                    {p.gbAmount}
                  </span>
                  <span className="text-sm font-bold text-[#0B6E4F] dark:text-[#10B981]">GB</span>
                </div>
                <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-medium mt-1 truncate">
                  {p.name || `${pkgBrand?.label || pkgNetwork} ${p.gbAmount}GB`}
                </p>
              </div>

              {/* Price & Action Button */}
              <div className="pt-3 border-t border-[#E6E1D8] dark:border-[#2A3441] flex items-center justify-between">
                <div>
                  <span className="text-[9px] font-semibold uppercase text-[#5A6270] dark:text-[#98A2B3] block leading-tight">Price</span>
                  <span className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8]">
                    ₵{p.price.toFixed(2)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={!pkgAvailable}
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition-transform ${
                    pkgAvailable
                      ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117] group-hover:scale-105"
                      : "bg-[#F2EFE9] dark:bg-[#1D2530] text-[#5A6270] cursor-not-allowed"
                  }`}
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-12 text-center text-sm text-[#5A6270] dark:text-[#98A2B3]">
          No data plans match this filter.
        </div>
      )}

      {/* ── BUY DATA CHECKOUT POPUP MODAL ──────────────────────────────────── */}
      {modalOpen && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          {/* Backdrop Blur */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity animate-in fade-in duration-200"
            onClick={closeCheckout}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] shadow-xl animate-in zoom-in-95 duration-200"
          >
            {/* Modal Header */}
            <div className="relative flex items-center justify-between border-b border-[#E6E1D8] dark:border-[#2A3441] p-5 sm:p-6 bg-[#FAF9F6] dark:bg-[#0D1117]">
              <div className="flex items-center gap-3">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl ${targetBrand?.tile ?? "bg-[#0B6E4F] text-white"} border border-[#E6E1D8] dark:border-[#2A3441]`}>
                  <NetworkLogo network={targetNetwork} className="h-full w-full object-contain" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    Buy Data
                  </h3>
                  <p className="text-xs text-[#5A6270] dark:text-[#98A2B3] font-mono">
                    {storeName ? `${storeName} · ` : ""}Fast MoMo delivery
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeCheckout}
                disabled={busy}
                className="rounded-xl p-2 text-[#5A6270] dark:text-[#98A2B3] transition-colors hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] hover:text-[#14181F] dark:hover:text-[#F4F6F8] disabled:opacity-50 cursor-pointer"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleBuy} className="p-5 sm:p-6 space-y-4">
              {/* Selected Bundle Summary Banner */}
              <div className="rounded-2xl border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#0B6E4F]/5 dark:bg-[#10B981]/10 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#0B6E4F] dark:text-[#10B981] flex items-center gap-1.5">
                      <Signal className="h-3 w-3" /> Selected Plan
                    </span>
                    <p className="text-lg font-bold text-[#14181F] dark:text-[#F4F6F8] mt-0.5">
                      {targetBrand?.label ? `${targetBrand.label} ` : ""}{selected.gbAmount}GB Non-Expiry
                    </p>
                    <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3] font-mono mt-0.5">Fast delivery</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-semibold text-[#5A6270] dark:text-[#98A2B3] block uppercase">Price</span>
                    <span className="text-2xl font-bold font-mono tabular-nums text-[#0B6E4F] dark:text-[#10B981]">
                      ₵{selected.price.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Recipient Phone Input with Live Carrier Prefix Detection */}
              <div className="space-y-1.5">
                <label htmlFor="customerPhone" className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Smartphone className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" /> Phone Number
                  </span>
                  {detectedCarrier && (
                    <span
                      className="text-[10px] font-bold font-mono px-2 py-0.5 rounded-full border"
                      style={{
                        backgroundColor: `${detectedCarrier.color}15`,
                        borderColor: `${detectedCarrier.color}40`,
                        color: detectedCarrier.color,
                      }}
                    >
                      {detectedCarrier.label}
                    </span>
                  )}
                </label>
                <input
                  ref={phoneInputRef}
                  id="customerPhone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="0241234567"
                  maxLength={10}
                  required
                  disabled={busy}
                  className={`w-full h-11 rounded-xl border bg-[#FAF9F6] dark:bg-[#0D1117] px-3.5 text-base font-bold font-mono tabular-nums text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/50 dark:placeholder:text-[#98A2B3]/50 focus:outline-none transition-colors ${
                    recipientCheck.borderClass ||
                    "border-[#E6E1D8] dark:border-[#2A3441] focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                  }`}
                />
                {recipientCheck.message && (
                  <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    {recipientCheck.message}
                  </p>
                )}
                {!recipientCheck.message && recipientCheck.verificationEnabled && recipientCheck.status && (
                  <p
                    className={`text-[11px] font-semibold ${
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

                {carrierMismatch && (
                  <p className="text-[11px] text-[#D97706] dark:text-[#F59E0B] flex items-center gap-1 mt-1 font-mono">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    Check number: looks like {detectedCarrier?.label}, but plan is {targetBrand?.label}.
                  </p>
                )}
                <MomoNameLookup phone={phone} network={selected.network ?? network} />
              </div>

              {/* Paystack Receipt Email Input */}
              <div className="space-y-1.5">
                <label htmlFor="customerEmail" className="text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" /> Email <span className="text-rose-500">*</span>
                  </span>
                  <span className="text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono">For your receipt</span>
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  required
                  disabled={busy}
                  className="w-full h-11 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3.5 text-xs font-medium text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/50 dark:placeholder:text-[#98A2B3]/50 focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:outline-none transition-colors"
                />
              </div>

              {/* Price Breakdown Telemetry */}
              <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3 text-xs space-y-1.5 font-mono">
                <div className="flex justify-between text-[#5A6270] dark:text-[#98A2B3]">
                  <span>Data Price</span>
                  <span className="text-[#14181F] dark:text-[#F4F6F8] tabular-nums">₵{selected.price.toFixed(2)}</span>
                </div>
                {feePercent > 0 && (
                  <div className="flex justify-between text-[#5A6270] dark:text-[#98A2B3]">
                    <span>MoMo Fee ({feePercent}%)</span>
                    <span className="text-[#14181F] dark:text-[#F4F6F8] tabular-nums">₵{fee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-[#14181F] dark:text-[#F4F6F8] pt-1.5 border-t border-[#E6E1D8] dark:border-[#2A3441] text-sm">
                  <span className="uppercase text-[11px] text-[#5A6270] dark:text-[#98A2B3]">Total to Pay</span>
                  <span className="text-[#0B6E4F] dark:text-[#10B981] tabular-nums text-base">₵{total.toFixed(2)}</span>
                </div>
              </div>

              {/* Price Change Notice */}
              {priceNotice && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{priceNotice}</span>
                </div>
              )}

              {/* Error Banner */}
              {error && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-800/50 bg-rose-50 dark:bg-rose-950/30 p-3 text-xs text-rose-700 dark:text-rose-400 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 flex flex-col gap-2.5">
                <button
                  type="submit"
                  disabled={
                    busy ||
                    !phoneValid ||
                    !emailValid ||
                    recipientCheck.blockedByLimit ||
                    selected.available === false ||
                    !isNetEnabled(targetNetwork)
                  }
                  className="inline-flex w-full h-11 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-sm font-semibold text-white dark:text-[#0D1117] transition-colors active:scale-[0.99] disabled:opacity-40 cursor-pointer"
                >
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Opening MoMo...
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4" />
                      Pay ₵{total.toFixed(2)} with MoMo
                    </>
                  )}
                </button>

                <p className="text-center text-[10px] text-[#5A6270] dark:text-[#98A2B3] font-mono flex items-center justify-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0B6E4F] dark:text-[#10B981]" />
                  Safe MoMo Payment · Fast Data Delivery
                </p>
              </div>
            </form>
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
          if (target) void executeBuy(target);
        }}
      />
    </div>
  );
}
