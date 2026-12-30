import Link from "next/link";

import { STORE } from "@/lib/constants";
import { cn } from "@/lib/utils";

type LogoProps = {
  variant?: "dark" | "light";
  withTagline?: boolean;
  className?: string;
};

export function Logo({ variant = "dark", withTagline = true, className }: LogoProps) {
  const isLight = variant === "light";

  return (
    <Link
      href="/"
      className={cn("group inline-flex min-h-11 shrink-0 items-center gap-2.5", className)}
      aria-label={`${STORE.name} — الصفحة الرئيسية`}
    >
      {/* خط عمودي هادئ يمنح الشعار أناقة نظيفة بلا رموز مزدحمة */}
      <span
        aria-hidden="true"
        className={cn(
          "h-6 w-[1.5px] shrink-0 rounded-full transition-colors duration-300 sm:h-7",
          isLight ? "bg-gold-300/75" : "bg-daraa-gold/75 group-hover:bg-daraa-gold",
        )}
      />

      <span className="flex flex-col items-start justify-center gap-1">
        <span
          className={cn(
            "font-display text-[1.12rem] leading-[1.1] font-bold whitespace-nowrap sm:text-[1.28rem]",
            isLight ? "text-ivory-50" : "text-ink-950",
          )}
        >
          {STORE.shortName}
        </span>
        <span
          className={cn(
            "text-[10px] leading-none font-medium whitespace-nowrap sm:text-[11px]",
            isLight ? "text-gold-200/85" : "text-gold-600 dark:text-gold-200",
          )}
        >
          {withTagline ? STORE.tagline : STORE.brandSubtitle}
        </span>
      </span>
    </Link>
  );
}
