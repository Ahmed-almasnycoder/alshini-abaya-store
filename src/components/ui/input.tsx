import * as React from "react";

import { cn } from "@/lib/utils";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      className={cn(
        "h-11 w-full rounded-full border border-ink-900/15 bg-white/80 px-5 text-sm text-ink-900 shadow-none transition-colors placeholder:text-ink-400 hover:border-ink-900/25 focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
