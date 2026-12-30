"use client";

import React, { useEffect, useState } from "react";
import { Download, MoreVertical, PlusSquare, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type PlatformKind = "ios" | "android" | "desktop";

function detectPlatform(): PlatformKind {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent || "";
  if (/iPad|iPhone|iPod/i.test(ua)) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function isRunningStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)")?.matches === true ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

// Shared lightweight store so clicking the header/hero "Install App" button
// can trigger the same native prompt or guide modal as the persistent pop-up.
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(hasPrompt: boolean) => void>();
const openGuideListeners = new Set<() => void>();

export function InstallAppButton({
  variant = "header",
}: {
  variant?: "header" | "hero";
}) {
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setInstalled(isRunningStandalone());
  }, []);

  if (installed) return null;

  const handleClick = async () => {
    if (globalDeferredPrompt) {
      try {
        await globalDeferredPrompt.prompt();
        const choice = await globalDeferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          globalDeferredPrompt = null;
          promptListeners.forEach((cb) => cb(false));
          setInstalled(true);
          return;
        }
      } catch {
        // Fallback to guide modal below
      }
    }
    openGuideListeners.forEach((cb) => cb());
  };

  if (variant === "hero") {
    return (
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#E8F5F0] dark:bg-[#10B981]/15 hover:bg-[#D1FAE5] dark:hover:bg-[#10B981]/25 px-4 text-xs font-semibold text-[#0B6E4F] dark:text-[#34D399] transition-colors cursor-pointer"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B6E4F]/25 dark:border-[#10B981]/30 bg-[#E8F5F0] dark:bg-[#10B981]/15 hover:bg-[#D1FAE5] dark:hover:bg-[#10B981]/25 px-3 py-2 text-xs font-semibold text-[#0B6E4F] dark:text-[#34D399] transition-colors cursor-pointer"
    >
      <Download className="h-3.5 w-3.5" />
      <span className="hidden sm:inline">Install App</span>
      <span className="sm:hidden">App</span>
    </button>
  );
}

