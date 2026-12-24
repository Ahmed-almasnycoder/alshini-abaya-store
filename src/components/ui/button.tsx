import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all duration-300 focus-visible:ring-2 focus-visible:ring-burgundy-500 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory-50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-ink-950 text-ivory-50 shadow-soft hover:bg-ink-800 hover:shadow-lift",
        burgundy: "bg-burgundy-700 text-ivory-50 shadow-soft hover:bg-burgundy-800",
        gold: "bg-gradient-to-l from-gold-600 via-gold-500 to-gold-400 text-ink-950 shadow-gold hover:brightness-[1.06]",
        outline:
          "border border-ink-900/20 bg-transparent text-ink-900 hover:border-burgundy-500 hover:bg-burgundy-50 hover:text-burgundy-700",
        ghost: "text-ink-700 hover:bg-ink-900/5 hover:text-ink-950",
        rose: "bg-rose-500 text-white shadow-soft hover:bg-rose-600",
        light: "bg-ivory-50 text-ink-950 shadow-soft hover:bg-white",
        "outline-light":
          "border border-ivory-50/30 text-ivory-50 hover:border-burgundy-300 hover:text-burgundy-100",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-6 text-sm",
        lg: "h-12 px-8 text-base",
        icon: "size-11",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot : "button";

  return <Component className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
