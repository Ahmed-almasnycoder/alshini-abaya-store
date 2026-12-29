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
      className={cn("group inline-flex min-h-11 shrink-0 items-center gap-1.5 sm:gap-2.5", className)}
      aria-label={`${STORE.name} — الصفحة الرئيسية`}
    >
      <span
        className={cn(
          "relative grid size-8 shrink-0 place-items-center rounded-full border transition-transform duration-300 group-hover:scale-105 sm:size-10",
          isLight
            ? "border-gold-300/60 bg-gold-300/10 text-gold-200"
            : "border-ink-900/15 bg-champagne-light text-gold-600 dark:border-gold-300/40 dark:bg-white/5 dark:text-gold-200",
        )}
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          className="size-5 sm:size-6"
          aria-hidden="true"
        >
          {/* قوس أنيق يحيط برسم انسيابي للعباية */}
          <path
            d="M20 5c5.8 0 10.5 4.9 10.5 11v18.5H9.5V16C9.5 9.9 14.2 5 20 5Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeOpacity="0.45"
          />
          {/* رسم انسيابي فاخر لقصّة عباية مع أكمام واسعة */}
          <path
            d="M20 10.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-2.5 5.2L11.8 25l3.6 1.2L14 33h12l-1.4-6.8 3.6-1.2-5.7-9.3c-1.5 1.1-3.5 1.1-5 0Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M20 16.6V33"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeOpacity="0.65"
          />
        </svg>
      </span>

      <span className="flex flex-col">
        <span
          className={cn(
            "font-display text-sm leading-none font-extrabold whitespace-nowrap sm:text-lg",
            isLight ? "text-ivory-50" : "text-ink-950",
          )}
        >
          {STORE.name}
        </span>
        {withTagline ? (
          <span
            className={cn(
              "mt-1 text-2xs leading-none",
              isLight ? "text-ivory-200/70" : "text-ink-500",
            )}
          >
            {STORE.tagline}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
