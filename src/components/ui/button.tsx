import * as React from "react";
import { cn } from "@/lib/utils";

type Variant =
  | "default"
  | "destructive"
  | "outline"
  | "secondary"
  | "ghost"
  | "link";
type Size = "default" | "sm" | "lg" | "icon";

const variants: Record<Variant, string> = {
  default:
    "bg-[#0B6E4F] text-white hover:bg-[#08563D] dark:bg-[#10B981] dark:text-[#042419] dark:hover:bg-[#34D399] focus-visible:ring-[#0B6E4F] dark:focus-visible:ring-[#10B981]",
  destructive:
    "bg-[#DC2626] text-white hover:bg-[#B91C1C] dark:bg-[#EF4444] dark:hover:bg-[#DC2626] focus-visible:ring-[#DC2626] dark:focus-visible:ring-[#EF4444]",
  outline:
    "border border-[#E6E1D8] bg-white text-[#14181F] hover:bg-[#F2EFE9] dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:hover:bg-[#1D2530] focus-visible:ring-[#0B6E4F] dark:focus-visible:ring-[#10B981]",
  secondary:
    "bg-[#F2EFE9] text-[#14181F] hover:bg-[#E6E1D8] dark:bg-[#1D2530] dark:text-[#F4F6F8] dark:hover:bg-[#2A3441] focus-visible:ring-[#0B6E4F] dark:focus-visible:ring-[#10B981]",
  ghost:
    "text-[#5A6270] hover:bg-[#F2EFE9] hover:text-[#14181F] dark:text-[#98A2B3] dark:hover:bg-[#1D2530] dark:hover:text-[#F4F6F8] focus-visible:ring-[#0B6E4F] dark:focus-visible:ring-[#10B981]",
  link: "text-[#0B6E4F] underline-offset-4 hover:underline dark:text-[#10B981] focus-visible:ring-[#0B6E4F] dark:focus-visible:ring-[#10B981]",
};

const sizes: Record<Size, string> = {
  default: "h-10 px-4 py-2 text-sm",
  sm: "h-8 px-3 text-xs",
  lg: "h-11 px-6 text-base",
  icon: "h-9 w-9",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", type, ...props }, ref) => (
    <button
      ref={ref}
      type={type ?? "button"}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF9F6] dark:focus-visible:ring-offset-[#0D1117] disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
