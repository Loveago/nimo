"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  Phone,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  WifiOff,
  CreditCard,
  Loader2,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  X,
  ShoppingCart,
  Trash2,
  Plus,
  Wallet,
} from "lucide-react";
import { useToast } from "@/components/toast";
import { NetworkLogo } from "@/components/store/network-logo";
import { MomoNameLookup } from "@/components/paystack/momo-name-lookup";
import { PaymentUnavailableModal } from "@/components/billing/payment-unavailable-modal";
import { PortedNumberWarningModal } from "@/components/ported-number-warning-modal";
import { checkNetworkPrefixMismatch } from "@/lib/phone-utils";
import { useRecipientMtnCheck } from "@/components/mtn/recipient-verification-badge";
import { formatGHS } from "@/lib/types";

type Network = string;

interface DataPackage {
  id: string;
  network: string;
  name: string;
  gbAmount: number;
  description: string | null;
  price: number | null;
  retailPriceGHS: number | null;
  available?: boolean;
  unavailableReason?: string | null;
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

const NETWORK_TABS: Array<{ id: Network; label: string; dot: string; arrowPill: string }> = [
  {
    id: "MTN",
    label: "MTN",
    dot: "bg-[#FFCB05]",
    arrowPill: "bg-[#FFCB05] text-[#14181F]",
  },
  {
    id: "TELECEL",
    label: "Telecel",
    dot: "bg-[#E4002B]",
    arrowPill: "bg-[#E4002B] text-white",
  },
  {
    id: "AIRTELTIGO",
    label: "AT iShare",
    dot: "bg-[#0284C7]",
    arrowPill: "bg-[#0284C7] text-white",
  },
  {
    id: "AIRTELTIGO_BIGTIME",
    label: "AT Big Time",
    dot: "bg-[#0284C7]",
    arrowPill: "bg-[#0284C7] text-white",
  },
];

function getCarrierMeta(network: string) {
  return (
    NETWORK_TABS.find((n) => n.id === network) ?? {
      id: "MTN" as Network,
      label: network,
      dot: "bg-[#0B6E4F]",
      arrowPill: "bg-[#0B6E4F] text-white",
    }
  );
}

function detectCarrier(phone: string): Network | null {
  const clean = phone.trim().replace(/\D/g, "");
  if (clean.length < 3) return null;
  let prefix = clean;
  if (prefix.startsWith("233")) prefix = "0" + prefix.slice(3);
  const sub = prefix.slice(0, 3);
  if (["024", "054", "055", "059", "053", "025"].includes(sub)) return "MTN";
  if (["020", "050"].includes(sub)) return "TELECEL";
  if (["027", "057", "026", "056"].includes(sub)) return "AIRTELTIGO";
  return null;
}

interface CartItem {
  id: string;
  phoneNumber: string;
  packageId: string;
  network: string;
  gbAmount: number;
  name: string;
  price: number;
}

const CART_STORAGE_KEY = "nimo_buy_now_cart_v1";

export default function BuyNowPage() {
  const { toast } = useToast();
  const [packages, setPackages] = useState<DataPackage[]>([]);
  const [networkAvailability, setNetworkAvailability] = useState<Record<string, boolean>>({});
  const [networkReasons, setNetworkReasons] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verifyingRef, setVerifyingRef] = useState(false);
  const [submissionEnabled, setSubmissionEnabled] = useState(true);
  const [availabilityMessage, setAvailabilityMessage] = useState<string | null>(null);
  const [pricesHidden, setPricesHidden] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState<{
    activeGateway: "paystack" | "moolre";
    feePercent: number;
    ordersEnabled: boolean;
  }>({
    activeGateway: "paystack",
    feePercent: 2,
    ordersEnabled: true,
  });

  const [selectedNetwork, setSelectedNetwork] = useState<Network>("MTN");
  const [sizeFilter, setSizeFilter] = useState<"ALL" | "MICRO" | "STANDARD" | "HEAVY">("ALL");

