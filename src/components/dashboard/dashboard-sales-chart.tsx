"use client";

import * as React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useTheme } from "next-themes";

const DATA_7D = [
  { name: "Mon", sales: 1200 },
  { name: "Tue", sales: 900 },
  { name: "Wed", sales: 3200 },
  { name: "Thu", sales: 3000 },
  { name: "Fri", sales: 5500 },
  { name: "Sat", sales: 6800 },
  { name: "Sun", sales: 8500 },
];

const DATA_30D = [
  { name: "W1", sales: 4500 },
  { name: "W2", sales: 8200 },
  { name: "W3", sales: 14000 },
  { name: "W4", sales: 22000 },
];

const DATA_90D = [
  { name: "Month 1", sales: 15000 },
  { name: "Month 2", sales: 38000 },
  { name: "Month 3", sales: 62000 },
];

const DATA_1Y = [
  { name: "Q1", sales: 42000 },
  { name: "Q2", sales: 85000 },
  { name: "Q3", sales: 120000 },
  { name: "Q4", sales: 195000 },
];

export function DashboardSalesChart() {
  const [period, setPeriod] = React.useState<"7D" | "30D" | "90D" | "1Y">("7D");
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";
  const primaryColor = isDark ? "#10B981" : "#0B6E4F";
  const accentColor = isDark ? "#F59E0B" : "#D97706";
  const gridColor = isDark ? "#2A3441" : "#E6E1D8";
  const tickColor = isDark ? "#98A2B3" : "#5A6270";

  const data = React.useMemo(() => {
    switch (period) {
      case "30D":
        return DATA_30D;
      case "90D":
        return DATA_90D;
      case "1Y":
        return DATA_1Y;
      default:
        return DATA_7D;
    }
  }, [period]);

  return (
    <div className="space-y-4">
      {/* Header + Time range filter pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#14181F] dark:text-[#F4F6F8]">
            Sales Overview
          </h3>
          <p className="text-[11px] text-[#5A6270] dark:text-[#98A2B3]">
            Data sold across MTN, Telecel &amp; AT
          </p>
        </div>

        <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[#F2EFE9] dark:bg-[#1D2530] border border-[#E6E1D8] dark:border-[#2A3441]">
          {(["7D", "30D", "90D", "1Y"] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                period === p
                  ? "bg-[#0B6E4F] dark:bg-[#10B981] text-white dark:text-[#0D1117]"
                  : "text-[#5A6270] dark:text-[#98A2B3] hover:text-[#14181F] dark:hover:text-[#F4F6F8]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Recharts Area Chart (Emerald + Amber) */}
      <div className="h-56 w-full pt-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="nimoSalesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={primaryColor} stopOpacity={0.24} />
                <stop offset="100%" stopColor={accentColor} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
            <XAxis
              dataKey="name"
              stroke={tickColor}
              fontSize={11}
              tickLine={false}
              axisLine={{ stroke: gridColor, strokeWidth: 1 }}
            />
            <YAxis
              stroke={tickColor}
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => (v >= 1000 ? `${v / 1000}k` : String(v))}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? "#151B23" : "#FFFFFF",
                borderColor: gridColor,
                borderRadius: "12px",
                color: isDark ? "#F4F6F8" : "#14181F",
                fontSize: "12px",
              }}
              formatter={(value: unknown) => [`GHS ${Number(value).toLocaleString()}`, "Sales"]}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke={primaryColor}
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#nimoSalesGrad)"
              dot={{ r: 3, fill: primaryColor, stroke: isDark ? "#151B23" : "#FFFFFF", strokeWidth: 1.5 }}
              activeDot={{ r: 5, fill: accentColor, stroke: isDark ? "#151B23" : "#FFFFFF", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