export function InstallAppPopup() {
  const [standalone, setStandalone] = useState(true);
  const [bannerVisible, setBannerVisible] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [platform, setPlatform] = useState<PlatformKind>("desktop");
  const [canNativeInstall, setCanNativeInstall] = useState(false);

  useEffect(() => {
    const isInstalled = isRunningStandalone();
    setStandalone(isInstalled);
    setPlatform(detectPlatform());

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    if (isInstalled) return;

    // Show persistent pop-up on the homepage unless dismissed in this tab session
    const dismissedThisSession =
      typeof sessionStorage !== "undefined" &&
      sessionStorage.getItem("nimoh_install_banner_dismissed") === "1";
    if (!dismissedThisSession) {
      setBannerVisible(true);
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      globalDeferredPrompt = e as BeforeInstallPromptEvent;
      setCanNativeInstall(true);
      promptListeners.forEach((cb) => cb(true));
    };

    const onAppInstalled = () => {
      globalDeferredPrompt = null;
      setCanNativeInstall(false);
      setStandalone(true);
      setBannerVisible(false);
      setGuideOpen(false);
    };

    const onPromptChange = (hasPrompt: boolean) => setCanNativeInstall(hasPrompt);
    const onOpenGuide = () => setGuideOpen(true);

    promptListeners.add(onPromptChange);
    openGuideListeners.add(onOpenGuide);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);

    return () => {
      promptListeners.delete(onPromptChange);
      openGuideListeners.delete(onOpenGuide);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  if (standalone) return null;

  const handleInstallClick = async () => {
    if (globalDeferredPrompt) {
      try {
        await globalDeferredPrompt.prompt();
        const choice = await globalDeferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          globalDeferredPrompt = null;
          setCanNativeInstall(false);
          setBannerVisible(false);
          return;
        }
      } catch {
        // Fallback to manual instructions
      }
    }
    setGuideOpen(true);
  };

  const dismissBanner = () => {
    setBannerVisible(false);
    try {
      sessionStorage.setItem("nimoh_install_banner_dismissed", "1");
    } catch {}
  };

  return (
    <>
      {/* Persistent Install App Pop-up */}
      {bannerVisible && (
        <div
          role="region"
          aria-label="Install NimohDollar App"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-40 sm:w-[360px] rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF]/95 dark:bg-[#151B23]/95 backdrop-blur-md p-4 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#042419]">
              <Smartphone className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-sm font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  Install NimohDollar App
                </p>
                <button
                  type="button"
                  onClick={dismissBanner}
                  aria-label="Dismiss install prompt"
                  className="rounded-lg p-1 text-[#7A828F] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-0.5 text-xs text-[#5A6270] dark:text-[#98A2B3] leading-snug">
                Add NimohDollar to your home screen for 1-tap data buying on Android, iPhone, or desktop.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] px-3 text-xs font-semibold text-white dark:text-[#042419] transition-colors cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>{canNativeInstall ? "Install Now" : "Install App"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="inline-flex h-9 items-center justify-center rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] px-3 text-xs font-semibold text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8] cursor-pointer"
                >
                  How?
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cross-Platform Install Instructions Modal (iOS, Android, Desktop) */}
      {guideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="install-guide-title"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="w-full sm:max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23] p-5 sm:p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F5F0] dark:bg-[#10B981]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#0B6E4F] dark:text-[#34D399]">
                  Browser App
                </span>
                <h3
                  id="install-guide-title"
                  className="mt-2 font-display text-xl font-bold text-[#14181F] dark:text-[#F4F6F8]"
                >
                  Add NimohDollar to Home Screen
                </h3>
                <p className="mt-1 text-xs text-[#5A6270] dark:text-[#98A2B3]">
                  Opens like a real app right on the home page. No app store needed.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close"
                className="rounded-xl p-1.5 text-[#5A6270] hover:bg-[#F2EFE9] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {canNativeInstall && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="mt-4 w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B6E4F] hover:bg-[#08563D] dark:bg-[#10B981] dark:hover:bg-[#34D399] text-sm font-semibold text-white dark:text-[#042419] transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>Install Automatically</span>
              </button>
            )}

            <div className="mt-4 space-y-3 text-xs">
              {/* iPhone / iPad */}
              <div
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  platform === "ios"
                    ? "border-[#0B6E4F] bg-[#E8F5F0]/50 dark:border-[#10B981] dark:bg-[#10B981]/10"
                    : "border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117]"
                }`}
              >
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  iPhone / iPad (Safari)
                </p>
                <p className="text-[#5A6270] dark:text-[#98A2B3] flex items-center gap-1.5 flex-wrap">
                  <span>1. Tap the</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-[#151B23] px-1.5 py-0.5 font-semibold text-[#14181F] dark:text-[#F4F6F8] border border-[#E6E1D8] dark:border-[#2A3441]">
                    <Share className="h-3 w-3 text-[#0B6E4F] dark:text-[#10B981]" /> Share
                  </span>
                  <span>button at the bottom of Safari.</span>
                </p>
                <p className="text-[#5A6270] dark:text-[#98A2B3] flex items-center gap-1.5 flex-wrap">
                  <span>2. Scroll down and tap</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-white dark:bg-[#151B23] px-1.5 py-0.5 font-semibold text-[#14181F] dark:text-[#F4F6F8] border border-[#E6E1D8] dark:border-[#2A3441]">
                    <PlusSquare className="h-3 w-3 text-[#0B6E4F] dark:text-[#10B981]" /> Add to Home Screen
                  </span>
                  <span>then tap Add.</span>
                </p>
              </div>

              {/* Android */}
              <div
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  platform === "android"
                    ? "border-[#0B6E4F] bg-[#E8F5F0]/50 dark:border-[#10B981] dark:bg-[#10B981]/10"
                    : "border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117]"
                }`}
              >
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  Android (Chrome / Edge)
                </p>
                <p className="text-[#5A6270] dark:text-[#98A2B3] flex items-center gap-1.5 flex-wrap">
                  <span>1. Tap the</span>
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-white dark:bg-[#151B23] px-1.5 py-0.5 font-semibold text-[#14181F] dark:text-[#F4F6F8] border border-[#E6E1D8] dark:border-[#2A3441]">
                    <MoreVertical className="h-3 w-3 text-[#0B6E4F] dark:text-[#10B981]" /> Menu
                  </span>
                  <span>at the top right of Chrome.</span>
                </p>
                <p className="text-[#5A6270] dark:text-[#98A2B3]">
                  2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                </p>
              </div>

              {/* Desktop */}
              <div
                className={`rounded-xl border p-3.5 space-y-1.5 ${
                  platform === "desktop"
                    ? "border-[#0B6E4F] bg-[#E8F5F0]/50 dark:border-[#10B981] dark:bg-[#10B981]/10"
                    : "border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117]"
                }`}
              >
                <p className="font-bold text-[#14181F] dark:text-[#F4F6F8]">
                  Computer (Chrome / Edge)
                </p>
                <p className="text-[#5A6270] dark:text-[#98A2B3]">
                  Click the <strong>Install</strong> icon on the right side of the address bar, or open browser Menu &rarr; <strong>Install NimohDollar</strong>.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="mt-5 w-full h-10 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FAF9F6] dark:bg-[#0D1117] text-xs font-semibold text-[#14181F] dark:text-[#F4F6F8] hover:bg-[#F2EFE9] dark:hover:bg-[#1D2530] transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
