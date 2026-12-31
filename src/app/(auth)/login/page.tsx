"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { loginSchema, type LoginInput } from "@/lib/validation";
import { AuthShell, AuthFooterLink } from "@/components/auth/auth-shell";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/shared";
import {
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // OTP State
  const [step, setStep] = useState<"credentials" | "otp" | "phone-otp">("credentials");
  const [otpTicket, setOtpTicket] = useState<string>("");
  const [otpEmail, setOtpEmail] = useState<string>("");
  const [phoneOtpUserId, setPhoneOtpUserId] = useState<string>("");
  const [phoneOtpNumber, setPhoneOtpNumber] = useState<string>("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState<string>("");
  const [verifyingOtp, setVerifyingOtp] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? "Login failed");
        return;
      }

      if (json.requirePhoneOtp) {
        setStep("phone-otp");
        setPhoneOtpUserId(json.userId);
        setPhoneOtpNumber(json.phone);
        setOtpCode("");
        toast("Verification code sent to your phone via SMS", "info");
        return;
      }

      if (json.requireOtp) {
        setStep("otp");
        setOtpTicket(json.otpTicket);
        setOtpEmail(json.email);
        if (json.devOtp) setDevOtp(json.devOtp);
        toast("One-Time Passcode sent to your email", "info");
        return;
      }

      toast("Signed in successfully", "success");
      router.push(json.user?.role === "ADMIN" ? "/admin" : "/dashboard/buy-now");
      router.refresh();
    } catch {
      setServerError("An unexpected connection error occurred. Please try again.");
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode || otpCode.length !== 6) {
      toast("Please enter the 6-digit code", "error");
      return;
    }
    setVerifyingOtp(true);
    try {
      const endpoint = step === "phone-otp" ? "/api/auth/verify-phone-otp" : "/api/auth/verify-otp";
      const payload =
        step === "phone-otp"
          ? { userId: phoneOtpUserId, phone: phoneOtpNumber, code: otpCode }
          : { otpTicket, code: otpCode };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error ?? "OTP verification failed", "error");
        return;
      }
      toast("Signed in successfully", "success");
      router.push(json.user?.role === "ADMIN" ? "/admin" : "/dashboard/buy-now");
      router.refresh();
    } finally {
      setVerifyingOtp(false);
    }
  };

  return (
    <AuthShell
      title={step === "credentials" ? "Log in to NimohDollar" : "Enter your code"}
      subtitle={
        step === "credentials"
          ? "Check your wallet, buy data, or manage your shop."
          : step === "phone-otp"
          ? `We sent a 6-digit code by SMS to ${phoneOtpNumber}.`
          : `We sent a 6-digit code to ${otpEmail}.`
      }
    >
      <div className="space-y-4">
        {serverError && (
          <div className="rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-3 py-2.5 text-xs text-red-700 dark:text-red-400">
            {serverError}
          </div>
        )}

        {step === "credentials" ? (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* Identifier Input (Email / Username / Phone) */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]"
              >
                Email, Username, or Phone
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#5A6270] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="email"
                  {...register("email")}
                  type="text"
                  autoComplete="username"
                  placeholder="you@example.com, kwame_99, or 0240000000"
                  className="w-full h-10 rounded-xl bg-[#FAF9F6] dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] pl-9 pr-3 text-sm text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/60 dark:placeholder:text-[#98A2B3]/60 outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#0B6E4F]/15 dark:focus:ring-[#10B981]/20 transition-colors"
                />
              </div>
              {errors.email && (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.email.message}</p>
              )}
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-[#14181F] dark:text-[#F4F6F8]"
                >
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#0B6E4F] hover:text-[#08563D] dark:text-[#10B981] dark:hover:text-[#34D399] hover:underline underline-offset-4"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#5A6270] dark:text-[#98A2B3] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  {...register("password")}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  className="w-full h-10 rounded-xl bg-[#FAF9F6] dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] pl-9 pr-10 text-sm text-[#14181F] dark:text-[#F4F6F8] placeholder:text-[#5A6270]/60 dark:placeholder:text-[#98A2B3]/60 outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#0B6E4F]/15 dark:focus:ring-[#10B981]/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5A6270] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:text-[#F4F6F8]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 dark:text-red-400">{errors.password.message}</p>
              )}
            </div>

            {/* Log In Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Spinner className="h-4 w-4 text-white dark:text-[#0D1117]" />
                  <span>Logging in...</span>
                </>
              ) : (
                <>
                  <span>Log In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2 text-center">
              <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#F2EFE9] dark:bg-[#1D2530] text-[#0B6E4F] dark:text-[#10B981]">
                <KeyRound className="h-5 w-5" />
              </div>
              {devOtp && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-500/30 bg-[#FEF3C7] dark:bg-amber-500/10 px-3 py-2 text-xs font-mono text-amber-800 dark:text-amber-300">
                  Development OTP: <strong>{devOtp}</strong>
                </div>
              )}
            </div>

            <input
              type="text"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="w-full h-11 text-center text-lg font-mono tabular-nums tracking-[0.3em] rounded-xl bg-[#FAF9F6] dark:bg-[#0D1117] border border-[#E6E1D8] dark:border-[#2A3441] text-[#14181F] dark:text-[#F4F6F8] outline-none focus:border-[#0B6E4F] dark:focus:border-[#10B981] focus:ring-2 focus:ring-[#0B6E4F]/15 dark:focus:ring-[#10B981]/20"
            />

            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={verifyingOtp || otpCode.length !== 6}
              className="w-full h-10 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-white dark:text-[#0D1117] font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {verifyingOtp ? (
                <Spinner className="h-4 w-4 text-white dark:text-[#0D1117]" />
              ) : (
                <span>Verify &amp; Continue</span>
              )}
            </button>
          </div>
        )}
      </div>

      <AuthFooterLink
        href="/register"
        prompt="New to NimohDollar?"
        cta="Open Account"
      />
    </AuthShell>
  );
}
