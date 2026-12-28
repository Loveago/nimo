import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex h-10 w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2 text-sm text-[#14181F] transition-colors placeholder:text-[#7A828F] caret-[#0B6E4F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:placeholder:text-[#6B7585] dark:caret-[#10B981] dark:focus-visible:ring-[#10B981]",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[76px] w-full rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2.5 text-sm text-[#14181F] transition-colors placeholder:text-[#7A828F] caret-[#0B6E4F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:placeholder:text-[#6B7585] dark:caret-[#10B981] dark:focus-visible:ring-[#10B981]",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      "flex h-10 w-full appearance-none rounded-xl border border-[#E6E1D8] bg-white px-3.5 py-2 text-sm text-[#14181F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B6E4F] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#2A3441] dark:bg-[#151B23] dark:text-[#F4F6F8] dark:focus-visible:ring-[#10B981] [&>option]:bg-white [&>option]:text-[#14181F] dark:[&>option]:bg-[#151B23] dark:[&>option]:text-[#F4F6F8]",
      className
    )}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export const Label = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "text-sm font-semibold leading-none text-[#14181F] dark:text-[#F4F6F8]",
      className
    )}
    {...props}
  />
));
Label.displayName = "Label";