  // Cart state (persisted in localStorage so it survives redirects/refreshes)
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [unavailableOpen, setUnavailableOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"wallet" | "gateway">("gateway");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  // Modal state
  const [modalPkg, setModalPkg] = useState<DataPackage | null>(null);
  const [phone, setPhone] = useState("");
  const [modalError, setModalError] = useState<string | null>(null);
  const [portedWarning, setPortedWarning] = useState<{
    phone: string;
    detected: string;
    selected: string;
  } | null>(null);
  const [lastSuccess, setLastSuccess] = useState<{
    reference: string;
    count: number;
    totalAmount: number;
    debtRecovered?: {
      paidAmountGHS: number;
      sfAppliedGHS: number;
      mainAppliedGHS: number;
      totalDebtRecoveredGHS: number;
      surplusCreditedGHS: number;
      remainingDebtGHS: number;
      message: string;
    } | null;
  } | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {}

    fetch("/api/payments/config")
      .then((r) => r.json())
      .then((d) => {
        if (d && typeof d.feePercent === "number") {
          setPaymentConfig({
            activeGateway: d.activeGateway === "moolre" ? "moolre" : "paystack",
            feePercent: d.feePercent,
            ordersEnabled: d.ordersEnabled !== false,
          });
          if (d.ordersEnabled === false) {
            setPaymentMethod("wallet");
          }
        }
      })
      .catch(() => {});

    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.user && typeof d.user.balance === "number") {
          setWalletBalance(d.user.balance);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {}
  }, [cart]);

  // Verify Paystack redirect callback (?reference=BUY-...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("reference") || params.get("trxref");
    if (!ref || !ref.startsWith("BUY-")) return;

    let active = true;
    setVerifyingRef(true);
    fetch(`/api/dashboard/buy-now/verify?reference=${encodeURIComponent(ref)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!active) return;
        if (!res.ok) {
          toast(data?.error || "Could not verify Paystack payment", "error");
          return;
        }
        setCart([]);
        try {
          window.localStorage.removeItem(CART_STORAGE_KEY);
        } catch {}
        setLastSuccess({
          reference: data.reference,
          count: Number(data.count || 0),
          totalAmount: Number(data.totalAmount || 0),
          debtRecovered: data.debtRecovered ?? null,
        });
        if (data.debtRecovered) {
          toast(data.debtRecovered.message, "info");
        } else {
          toast(`Payment verified! ${data.count} order(s) placed.`, "success");
        }
        window.history.replaceState({}, "", "/dashboard/buy-now");
      })
      .catch(() => {
        if (active) toast("Network error verifying Paystack payment", "error");
      })
      .finally(() => {
        if (active) setVerifyingRef(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const loadPackages = async () => {
    try {
      const res = await fetch("/api/packages", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        const pkgs: DataPackage[] = data.packages || [];
        setPackages(pkgs);
        if (data.networkAvailability && typeof data.networkAvailability === "object") {
          setNetworkAvailability(data.networkAvailability);
        }
        if (data.networkReasons && typeof data.networkReasons === "object") {
          setNetworkReasons(data.networkReasons);
        }
        if (data.submissionEnabled === false) setSubmissionEnabled(false);

        // Autofill from Re-order link (?phone=...&network=...&gb=...)
        try {
          const params = new URLSearchParams(window.location.search);
          const qPhone = params.get("phone")?.trim() || "";
          const qNet = params.get("network")?.trim().toUpperCase() || "";
          const qGb = Number(params.get("gb") || "");
          if (qNet) {
            setSelectedNetwork(qNet);
          }
          if (qPhone) {
            setPhone(qPhone.replace(/\D/g, "").slice(0, 10));
          }
          if (qNet && Number.isFinite(qGb) && qGb > 0) {
            const match = pkgs.find(
              (p) =>
                p.network.toUpperCase() === qNet &&
                Math.abs(Number(p.gbAmount) - qGb) < 0.01
            );
            if (match) {
              setModalError(null);
              setModalPkg(match);
            }
          }
        } catch {}
      }
    } catch {
      toast("Failed to load bundle catalog", "error");
    } finally {
      setLoading(false);
    }
  };

  const syncPricesSilently = async () => {
    try {
      const res = await fetch("/api/packages", { cache: "no-store" });
      if (res.status === 401) {
        window.location.replace("/api/auth/force-logout");
        return;
      }
      if (!res.ok) return;
      const data = await res.json();
      const pkgs: DataPackage[] = data.packages || [];
      setPackages(pkgs);
      if (data.networkAvailability && typeof data.networkAvailability === "object") {
        setNetworkAvailability(data.networkAvailability);
      }
      if (data.networkReasons && typeof data.networkReasons === "object") {
        setNetworkReasons(data.networkReasons);
      }
      if (typeof data.userBalance === "number") {
        setWalletBalance(data.userBalance);
      }
      if (data.pricesHidden === true) {
        setPricesHidden(true);
      } else if (data.pricesHidden === false) {
        setPricesHidden(false);
      }
      const halted = data.availability?.available === false;
      setAvailabilityMessage(
        halted
          ? data.availability?.message || "Order processing is temporarily paused."
          : null
      );
      if (typeof data.submissionEnabled === "boolean") {
        setSubmissionEnabled(data.submissionEnabled && !halted && data.pricesHidden !== true);
      }

      const byId = new Map(pkgs.map((p) => [p.id, p]));
      let changedCount = 0;
      let removedCount = 0;

      setCart((prevCart) => {
        if (prevCart.length === 0) return prevCart;
        let touched = false;
        const next: CartItem[] = [];
        for (const item of prevCart) {
          const fresh = byId.get(item.packageId);
          if (!fresh) {
            touched = true;
            removedCount++;
            continue;
          }
          const freshPrice = Math.round((fresh.price ?? fresh.retailPriceGHS ?? 0) * 100) / 100;
          if (freshPrice > 0 && Math.abs(freshPrice - item.price) >= 0.01) {
            touched = true;
            changedCount++;
            next.push({ ...item, price: freshPrice, name: fresh.name });
          } else {
            next.push(item);
          }
        }
        return touched ? next : prevCart;
      });

      setModalPkg((prev) => {
        if (!prev) return prev;
        const fresh = byId.get(prev.id);
        if (!fresh) {
          setModalError("This bundle or network is currently unavailable.");
          return null;
        }
        const oldP = Math.round((prev.price ?? prev.retailPriceGHS ?? 0) * 100) / 100;
        const newP = Math.round((fresh.price ?? fresh.retailPriceGHS ?? 0) * 100) / 100;
        if (newP > 0 && Math.abs(newP - oldP) >= 0.01) {
          toast(`Price updated: ${fresh.name} is now ${formatGHS(newP)} (was ${formatGHS(oldP)}).`, "info");
          return fresh;
        }
        return prev;
      });

      if (removedCount > 0) {
        toast(`${removedCount} item(s) were removed from your cart because the bundle or network is currently unavailable.`, "error");
      } else if (changedCount > 0) {
        toast(`${changedCount} item price(s) in your cart were updated. Please review before paying.`, "info");
      }
    } catch {
      // ignore transient background sync failures
    }
  };

  useEffect(() => {
    loadPackages();
    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void syncPricesSilently();
      }
    }, 15000);
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void syncPricesSilently();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, []);

  const networkTabs = useMemo(() => {
    const baseIds = new Set(NETWORK_TABS.map((t) => t.id));
    const extras = Array.from(
      new Set(packages.map((p) => p.network).filter((n) => !baseIds.has(n)))
    ).map((n) => ({
      id: n,
      label: n,
      dot: n.toUpperCase().includes("MTN") ? "bg-[#FFCB05]" : "bg-[#0B6E4F]",
      arrowPill: n.toUpperCase().includes("MTN")
        ? "bg-[#FFCB05] text-[#14181F]"
        : "bg-[#0B6E4F] text-white",
    }));
    return [...NETWORK_TABS, ...extras];
  }, [packages]);

  const filteredPackages = useMemo(() => {
    return packages
      .filter((p) => p.network === selectedNetwork)
      .filter((p) => {
        if (sizeFilter === "MICRO") return p.gbAmount <= 2;
        if (sizeFilter === "STANDARD") return p.gbAmount > 2 && p.gbAmount <= 10;
        if (sizeFilter === "HEAVY") return p.gbAmount > 10;
        return true;
      })
      .sort((a, b) => a.gbAmount - b.gbAmount);
  }, [packages, selectedNetwork, sizeFilter]);

  const isNetworkOff = (net: string) => networkAvailability[normalizeNetKey(net)] === false;
  const getOffReason = (net: string) => networkReasons[normalizeNetKey(net)]?.trim() || null;
  const getOffMessage = (net: string) => {
    const label = getCarrierMeta(net).label;
    const reason = getOffReason(net);
    return reason
      ? `${label} is currently unavailable: ${reason}.`
      : `${label} is currently turned off. Please try again later.`;
  };

  const selectedNetworkOff = isNetworkOff(selectedNetwork);
  const selectedNetworkOffReason = getOffReason(selectedNetwork);
  const disabledCartItems = useMemo(
    () => cart.filter((item) => networkAvailability[normalizeNetKey(item.network)] === false),
    [cart, networkAvailability]
  );

  const detectedCarrier = useMemo(() => detectCarrier(phone), [phone]);
  const recipientCheck = useRecipientMtnCheck(phone, modalPkg?.network, modalPkg?.gbAmount);

  const handleOpenModal = (pkg: DataPackage) => {
    if (isNetworkOff(pkg.network) || pkg.available === false) {
      toast(getOffMessage(pkg.network), "error");
      return;
    }
    setModalPkg(pkg);
    setModalError(null);
    setLastSuccess(null);
    void syncPricesSilently();
  };

  const handleCloseModal = () => {
    if (submitting) return;
    setModalPkg(null);
    setModalError(null);
  };

  const addItemToCart = (cleanPhone: string) => {
    if (!modalPkg) return;
    const cost = modalPkg.price ?? modalPkg.retailPriceGHS ?? 0;
    const item: CartItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      phoneNumber: cleanPhone,
      packageId: modalPkg.id,
      network: modalPkg.network,
      gbAmount: modalPkg.gbAmount,
      name: modalPkg.name,
      price: cost,
    };
    setCart((prev) => [...prev, item]);
    toast(`Added ${modalPkg.gbAmount} GB (${modalPkg.network}) for ${cleanPhone} to cart`, "success");
    setPhone("");
    setModalPkg(null);
    setCartOpen(true);
  };

  const handleBuyNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalPkg) return;
    setModalError(null);

    if (isNetworkOff(modalPkg.network) || modalPkg.available === false) {
      setModalError(getOffMessage(modalPkg.network));
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, "").slice(0, 10);
    if (!cleanPhone || cleanPhone.length !== 10 || !cleanPhone.startsWith("0")) {
      setModalError("Enter a valid 10-digit Ghanaian phone number (e.g. 0241234567).");
      return;
    }

    if (recipientCheck.blockedByLimit) {
      setModalError(
        recipientCheck.message ||
          `Unknown or unverified numbers cannot buy more than ${recipientCheck.maxGb}GB`
      );
      return;
    }

    const check = checkNetworkPrefixMismatch(cleanPhone, modalPkg.network);
    if (check.mismatch) {
      setPortedWarning({
        phone: check.normalized,
        detected: check.detectedLabel,
        selected: check.selectedLabel,
      });
      return;
    }

    addItemToCart(cleanPhone);
  };

  const handleWalletCheckout = async () => {
    if (cart.length === 0) return;
    if (disabledCartItems.length > 0) {
      toast(getOffMessage(disabledCartItems[0].network), "error");
      return;
    }
    if (walletBalance !== null && walletBalance < cartTotal) {
      toast(
        `Insufficient wallet balance. Available: ${formatGHS(walletBalance)}, Needed: ${formatGHS(cartTotal)}`,
        "error"
      );
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orders: cart.map((item) => ({
            phoneNumber: item.phoneNumber,
            network: item.network,
            gbAmount: item.gbAmount,
            packageId: item.packageId,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast(data?.error || "Wallet checkout failed", "error");
        return;
      }
      const count = cart.length;
      setCart([]);
      try {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } catch {}
      setCartOpen(false);
      setLastSuccess({
        reference: data?.batch?.batchCode || `WALLET-${Date.now().toString(36).toUpperCase()}`,
        count,
        totalAmount: cartTotal,
      });
      if (walletBalance !== null) {
        setWalletBalance((b) => (b !== null ? Math.max(0, b - cartTotal) : b));
      }
      toast(`${count} order(s) placed using your Wallet!`, "success");
    } catch {
      toast("Network error placing wallet order", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaystackCheckout = async () => {
    if (cart.length === 0) return;
    if (disabledCartItems.length > 0) {
      toast(getOffMessage(disabledCartItems[0].network), "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/buy-now/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((c) => ({
            phoneNumber: c.phoneNumber,
            packageId: c.packageId,
            expectedPrice: c.price,
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409 && data?.code === "PRICE_CHANGED") {
        await syncPricesSilently();
        toast(data?.error || "Prices have changed. Your cart has been updated — please review and try again.", "info");
        setSubmitting(false);
        return;
      }
      if (!res.ok || !data?.authorizationUrl) {
        toast(data?.error || "Could not start Paystack checkout", "error");
        setSubmitting(false);
        return;
      }
      window.location.href = data.authorizationUrl;
    } catch {
      toast("Network error starting Paystack checkout", "error");
      setSubmitting(false);
    }
  };

  const cartTotal = useMemo(
    () => Math.round(cart.reduce((sum, item) => sum + item.price, 0) * 100) / 100,
    [cart]
  );
  const cartFeeAmount = useMemo(
    () => Math.round(cartTotal * (paymentConfig.feePercent / 100) * 100) / 100,
    [cartTotal, paymentConfig.feePercent]
  );
  const cartPayableTotal = useMemo(
    () => Math.round((cartTotal + cartFeeAmount) * 100) / 100,
    [cartTotal, cartFeeAmount]
  );
  const gatewayName = paymentConfig.activeGateway === "moolre" ? "Moolre" : "Paystack";
  const modalPrice = modalPkg ? modalPkg.price ?? modalPkg.retailPriceGHS ?? 0 : 0;
  const modalFeeAmount =
    paymentMethod === "gateway" && paymentConfig.feePercent > 0
      ? Math.round(modalPrice * (paymentConfig.feePercent / 100) * 100) / 100
      : 0;
  const modalPayableTotal = Math.round((modalPrice + modalFeeAmount) * 100) / 100;
  const modalMeta = modalPkg ? getCarrierMeta(modalPkg.network) : getCarrierMeta(selectedNetwork);

  const handleDirectBuyFromModal = async () => {
    if (!modalPkg || submitting) return;
    setModalError(null);

    if (isNetworkOff(modalPkg.network) || modalPkg.available === false) {
      setModalError(getOffMessage(modalPkg.network));
      return;
    }

    const cleanPhone = phone.trim().replace(/\D/g, "").slice(0, 10);
    if (!cleanPhone || cleanPhone.length !== 10 || !cleanPhone.startsWith("0")) {
      setModalError("Enter a valid 10-digit Ghanaian phone number (e.g. 0241234567).");
      return;
    }

    if (recipientCheck.blockedByLimit) {
      setModalError(
        recipientCheck.message ||
          `Unknown or unverified numbers cannot buy more than ${recipientCheck.maxGb}GB`
      );
      return;
    }

    const check = checkNetworkPrefixMismatch(cleanPhone, modalPkg.network);
    if (check.mismatch) {
      setPortedWarning({
        phone: check.normalized,
        detected: check.detectedLabel,
        selected: check.selectedLabel,
      });
      return;
    }

    if (paymentMethod === "wallet") {
      if (walletBalance !== null && walletBalance < modalPrice) {
        setModalError(
          `Insufficient wallet balance (${formatGHS(walletBalance)}). Top up or switch to ${gatewayName}.`
        );
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orders: [
              {
                phoneNumber: cleanPhone,
                network: modalPkg.network,
                gbAmount: modalPkg.gbAmount,
                packageId: modalPkg.id,
              },
            ],
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setModalError(data?.error || "Wallet checkout failed");
          return;
        }
        setModalPkg(null);
        setPhone("");
        setLastSuccess({
          reference: data?.batch?.batchCode || `WALLET-${Date.now().toString(36).toUpperCase()}`,
          count: 1,
          totalAmount: modalPrice,
        });
        if (walletBalance !== null) {
          setWalletBalance((b) => (b !== null ? Math.max(0, b - modalPrice) : b));
        }
        toast("Order placed using your Wallet!", "success");
      } catch {
        setModalError("Network error placing wallet order");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!paymentConfig.ordersEnabled) {
      setUnavailableOpen(true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/buy-now/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: [
            {
              phoneNumber: cleanPhone,
              packageId: modalPkg.id,
              expectedPrice: modalPrice,
            },
          ],
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.authorizationUrl) {
        setModalError(data?.error || `Could not start ${gatewayName} checkout`);
        setSubmitting(false);
        return;
      }
      window.location.href = data.authorizationUrl;
    } catch {
      setModalError(`Network error starting ${gatewayName} checkout`);
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* ── BACK TO BULK PURCHASES LINK ───────────────────────────────────── */}
      <Link
        href="/dashboard/send"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B6E4F] hover:text-[#08563D] dark:text-[#34D399] dark:hover:text-[#A5B4FC] transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Bulk Purchases</span>
      </Link>

      {/* ── CLEAN HEADER BAR ───────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-4 sm:p-5">
        <div>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#14181F] dark:text-[#FAF9F6]">
            Buy Data Bundle
          </h1>
          <p className="mt-0.5 text-xs text-[#5A6270] dark:text-[#98A2B3]">
            Add bundles to your cart and pay securely via <strong>{gatewayName}</strong> (not deducted from your main wallet).
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#0B6E4F] px-4 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Cart ({cart.length})</span>
            {cart.length > 0 && (
              <span className="rounded bg-white/20 px-1.5 py-0.5 font-mono text-[11px]">
                {formatGHS(cartPayableTotal)}
              </span>
            )}
          </button>
        </div>
      </div>

      {verifyingRef && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>Verifying your Paystack payment and placing your order(s)...</span>
        </div>
      )}

      {/* Submission Disabled Banner */}
      {!submissionEnabled && (
        <div className="flex items-center gap-3 rounded-xl border border-[#DC2626]/30 bg-[#DC2626]/10 px-4 py-3 text-xs font-medium text-[#DC2626] dark:text-[#EF4444]">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>
            {pricesHidden
              ? "Bundle pricing is temporarily paused by administrator. Please check back shortly."
              : availabilityMessage ||
                "Order placement is currently paused by administrator. Please check back shortly."}
          </span>
        </div>
      )}

      {/* Last Successful Order / Debt Recovery Banner */}
      {lastSuccess && lastSuccess.debtRecovered ? (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="font-bold">Order Cancelled — Outstanding Balance Recovered</p>
              <p>{lastSuccess.debtRecovered.message}</p>
              <p className="font-mono text-[11px] opacity-80">
                Ref: {lastSuccess.reference} · Paid: {formatGHS(lastSuccess.debtRecovered.paidAmountGHS)} · Applied to debt: {formatGHS(lastSuccess.debtRecovered.totalDebtRecoveredGHS)}
                {lastSuccess.debtRecovered.surplusCreditedGHS > 0
                  ? ` · Credited to Main Wallet: ${formatGHS(lastSuccess.debtRecovered.surplusCreditedGHS)}`
                  : ` · Remaining debt: ${formatGHS(lastSuccess.debtRecovered.remainingDebtGHS)}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLastSuccess(null)}
            className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : lastSuccess ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-[#15803D]/30 bg-[#15803D]/10 px-4 py-3 text-xs text-[#15803D] dark:border-[#22C55E]/30 dark:text-[#22C55E]">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Payment confirmed! Placed <strong>{lastSuccess.count}</strong> order(s) for{" "}
              <strong className="font-mono">{formatGHS(lastSuccess.totalAmount)}</strong>. Reference:{" "}
              <strong className="font-mono">{lastSuccess.reference}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLastSuccess(null)}
            className="rounded p-1 hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* ── NETWORK TABS & SIZE FILTERS ────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Carrier Tabs */}
        <div className="inline-flex flex-wrap items-center gap-2">
          {networkTabs.map((net) => {
            const active = selectedNetwork === net.id;
            const off = isNetworkOff(net.id);
            const count = packages.filter((p) => p.network === net.id).length;
            return (
              <button
                key={net.id}
                type="button"
                onClick={() => setSelectedNetwork(net.id)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? off
                      ? "border-amber-500 bg-amber-600 text-white dark:border-amber-500 dark:bg-amber-600"
                      : "border-[#0B6E4F] bg-[#0B6E4F] text-white dark:border-[#10B981] dark:bg-[#10B981]"
                    : off
                      ? "border-amber-300/80 bg-amber-50/70 text-amber-800 hover:bg-amber-100/70 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                      : "border-[#E6E1D8] bg-white text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#FAF9F6] dark:hover:bg-[#1D2530]"
                }`}
              >
                <NetworkLogo network={net.id} className="h-5 w-5 rounded shadow-xs shrink-0" />
                <span>{net.label}</span>
                {off ? (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-amber-200/80 text-amber-900 dark:bg-amber-500/25 dark:text-amber-200"
                    }`}
                  >
                    Off
                  </span>
                ) : (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-mono ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#F2EFE9] text-[#5A6270] dark:bg-[#1D2530] dark:text-[#98A2B3]"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Size Filter Pills */}
        <div className="inline-flex items-center gap-1 rounded-lg border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-1 self-start sm:self-auto">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "MICRO", label: "1–2 GB" },
              { id: "STANDARD", label: "3–10 GB" },
              { id: "HEAVY", label: "12+ GB" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSizeFilter(f.id)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                sizeFilter === f.id
                  ? "bg-[#14181F] text-white dark:bg-[#FAF9F6] dark:text-[#14181F]"
                  : "text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#FAF9F6]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Network Disabled Banner */}
      {!loading && selectedNetworkOff && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-300/80 bg-amber-50 px-4 py-3.5 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <WifiOff className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="space-y-0.5">
            <p className="font-bold">
              {getCarrierMeta(selectedNetwork).label} is currently unavailable
            </p>
            <p>
              {selectedNetworkOffReason
                ? `Reason: ${selectedNetworkOffReason}`
                : "This network has been temporarily turned off by the administrator. Please try again later."}
            </p>
          </div>
        </div>
      )}

      {/* ── FULL-CLICK COMPACT BUNDLE TILES (STOREFRONT FLOW) ──────────────── */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#0B6E4F] dark:text-[#10B981]" />
        </div>
      ) : filteredPackages.length === 0 ? (
        <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-10 text-center text-xs text-[#5A6270] dark:text-[#98A2B3]">
          {selectedNetworkOff
            ? getOffMessage(selectedNetwork)
            : "No packages available for this selection. Try another network or size filter."}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredPackages.map((pkg) => {
            const meta = getCarrierMeta(pkg.network);
            const price = pkg.price ?? pkg.retailPriceGHS ?? 0;
            const pkgDisabled = !submissionEnabled || selectedNetworkOff || pkg.available === false;

            return (
              <button
                key={pkg.id}
                type="button"
                disabled={pkgDisabled}
                onClick={() => handleOpenModal(pkg)}
                className="group flex flex-col justify-between rounded-xl bg-white dark:bg-[#151B23] border border-[#E6E1D8] dark:border-[#2A3441] p-3.5 text-left transition-all hover:border-[#0B6E4F]/50 dark:hover:border-[#10B981]/60 hover:bg-[#FAF9F6] dark:hover:bg-[#1D2530] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {/* Top Row: Network Logo + Validity + Status Dot */}
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="flex items-center gap-2 min-w-0">
                    <NetworkLogo
                      network={pkg.network}
                      className="h-8 w-8 rounded-lg shadow-xs ring-1 ring-black/10 shrink-0"
                    />
                    <span className="text-[11px] font-medium text-[#5A6270] dark:text-[#98A2B3] truncate">
                      {pkgDisabled && (selectedNetworkOff || pkg.available === false)
                        ? "Unavailable"
                        : pkg.description || "Non-Expiry"}
                    </span>
                  </div>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      selectedNetworkOff || pkg.available === false
                        ? "bg-amber-500"
                        : "bg-[#15803D] dark:bg-[#22C55E]"
                    }`}
                  />
                </div>

                {/* Center: Bold Centered GB Size */}
                <div className="my-4 text-center">
                  <span className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#14181F] dark:text-[#FAF9F6]">
                    {pkg.gbAmount}
                  </span>
                  <span className="ml-0.5 text-xs sm:text-sm font-bold text-[#14181F] dark:text-[#FAF9F6]">
                    GB
                  </span>
                </div>

                {/* Bottom Row: Price + Circular Arrow CTA */}
                <div className="flex items-center justify-between gap-2 w-full pt-2.5 border-t border-[#E6E1D8]/80 dark:border-[#2A3441]">
                  <span className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#14181F] dark:text-[#FAF9F6]">
                    ₵{price.toFixed(2)}
                  </span>
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 ${meta.arrowPill}`}
                  >
                    <ArrowRight className="h-3.5 w-3.5 stroke-[2.5]" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ── CHECKOUT POP-UP MODAL ──────────────────────────────────────────── */}
      {modalPkg && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
          onClick={handleCloseModal}
        >
          <div
            className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6E1D8] dark:border-[#2A3441]">
              <div className="flex items-center gap-2.5">
                <span className={`h-2.5 w-2.5 rounded-full ${modalMeta.dot}`} />
                <div>
                  <h2 className="text-sm font-bold text-[#14181F] dark:text-[#FAF9F6]">
                    {modalMeta.label} · {modalPkg.gbAmount} GB
                  </h2>
                  <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
                    {modalPkg.description || "Non-Expiry"} · Pay via Paystack
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-lg p-1.5 text-[#5A6270] hover:bg-[#F2EFE9] dark:text-[#98A2B3] dark:hover:bg-[#1D2530]"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleBuyNow} className="p-5 space-y-4">
              {/* Recipient Phone */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#14181F] dark:text-[#FAF9F6]">
                    Recipient Phone Number
                  </label>
                  {detectedCarrier && (
                    <span className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[#F2EFE9] text-[#14181F] dark:bg-[#1D2530] dark:text-[#FAF9F6]">
                      Detected: {detectedCarrier}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6270] dark:text-[#98A2B3]" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    pattern="0[0-9]{9}"
                    autoFocus
                    placeholder="0241234567"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, "").slice(0, 10));
                      if (modalError) setModalError(null);
                    }}
                    className={`w-full h-11 rounded-lg border bg-[#FAF9F6] dark:bg-[#0D1117] pl-9 pr-3 text-sm font-mono text-[#14181F] dark:text-[#FAF9F6] placeholder:text-[#5A6270]/50 dark:placeholder:text-[#98A2B3]/50 focus:outline-none transition-colors ${
                      recipientCheck.borderClass ||
                      "border-[#E6E1D8] dark:border-[#2A3441] focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
                    }`}
                  />
                </div>
                {recipientCheck.message && (
                  <p className="text-[11px] font-semibold text-rose-600 dark:text-rose-400">
                    {recipientCheck.message}
                  </p>
                )}
                {!recipientCheck.message && recipientCheck.verificationEnabled && recipientCheck.status && (
                  <p
                    className={`text-[11px] font-semibold ${
                      recipientCheck.status === "verified"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : recipientCheck.status === "unverified"
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {recipientCheck.status === "verified"
                      ? "Verified MTN number — eligible for all bundle sizes."
                      : recipientCheck.status === "unverified"
                        ? `Unverified number — allowed up to ${recipientCheck.maxGb}GB.`
                        : `Unknown — allowed up to ${recipientCheck.maxGb}GB.`}
                  </p>
                )}
                {detectedCarrier && detectedCarrier !== modalPkg.network && (
                  <p className="text-[11px] text-[#D97706] dark:text-[#F59E0B]">
                    Prefix looks like {detectedCarrier}, but you selected {modalMeta.label} (ok if ported).
                  </p>
                )}
                <MomoNameLookup phone={phone} network={modalPkg.network} />
              </div>

              {/* Payment Method Selector (Wallet vs Paystack) */}
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6270] dark:text-[#98A2B3]">
                  Payment Method
                </p>
                {/* Primary / Dominant: Paystack / Gateway */}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("gateway");
                    setModalError(null);
                  }}
                  className={`w-full flex items-center justify-between gap-3 rounded-xl border-2 px-4 py-3.5 text-left transition cursor-pointer ${
                    paymentMethod === "gateway"
                      ? "border-[#0B6E4F] bg-[#0B6E4F]/10 text-[#0B6E4F] shadow-sm dark:border-[#10B981] dark:bg-[#10B981]/15 dark:text-[#34D399]"
                      : "border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] text-[#14181F] dark:text-[#FAF9F6] hover:border-[#0B6E4F]/40"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        paymentMethod === "gateway"
                          ? "bg-[#0B6E4F] text-white dark:bg-[#10B981] dark:text-[#0D1117]"
                          : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <CreditCard className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <span className="flex items-center gap-1.5 text-sm font-bold">
                        {gatewayName}
                        <span className="rounded-full bg-[#0B6E4F]/15 dark:bg-[#10B981]/20 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider">
                          Default
                        </span>
                      </span>
                      <span className="block text-[11px] opacity-80">
                        {paymentConfig.ordersEnabled
                          ? paymentConfig.feePercent > 0
                            ? `Mobile Money / Card (+${paymentConfig.feePercent}% fee)`
                            : "Pay with Mobile Money / Card"
                          : "Currently disabled"}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`h-4 w-4 shrink-0 rounded-full border-2 flex items-center justify-center ${
                      paymentMethod === "gateway"
                        ? "border-[#0B6E4F] dark:border-[#10B981]"
                        : "border-slate-300 dark:border-slate-600"
                    }`}
                  >
                    {paymentMethod === "gateway" && (
                      <span className="h-2 w-2 rounded-full bg-[#0B6E4F] dark:bg-[#10B981]" />
                    )}
                  </span>
                </button>

                {/* Secondary / Subtle: Wallet */}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod("wallet");
                    setModalError(null);
                  }}
                  className={`w-full flex items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-2 text-left text-xs transition cursor-pointer ${
                    paymentMethod === "wallet"
                      ? "border-[#0B6E4F]/60 bg-[#0B6E4F]/5 text-[#0B6E4F] dark:border-[#10B981]/60 dark:bg-[#10B981]/10 dark:text-[#34D399]"
                      : "border-[#E6E1D8] dark:border-[#2A3441] bg-transparent text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#FAF9F6]"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Wallet className="h-3.5 w-3.5 opacity-80" />
                    Or pay with wallet balance
                  </span>
                  <span className="font-mono text-[11px] opacity-85">
                    {walletBalance !== null ? formatGHS(walletBalance) : "Loading..."}
                  </span>
                </button>
              </div>

              {/* Price & Fee Summary */}
              <div className="rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#5A6270] dark:text-[#98A2B3]">Bundle Price</span>
                  <span className="font-bold font-mono tabular-nums text-[#14181F] dark:text-[#FAF9F6]">
                    {formatGHS(modalPrice)}
                  </span>
                </div>
                {paymentMethod === "gateway" && paymentConfig.feePercent > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#5A6270] dark:text-[#98A2B3]">
                      {gatewayName} Fee ({paymentConfig.feePercent}%)
                    </span>
                    <span className="font-mono tabular-nums text-[#14181F] dark:text-[#FAF9F6]">
                      {formatGHS(modalFeeAmount)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-[#E6E1D8] dark:border-[#2A3441]">
                  <span className="font-semibold text-[#14181F] dark:text-[#FAF9F6]">Total to Pay</span>
                  <span className="font-bold font-mono tabular-nums text-sm text-[#0B6E4F] dark:text-[#34D399]">
                    {formatGHS(modalPayableTotal)}
                  </span>
                </div>
              </div>

              {/* Inline Error */}
              {modalError && (
                <div className="flex items-start gap-2 rounded-lg border border-[#DC2626]/30 bg-[#DC2626]/10 px-3 py-2.5 text-xs text-[#DC2626] dark:text-[#EF4444]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              {/* Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDirectBuyFromModal}
                  disabled={submitting || !submissionEnabled || recipientCheck.blockedByLimit || isNetworkOff(modalPkg.network) || modalPkg.available === false}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-xs font-semibold text-white dark:text-[#042419] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      {paymentMethod === "wallet" ? (
                        <Wallet className="h-4 w-4" />
                      ) : (
                        <CreditCard className="h-4 w-4" />
                      )}
                      <span>Pay ({formatGHS(modalPayableTotal)})</span>
                    </>
                  )}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !submissionEnabled || recipientCheck.blockedByLimit || isNetworkOff(modalPkg.network) || modalPkg.available === false}
                  className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add to Cart</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── PAYSTACK CART DRAWER ───────────────────────────────────────────── */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-end bg-black/60 backdrop-blur-xs"
          onClick={() => !submitting && setCartOpen(false)}
        >
          <div
            className="w-full sm:max-w-md h-[85vh] sm:h-full bg-white dark:bg-[#151B23] border-l border-[#E6E1D8] dark:border-[#2A3441] flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E6E1D8] dark:border-[#2A3441]">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-4 w-4 text-[#0B6E4F] dark:text-[#34D399]" />
                <h2 className="text-sm font-bold text-[#14181F] dark:text-[#FAF9F6]">
                  Buy Now Cart ({cart.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-1.5 text-[#5A6270] hover:bg-[#F2EFE9] dark:text-[#98A2B3] dark:hover:bg-[#1D2530]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#64748B] dark:text-[#98A2B3]">
                  Your cart is empty. Tap any bundle to add it here.
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] p-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#14181F] dark:text-[#FAF9F6]">
                        {item.network} · {item.gbAmount} GB
                      </p>
                      <p className="font-mono text-[#5A6270] dark:text-[#98A2B3]">{item.phoneNumber}</p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="font-bold font-mono text-[#14181F] dark:text-[#FAF9F6]">
                        {formatGHS(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCart((prev) => prev.filter((x) => x.id !== item.id))}
                        className="rounded p-1 text-rose-500 hover:bg-rose-500/10"
                        aria-label="Remove item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-4 border-t border-[#E6E1D8] dark:border-[#2A3441] space-y-3">
                {/* Payment Method Switcher: Paystack/Moolre dominant, Wallet subtle */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Payment Method
                  </p>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("gateway")}
                    className={`w-full flex items-center justify-between gap-2.5 rounded-xl border-2 px-3.5 py-3 text-left transition cursor-pointer ${
                      paymentMethod === "gateway"
                        ? "border-emerald-600 bg-emerald-50/70 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-sm"
                        : "border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#1D2530] text-slate-700 dark:text-slate-200 hover:border-emerald-600/40"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CreditCard className="h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <span className="flex items-center gap-1.5 text-xs font-bold">
                          {gatewayName} (MoMo / Card)
                          <span className="rounded-full bg-emerald-600/15 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                            Default
                          </span>
                        </span>
                        <span className="block text-[10px] font-mono opacity-80">
                          {paymentConfig.ordersEnabled
                            ? paymentConfig.feePercent > 0
                              ? `+${paymentConfig.feePercent}% fee`
                              : "Instant online checkout"
                            : "Disabled"}
                        </span>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod("wallet")}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg border border-dashed px-3 py-1.5 text-left text-[11px] transition cursor-pointer ${
                      paymentMethod === "wallet"
                        ? "border-emerald-600/60 bg-emerald-50/50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "border-[#E6E1D8] dark:border-[#2A3441] bg-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Wallet className="h-3 w-3 opacity-80" /> Or pay with wallet
                    </span>
                    <span className="font-mono opacity-80">
                      {walletBalance !== null ? formatGHS(walletBalance) : "0% fee"}
                    </span>
                  </button>
                </div>

                <div className="space-y-1.5 rounded-lg border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#1D2530] p-3 text-xs">
                  <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3]">
                    <span>Subtotal</span>
                    <span className="font-mono">{formatGHS(cartTotal)}</span>
                  </div>
                  {paymentMethod === "gateway" && paymentConfig.feePercent > 0 && (
                    <div className="flex items-center justify-between text-[#5A6270] dark:text-[#98A2B3]">
                      <span>{gatewayName} fee ({paymentConfig.feePercent}%)</span>
                      <span className="font-mono">{formatGHS(cartFeeAmount)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1.5 border-t border-[#E6E1D8] dark:border-[#2A3441] text-sm font-bold text-[#14181F] dark:text-[#FAF9F6]">
                    <span>Total Payable</span>
                    <span className="font-mono">
                      {formatGHS(paymentMethod === "wallet" ? cartTotal : cartPayableTotal)}
                    </span>
                  </div>
                </div>

                {paymentMethod === "gateway" && !paymentConfig.ordersEnabled && (
                  <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    Online order payments are currently disabled. Switch to <strong>Wallet</strong> or{" "}
                    <button
                      type="button"
                      onClick={() => setUnavailableOpen(true)}
                      className="underline font-bold cursor-pointer"
                    >
                      get help
                    </button>
                    .
                  </p>
                )}

                {paymentMethod === "wallet" && walletBalance !== null && walletBalance < cartTotal && (
                  <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                    Insufficient wallet balance ({formatGHS(walletBalance)}). Top up or switch to <strong>{gatewayName}</strong>.
                  </p>
                )}

                {disabledCartItems.length > 0 && (
                  <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] font-medium text-red-700 dark:text-red-300">
                    {getOffMessage(disabledCartItems[0].network)} Remove unavailable item(s) to continue.
                  </p>
                )}

                <p className="text-[11px] text-[#64748B] dark:text-[#98A2B3]">
                  {paymentMethod === "wallet"
                    ? "Paid instantly from your Main Wallet with 0% gateway fee."
                    : `Paid directly via ${gatewayName}. Your payment reference and order reference will match for tracking.`}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setCart([])}
                    className="h-11 px-3 rounded-lg border border-rose-300 dark:border-rose-700/70 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    disabled={submitting || !submissionEnabled || disabledCartItems.length > 0}
                    onClick={() => {
                      if (paymentMethod === "wallet") {
                        handleWalletCheckout();
                        return;
                      }
                      if (!paymentConfig.ordersEnabled) {
                        setUnavailableOpen(true);
                        return;
                      }
                      handlePaystackCheckout();
                    }}
                    className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#0B6E4F] text-xs font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>
                          {paymentMethod === "wallet"
                            ? "Placing Order..."
                            : `Redirecting to ${gatewayName}...`}
                        </span>
                      </>
                    ) : paymentMethod === "wallet" ? (
                      <>
                        <Wallet className="h-4 w-4" />
                        <span>Pay {formatGHS(cartTotal)} with Wallet</span>
                      </>
                    ) : (
                      <>
                        <CreditCard className="h-4 w-4" />
                        <span>Pay {formatGHS(cartPayableTotal)} with {gatewayName}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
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
          if (target) addItemToCart(target);
        }}
      />
      <PaymentUnavailableModal
        open={unavailableOpen}
        onClose={() => setUnavailableOpen(false)}
        gatewayName={gatewayName}
        headerTitle="Order Payment Unavailable"
        title={`${gatewayName} Payment Unavailable`}
        message={`${gatewayName} order payment is currently disabled. Please contact the administrator for order payment assistance.`}
      />
    </div>
  );
}
