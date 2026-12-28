"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema, normalizeSignupPhone } from "@/lib/validation";
import { AuthShell, AuthFooterLink } from "@/components/auth/auth-shell";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";
import { Mail, Phone, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";

const inputCls =
  "w-full h-10 rounded-xl bg-[#FAF9F6] dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] pl-9 pr-3 text-sm text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/60 dark:placeholder:text-[#98A2B3]/60 outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#0B6E4F]/15 dark:focus:ring-[#10B981]/20 transition-colors";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [method, setMethod] = useState<"email" | "sms">("email");
  const [sent, setSent] = useState(false);
  const [resetPath, setResetPath] = useState<string | null>(null);

  // SMS recovery state
  const [smsPhone, setSmsPhone] = useState("");
  const [smsStep, setSmsStep] = useState<"request" | "verify">("request");
  const [smsCode, setSmsCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [smsError, setSmsError] = useState<string | null>(null);
  const [smsBusy, setSmsBusy] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ email: string }>({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onEmailSubmit = async (data: { email: string }) => {
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, method: "email" }),
    });
    const json = await res.json();
    setSent(true);
    if (json.resetPath) setResetPath(json.resetPath);
    toast("If that email exists, a reset link has been sent.", "success");
  };

  const onSmsRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsError(null);
    const normalized = normalizeSignupPhone(smsPhone);
    if (!/^0\d{9}$/.test(normalized)) {
      setSmsError("Enter a valid 10-digit telephone number (e.g. 0240000000).");
      return;
    }
    setSmsBusy(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: "sms", phone: normalized }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSmsError(json.error || "Could not send SMS reset code.");
        return;
      }
      setSmsPhone(normalized);
      setSmsStep("verify");
      toast("If that phone number exists, a reset code was sent via SMS.", "success");
    } catch {
      setSmsError("Network error. Please try again.");
    } finally {
      setSmsBusy(false);
    }
  };

  const onSmsReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setSmsError(null);
    if (smsCode.length !== 6) {
      setSmsError("Enter the 6-digit code sent to your phone.");
      return;
    }
    if (newPassword.length < 8) {
      setSmsError("Password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setSmsError("Passwords do not match.");
      return;
    }
    setSmsBusy(true);
    try {
      const res = await fetch("/api/auth/reset-password-sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: smsPhone,
          code: smsCode,
          password: newPassword,
          confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setSmsError(json.error || "Failed to reset password.");
        return;
      }
      toast("Password reset successfully! Please sign in.", "success");
      router.push("/login");
    } catch {
      setSmsError("Network error. Please try again.");
    } finally {
      setSmsBusy(false);
    }
  };

  return (
    <AuthShell
      title="Forgot password"
      subtitle="Get a reset link by email or a code by SMS."
    >
      {/* Method Toggle: Email | SMS */}
      {!sent && smsStep === "request" && (
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441] mb-5">
          <button
            type="button"
            onClick={() => {
              setMethod("email");
              setSmsError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              method === "email"
                ? "bg-[#FFFFFF] dark:bg-[#151B23] text-[#0B6E4F] dark:text-[#10B981]"
                : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Email</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMethod("sms");
              setSmsError(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 h-9 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              method === "sms"
                ? "bg-[#FFFFFF] dark:bg-[#151B23] text-[#0B6E4F] dark:text-[#10B981]"
                : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
            }`}
          >
            <Phone className="h-3.5 w-3.5" />
            <span>SMS</span>
          </button>
        </div>
      )}

      {method === "email" ? (
        sent ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-[#0B6E4F]/25 bg-[#0B6E4F]/10 px-3 py-2.5 text-xs font-medium text-[#0B6E4F] dark:border-[#10B981]/30 dark:bg-[#10B981]/10 dark:text-[#10B981]">
              Check your inbox for the reset link.
            </div>
            {resetPath && (
              <a
                href={resetPath}
                className="block text-center text-xs font-semibold text-[#0B6E4F] hover:underline underline-offset-4 dark:text-[#10B981]"
              >
                Open reset link (dev)
              </a>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit(onEmailSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]">
                Email address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#5A6270] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className={inputCls}
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.email.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <Spinner className="h-4 w-4 text-white dark:text-[#0D1117]" />
              ) : (
                <>
                  <span>Send Reset Link</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )
      ) : smsStep === "request" ? (
        <form onSubmit={onSmsRequest} className="space-y-4">
          {smsError && (
            <div className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-400">
              {smsError}
            </div>
          )}
          <div className="space-y-1.5">
            <label htmlFor="smsPhone" className="block text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]">
              Phone number
            </label>
            <div className="relative">
              <Phone className="h-4 w-4 text-[#5A6270] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="smsPhone"
                type="tel"
                value={smsPhone}
                onChange={(e) => setSmsPhone(normalizeSignupPhone(e.target.value))}
                placeholder="0240000000"
                className={`${inputCls} font-mono`}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={smsBusy}
            className="w-full h-10 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {smsBusy ? (
              <Spinner className="h-4 w-4 text-white dark:text-[#0D1117]" />
            ) : (
              <>
                <span>Send SMS Code</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={onSmsReset} className="space-y-3.5">
          {smsError && (
            <div className="rounded-xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-400">
              {smsError}
            </div>
          )}
          <div className="rounded-xl border border-[#0B6E4F]/25 bg-[#0B6E4F]/10 px-3 py-2 text-xs text-[#14181F] dark:text-[#F4F6F8]">
            Enter the 6-digit SMS code sent to <strong className="font-mono">{smsPhone}</strong>.
          </div>

          <div className="space-y-1">
            <label htmlFor="smsCode" className="block text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]">
              Reset code
            </label>
            <input
              id="smsCode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={smsCode}
              onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              className="w-full h-11 rounded-xl bg-[#FAF9F6] dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] px-3 text-center text-lg font-mono font-bold tracking-[0.35em] text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981]"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="newPassword" className="block text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]">
              New password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-[#5A6270] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="newPassword"
                type={showPw ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className={`${inputCls} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A6270] dark:text-[#98A2B3] cursor-pointer"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="confirmPassword" className="block text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]">
              Confirm password
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-[#5A6270] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="confirmPassword"
                type={showConfirmPw ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                className={`${inputCls} pr-10`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPw((v) => !v)}
                aria-label={showConfirmPw ? "Hide confirm password" : "Show confirm password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] cursor-pointer"
              >
                {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={smsBusy}
            className="w-full h-10 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {smsBusy ? (
              <Spinner className="h-4 w-4 text-white dark:text-[#0D1117]" />
            ) : (
              <>
                <span>Save New Password</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setSmsStep("request");
              setSmsCode("");
              setSmsError(null);
            }}
            className="w-full text-center text-xs font-medium text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8] cursor-pointer"
          >
            Use a different phone number
          </button>
        </form>
      )}

      <AuthFooterLink href="/login" prompt="Remember your password?" cta="Log In" />
    </AuthShell>
  );
}
