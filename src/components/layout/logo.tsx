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
      className={cn("group inline-flex min-h-11 shrink-0 items-center gap-2 sm:gap-3", className)}
      aria-label={`${STORE.name} — الصفحة الرئيسية`}
    >
      <span className="relative grid size-9 shrink-0 place-items-center sm:size-11">
        <span
          className={cn(
            "absolute inset-0 rotate-45 rounded-xl border transition-transform duration-500 group-hover:rotate-[135deg]",
            isLight ? "border-gold-300/60" : "border-gold-500/50",
          )}
        />
        <span
          className={cn(
            "absolute inset-[6px] rotate-45 rounded-lg",
            isLight ? "bg-gold-300/15" : "bg-gold-100",
          )}
        />
        <span
          className={cn(
            "relative font-display text-base leading-none font-extrabold sm:text-lg",
            isLight ? "text-gold-200" : "text-gold-600",
          )}
        >
          ص
        </span>
      </span>

      <span className="flex flex-col">
        <span
          className={cn(
            "font-display text-base leading-none font-extrabold whitespace-nowrap sm:text-xl",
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
