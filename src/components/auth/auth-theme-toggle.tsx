"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export function AuthThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="h-9 w-9 rounded-xl border border-[#E6E1D8] dark:border-[#2A3441] bg-[#FFFFFF] dark:bg-[#151B23]" />
    );
  }

  const isDark = resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E6E1D8] bg-[#FFFFFF] text-[#5A6270] transition-colors hover:border-[#0B6E4F]/40 hover:text-[#14181F] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#98A2B3] dark:hover:border-[#10B981]/40 dark:hover:text-[#F4F6F8] cursor-pointer"
    >
      {isDark ? (
        <Moon className="h-4 w-4 text-[#10B981]" />
      ) : (
        <Sun className="h-4 w-4 text-[#D97706]" />
      )}
    </button>
  );
}
