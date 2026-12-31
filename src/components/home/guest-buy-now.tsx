"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserPlus,
  X,
  AlertCircle,
  MessageCircle,
} from "lucide-react";
import { NetworkLogo } from "@/components/store/network-logo";

export interface PublicBundlePackage {
  id: string;
  network: string;
  name: string;
  gbAmount: number;
  description: string | null;
  price: number;
  available: boolean;
  unavailableReason: string | null;
}

interface GuestBuyNowProps {
  packages: PublicBundlePackage[];
  feePercent?: number;
  whatsappChannelUrl?: string | null;
  networkAvailability: {
    mtn: boolean;
    telecel: boolean;
    airteltigo: boolean;
    airteltigoBigtime: boolean;
  };
}

type NetworkTab = "MTN" | "TELECEL" | "AIRTELTIGO" | "AIRTELTIGO_BIGTIME";

const NETWORK_TABS: Array<{
  key: NetworkTab;
  label: string;
  shortLabel: string;
  dotClass: string;
  activeTabClass: string;
  badgeClass: string;
  accentTextClass: string;
}> = [
  {
    key: "MTN",
    label: "MTN",
    shortLabel: "MTN",
    dotClass: "bg-[#D97706]",
    activeTabClass:
      "bg-[#D97706] text-white border-[#D97706] shadow-xs",
    badgeClass:
      "bg-[#FEF3C7] text-[#92400E] border-[#FDE68A] dark:bg-[#F59E0B]/15 dark:text-[#FBBF24] dark:border-[#F59E0B]/30",
    accentTextClass: "text-[#B45309] dark:text-[#FBBF24]",
  },
  {
    key: "TELECEL",
    label: "Telecel",
    shortLabel: "Telecel",
    dotClass: "bg-rose-500",
    activeTabClass:
      "bg-rose-600 text-white border-rose-600 shadow-xs",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
    accentTextClass: "text-rose-600 dark:text-rose-400",
  },
  {
    key: "AIRTELTIGO",
    label: "AT iShare",
    shortLabel: "AT iShare",
    dotClass: "bg-[#0B6E4F] dark:bg-[#10B981]",
    activeTabClass:
      "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#042419] border-[#0B6E4F] dark:border-[#10B981] shadow-xs",
    badgeClass:
      "bg-[#E8F5F0] text-[#0B6E4F] border-[#A7F3D0] dark:bg-[#10B981]/15 dark:text-[#34D399] dark:border-[#10B981]/30",
    accentTextClass: "text-[#0B6E4F] dark:text-[#10B981]",
  },
  {
    key: "AIRTELTIGO_BIGTIME",
    label: "AT Big Time",
    shortLabel: "AT Big Time",
    dotClass: "bg-sky-500",
    activeTabClass:
      "bg-sky-600 text-white border-sky-600 shadow-xs",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    accentTextClass: "text-sky-600 dark:text-sky-400",
  },
];

function normalizeTab(network: string): NetworkTab {
  const upper = network.toUpperCase().trim().replace(/[\s-]+/g, "_");
  if (upper.includes("TELECEL") || upper.includes("VODAFONE")) return "TELECEL";
  if (
    upper === "AIRTELTIGO_BIGTIME" ||
    upper === "AT_BIGTIME" ||
    upper === "AIRTELTIGO_BIG_TIME" ||
    upper === "AT_BIG_TIME" ||
    upper.includes("BIGTIME") ||
    upper.includes("BIG_TIME")
  ) {
    return "AIRTELTIGO_BIGTIME";
  }
  if (upper.includes("AIRTEL") || upper.includes("TIGO") || upper === "AT" || upper.includes("ISHARE")) {
    return "AIRTELTIGO";
  }
  return "MTN";
}

