"use client";

import * as React from "react";
import { PaymentUnavailableModal } from "@/components/billing/payment-unavailable-modal";
import { Spinner } from "@/components/shared";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";
import { CreditCard, Zap, ArrowRight } from "lucide-react";

export default function TopUpOnlyPage() {
  const { toast } = useToast();
  const [amount, setAmount] = React.useState("50");
  const [submittingTopup, setSubmittingTopup] = React.useState(false);
  const [feePercent, setFeePercent] = React.useState(2);
  const [gatewayName, setGatewayName] = React.useState("Paystack");
  const [unavailableOpen, setUnavailableOpen] = React.useState(false);
  const [unavailableMessage, setUnavailableMessage] = React.useState<string | undefined>(undefined);

  React.useEffect(() => {
    fetch("/api/payments/config")
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.feePercent === "number") setFeePercent(d.feePercent);
        if (d?.activeGateway === "moolre") setGatewayName("Moolre");
      })
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paystack = params.get("paystack");
    if (!paystack) return;
    if (paystack === "success") {
      toast("Paystack payment successful — your wallet has been credited", "success");
    } else if (paystack === "pending") {
      toast("Paystack payment is processing. Your balance will update automatically.", "info");
    } else {
      toast("Paystack payment was not completed.", "error");
    }
    window.history.replaceState(null, "", window.location.pathname);
  }, [toast]);

  const handleTopupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!amt || amt <= 0) return toast("Enter a valid deposit amount", "error");

    setSubmittingTopup(true);
    try {
      const res = await fetch("/api/billing/paystack/initialize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt }),
      });
      const json = await res.json();
      if (!res.ok) {
        const errMsg = String(json.error ?? "");
        if (
          res.status === 503 ||
          /disabled|unavailable|not configured/i.test(errMsg)
        ) {
          setUnavailableMessage(
            `${gatewayName} payment is currently disabled. Please contact the administrator for wallet top-up assistance.`
          );
          setUnavailableOpen(true);
          return;
        }
        return toast(errMsg || `Failed to initialize ${gatewayName} payment`, "error");
      }
      toast(`Redirecting to ${gatewayName} checkout…`, "success");
      window.location.href = json.authorizationUrl;
    } finally {
      setSubmittingTopup(false);
    }
  };

  const numAmount = Number(amount) || 0;
  const fee = numAmount > 0 ? Math.round(numAmount * (feePercent / 100) * 100) / 100 : 0;
  const totalDue = numAmount > 0 ? Math.round((numAmount + fee) * 100) / 100 : 0;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-white dark:bg-[#151B23] p-5 sm:p-6 shadow-xs">
        <form onSubmit={handleTopupSubmit} className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E6E1D8] dark:border-[#2A3441]">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                {gatewayName} Wallet Top-Up
              </h3>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              MoMo / Card · Instant Credit
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Choose Top-up Denomination (GHS)
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[20, 50, 100, 200, 500, 1000].map((preset) => {
                const active = amount === String(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className={cn(
                      "rounded-xl py-2.5 text-xs font-black font-mono transition cursor-pointer",
                      active
                        ? "bg-emerald-600 text-white shadow-sm"
                        : "border border-[#E6E1D8] dark:border-[#2A3441] bg-slate-50 dark:bg-[#1D2530] text-slate-700 dark:text-slate-300 hover:border-emerald-600/40"
                    )}
                  >
                    ₵{preset}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              Or Custom Deposit Amount (GHS)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">
                GHS
              </span>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 75.00"
                required
                className="w-full h-11 rounded-lg bg-slate-50 dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] pl-12 pr-4 text-sm font-mono font-bold text-slate-900 dark:text-white placeholder:text-slate-500 outline-none focus:border-emerald-600 dark:focus:border-emerald-500 transition"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/[0.02] p-3 text-xs space-y-1 font-mono">
            <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[11px]">
              <span>Wallet Credit Amount:</span>
              <span className="font-bold text-slate-900 dark:text-white">₵{numAmount.toFixed(2)}</span>
            </div>
            {feePercent > 0 && (
              <div className="flex justify-between text-slate-500 dark:text-slate-400 text-[11px]">
                <span>Gateway MoMo Processing ({feePercent}%):</span>
                <span>₵{fee.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-slate-900 dark:text-white pt-1 border-t border-slate-200 dark:border-white/5">
              <span>Total Due on {gatewayName}:</span>
              <span className="text-emerald-700 dark:text-emerald-400">₵{totalDue.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingTopup || numAmount <= 0}
            className="w-full h-12 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 active:scale-[0.98] text-white font-semibold text-xs shadow-sm flex items-center justify-center gap-2 transition-all disabled:opacity-40 cursor-pointer uppercase tracking-wider"
          >
            {submittingTopup ? (
              <>
                <Spinner className="h-4 w-4" />
                <span>Connecting to {gatewayName}...</span>
              </>
            ) : (
              <>
                <Zap className="h-4 w-4 fill-white" />
                <span>Deposit ₵{totalDue.toFixed(2)} via {gatewayName}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      </div>

      <PaymentUnavailableModal
        open={unavailableOpen}
        onClose={() => setUnavailableOpen(false)}
        gatewayName={gatewayName}
        message={unavailableMessage}
      />
    </div>
  );
}
