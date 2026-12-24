import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] leading-none font-semibold",
  {
    variants: {
      variant: {
        gold: "bg-gold-500 text-ink-950",
        rose: "bg-rose-600 text-white",
        ink: "bg-ink-950 text-ivory-50",
        outline: "border border-ink-900/15 bg-ivory-50/80 text-ink-700",
        soft: "bg-ivory-200 text-ink-800",
        light: "bg-white/15 text-ivory-50 backdrop-blur",
        burgundy: "bg-burgundy-700 text-ivory-50",
      },
    },
    defaultVariants: {
      variant: "soft",
    },
  },
);

type BadgeProps = React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