export function GuestBuyNow({
  packages,
  feePercent = 0,
  whatsappChannelUrl = null,
  networkAvailability,
}: GuestBuyNowProps) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [selectedNetwork, setSelectedNetwork] = useState<NetworkTab>("MTN");
  const [selectedPkg, setSelectedPkg] = useState<PublicBundlePackage | null>(null);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Payment return receipt modal state
  const [receiptState, setReceiptState] = useState<{
    open: boolean;
    loading: boolean;
    success: boolean;
    reference: string;
    message?: string;
    order?: {
      id: number;
      phoneNumber: string;
      network: string;
      gbAmount: number;
      amount: number;
      status: string;
    };
  }>({ open: false, loading: false, success: false, reference: "" });

  useEffect(() => {
    const guestPayment = searchParams.get("guest_payment");
    const ref = searchParams.get("reference") || searchParams.get("trxref") || "";
    if (!guestPayment || !ref) return;

    let cancelled = false;
    setReceiptState({
      open: true,
      loading: true,
      success: guestPayment === "success",
      reference: ref,
    });

    fetch(`/api/public/guest-checkout/verify?reference=${encodeURIComponent(ref)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok && data.success && Array.isArray(data.orders) && data.orders.length > 0) {
          setReceiptState({
            open: true,
            loading: false,
            success: true,
            reference: ref,
            order: data.orders[0],
          });
        } else {
          setReceiptState({
            open: true,
            loading: false,
            success: false,
            reference: ref,
            message: data.error || "Payment could not be confirmed yet.",
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setReceiptState({
          open: true,
          loading: false,
          success: false,
          reference: ref,
          message: "Could not check your payment status. Please try again.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const packagesByNetwork = useMemo(() => {
    const grouped: Record<NetworkTab, PublicBundlePackage[]> = {
      MTN: [],
      TELECEL: [],
      AIRTELTIGO: [],
      AIRTELTIGO_BIGTIME: [],
    };
    const seenGb: Record<NetworkTab, Set<number>> = {
      MTN: new Set(),
      TELECEL: new Set(),
      AIRTELTIGO: new Set(),
      AIRTELTIGO_BIGTIME: new Set(),
    };
    for (const pkg of packages) {
      const tab = normalizeTab(pkg.network);
      if (seenGb[tab].has(pkg.gbAmount)) continue;
      seenGb[tab].add(pkg.gbAmount);
      grouped[tab].push(pkg);
    }
    return grouped;
  }, [packages]);

  const visiblePackages = packagesByNetwork[selectedNetwork];
  const activeTabMeta =
    NETWORK_TABS.find((t) => t.key === selectedNetwork) ?? NETWORK_TABS[0];

  const isSelectedNetworkOnline =
    selectedNetwork === "MTN"
      ? networkAvailability.mtn
      : selectedNetwork === "TELECEL"
      ? networkAvailability.telecel
      : selectedNetwork === "AIRTELTIGO_BIGTIME"
      ? networkAvailability.airteltigoBigtime
      : networkAvailability.airteltigo;

  function openCheckoutModal(pkg: PublicBundlePackage) {
    setSelectedPkg(pkg);
    setErrorMsg(null);
  }

  function closeCheckoutModal() {
    if (submitting) return;
    setSelectedPkg(null);
    setErrorMsg(null);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPkg || submitting) return;

    setErrorMsg(null);
    const cleanPhone = phoneNumber.replace(/\D/g, "");
    if (cleanPhone.length !== 10 || !cleanPhone.startsWith("0")) {
      setErrorMsg("Please enter a valid 10-digit Ghana phone number (e.g. 0241234567).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/guest-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: selectedPkg.id,
          phoneNumber: cleanPhone,
          email: email.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(data.error || "Could not start payment. Please check your number and try again.");
        setSubmitting(false);
        return;
      }
      if (data.authorizationUrl) {
        window.location.href = data.authorizationUrl;
        return;
      }
      setErrorMsg("Payment link was not returned. Please try again.");
      setSubmitting(false);
    } catch {
      setErrorMsg("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  return (
    <section
      id="buy-now"
      className="border-t border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] px-4 sm:px-6 py-14 sm:py-16 scroll-mt-16"
    >
      <div className="mx-auto max-w-5xl">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 py-1 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981] mb-3">
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Buy Without Signing In</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
              Buy Data Now
            </h2>
            <p className="mt-1 text-sm text-[#5A6270] dark:text-[#98A2B3]">
              Pick a network, choose a plan, and pay with MoMo. No account needed.
            </p>
          </div>

          {/* Network Tabs — MTN pre-selected with Network Icons */}
          <div
            role="tablist"
            aria-label="Choose mobile network"
            className="grid grid-cols-2 sm:inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-1.5 w-full sm:w-auto"
          >
            {NETWORK_TABS.map((tab) => {
              const active = selectedNetwork === tab.key;
              const count = packagesByNetwork[tab.key].length;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedNetwork(tab.key)}
                  className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-sm font-semibold border transition-all cursor-pointer ${
                    active
                      ? tab.activeTabClass
                      : "border-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530]"
                  }`}
                >
                  <NetworkLogo
                    network={tab.key}
                    className="h-5 w-5 sm:h-6 sm:w-6 rounded-md shadow-2xs ring-1 ring-black/10 shrink-0"
                  />
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={`hidden sm:inline text-[11px] font-mono ${
                      active ? "opacity-85" : "text-[#7A828F] dark:text-[#6B7585]"
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Network Offline Notice */}
        {!isSelectedNetworkOnline && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-[#FDE68A] dark:border-[#F59E0B]/30 bg-[#FEF3C7] dark:bg-[#F59E0B]/10 px-4 py-3 text-xs sm:text-sm font-medium text-[#92400E] dark:text-[#FBBF24]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              {activeTabMeta.label} orders are paused right now. You can still check other networks.
            </span>
          </div>
        )}

        {/* Data Bundle Grid */}
        {visiblePackages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-10 text-center">
            <p className="font-display text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
              No {activeTabMeta.label} plans available right now
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3]">
              Try selecting another network tab above or check back shortly.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {visiblePackages.map((pkg) => {
              const disabled = !pkg.available;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => openCheckoutModal(pkg)}
                  className={`group text-left rounded-2xl border p-4 sm:p-5 transition-all flex flex-col justify-between ${
                    disabled
                      ? "border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] opacity-60 cursor-not-allowed"
                      : "border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] hover:border-[#0B6E4F] dark:hover:border-[#10B981] hover:bg-[#FFFFFF] dark:hover:bg-[#1D2530] cursor-pointer active:scale-[0.99]"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <NetworkLogo
                        network={pkg.network}
                        className="h-8 w-8 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0"
                      />
                      <span className="text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3] shrink-0">
                        No Expiry
                      </span>
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="font-mono text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14181F] dark:text-[#F4F6F8]">
                        {pkg.gbAmount}
                      </span>
                      <span className={`text-sm font-bold ${activeTabMeta.accentTextClass}`}>
                        GB
                      </span>
                    </div>

                    <p className="mt-1 text-xs font-medium text-[#5A6270] dark:text-[#98A2B3] line-clamp-1">
                      {pkg.name}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E6E1D8] dark:border-[#2A3441] flex items-center justify-between gap-2">
                    <div>
                      <span className="block text-[10px] font-medium text-[#7A828F] dark:text-[#6B7585]">
                        Price
                      </span>
                      <span className="font-mono text-sm sm:text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                        GHS {pkg.price.toFixed(2)}
                      </span>
                    </div>

                    <span className="inline-flex h-8 items-center gap-1 rounded-xl bg-[#0B6E4F] group-hover:bg-[#08563D] dark:bg-[#10B981] dark:group-hover:bg-[#34D399] px-3 text-xs font-semibold text-white dark:text-[#042419] transition-colors">
                      {disabled ? "Paused" : "Buy"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Register Underneath CTA */}
        <div className="mt-10 rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] dark:text-[#10B981]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Save more on every bundle</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
              Want lower prices or your own data shop?
            </h3>
            <p className="text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3] max-w-xl">
              Open a free NimohDollar account or sign up for an Agent account to get cheaper reseller prices, bulk sending, and your own shop link.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/register"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-5 text-xs sm:text-sm font-semibold text-white dark:text-[#042419] transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              <span>Open Free Account</span>
            </Link>
            <Link
              href="/agent/register"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] px-5 text-xs sm:text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors"
            >
              <span>Agent Account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* Guest Checkout Pop-up Modal */}
      {selectedPkg && (() => {
        const basePrice = selectedPkg.price;
        const calcFee =
          feePercent > 0 ? Math.round(basePrice * (feePercent / 100) * 100) / 100 : 0;
        const totalToPay = Math.round((basePrice + calcFee) * 100) / 100;
        return (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-checkout-title"
          onClick={closeCheckoutModal}
        >
          <div
            className="w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-5 sm:p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${activeTabMeta.badgeClass}`}
                >
                  {activeTabMeta.label} · {selectedPkg.gbAmount}GB
                </span>
                <h3
                  id="guest-checkout-title"
                  className="mt-2 font-display text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]"
                >
                  Buy {selectedPkg.gbAmount}GB Data
                </h3>
                <p className="text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  Enter your phone number first, check the total below, and pay.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCheckoutModal}
                aria-label="Close modal"
                className="rounded-xl p-1.5 text-[#5A6270] hover:bg-[#F2EFE9] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCheckout} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="guest-phone"
                  className="block text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] mb-1.5"
                >
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A828F]" />
                  <input
                    id="guest-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="0[0-9]{9}"
                    required
                    autoFocus
                    value={phoneNumber}
                    onChange={(e) =>
                      setPhoneNumber(e.target.value.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="e.g. 0241234567"
                    className="h-11 w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] pl-10 pr-3.5 text-sm font-mono text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#0B6E4F] dark:focus:ring-[#10B981]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="guest-email"
                  className="block text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] mb-1.5"
                >
                  Email <span className="font-normal text-[#5A6270] dark:text-[#98A2B3]">(Optional — for receipt)</span>
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A828F]" />
                  <input
                    id="guest-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] pl-10 pr-3.5 text-sm text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#7A828F] focus:outline-none focus:ring-2 focus:ring-[#0B6E4F] dark:focus:ring-[#10B981]"
                  />
                </div>
              </div>

              {/* Paystack Fee & Total Calculation Below Inputs */}
              <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3]">
                  <span>{selectedPkg.name} ({selectedPkg.gbAmount}GB)</span>
                  <span className="font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                    GHS {basePrice.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3]">
                  <span>Paystack Fee ({feePercent > 0 ? `${feePercent}%` : "0%"})</span>
                  <span className="font-mono font-medium text-[#14181F] dark:text-[#F4F6F8]">
                    GHS {calcFee.toFixed(2)}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#E6E1D8] dark:border-[#2A3441] flex items-center justify-between">
                  <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">Total to Pay</span>
                  <span className="font-mono text-base font-bold text-[#0B6E4F] dark:text-[#10B981]">
                    GHS {totalToPay.toFixed(2)}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-sm font-semibold text-white dark:text-[#042419] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Starting Payment...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    <span>Pay GHS {totalToPay.toFixed(2)} &amp; Get Data</span>
                  </>
                )}
              </button>

              <p className="text-center text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                Safe MoMo &amp; card payment. Want cheaper rates?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-[#0B6E4F] dark:text-[#10B981] hover:underline"
                >
                  Open an account
                </Link>
              </p>
            </form>
          </div>
        </div>
        );
      })()}

      {/* Payment Return Receipt Modal */}
      {receiptState.open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-6 shadow-xl text-center">
            {receiptState.loading ? (
              <div className="py-8 space-y-3">
                <Loader2 className="h-8 w-8 animate-spin text-[#0B6E4F] dark:text-[#10B981] mx-auto" />
                <p className="font-display text-base font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  Checking your payment...
                </p>
              </div>
            ) : receiptState.success && receiptState.order ? (
              <div className="space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F5F0] dark:bg-[#10B981]/15 text-[#0B6E4F] dark:text-[#10B981]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    Order Received!
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3]">
                    Your data bundle is on its way to{" "}
                    <span className="font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      {receiptState.order.phoneNumber}
                    </span>
                    .
                  </p>
                </div>
                <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-4 text-left text-xs space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[#5A6270] dark:text-[#98A2B3]">Network</span>
                    <span className="font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      {receiptState.order.network}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A6270] dark:text-[#98A2B3]">Data Plan</span>
                    <span className="font-mono font-semibold text-[#14181F] dark:text-[#F4F6F8]">
                      {receiptState.order.gbAmount}GB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A6270] dark:text-[#98A2B3]">Amount Paid</span>
                    <span className="font-mono font-semibold text-[#0B6E4F] dark:text-[#10B981]">
                      GHS {Number(receiptState.order.amount).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5A6270] dark:text-[#98A2B3]">Reference</span>
                    <span className="font-mono text-[11px] text-[#14181F] dark:text-[#F4F6F8]">
                      {receiptState.reference}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptState({ open: false, loading: false, success: false, reference: "" });
                    router.replace("/");
                  }}
                  className="w-full h-10 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-sm font-semibold text-white dark:text-[#042419] transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-[#14181F] dark:text-[#F4F6F8]">
                    Payment Not Completed
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#5A6270] dark:text-[#98A2B3]">
                    {receiptState.message || "Your payment was cancelled or not completed."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptState({ open: false, loading: false, success: false, reference: "" });
                    router.replace("/");
                  }}
                  className="w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating WhatsApp Channel Bubble */}
      {whatsappChannelUrl && (
        <a
          href={whatsappChannelUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Join our WhatsApp Channel"
          className="fixed bottom-20 left-4 sm:bottom-5 sm:left-5 z-30 inline-flex items-center gap-2 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white px-4 py-2.5 text-xs font-bold shadow-lg ring-2 ring-white/90 dark:ring-[#0D1117] transition-all hover:scale-105 active:scale-95"
        >
          <MessageCircle className="h-4 w-4 shrink-0 fill-white/20" />
          <span>WhatsApp Channel</span>
        </a>
      )}
    </section>
  );
}
