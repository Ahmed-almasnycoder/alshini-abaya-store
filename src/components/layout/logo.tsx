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
      className={cn("group inline-flex items-center gap-3", className)}
      aria-label={`${STORE.name} — الصفحة الرئيسية`}
    >
      <span className="relative grid size-11 shrink-0 place-items-center">
        <span className="absolute inset-0 rotate-45 rounded-xl border border-gold-500/50 transition-transform duration-500 group-hover:rotate-[135deg]" />
        <span
          className={cn(
            "absolute inset-[6px] rotate-45 rounded-lg",
            isLight ? "bg-gold-300/10" : "bg-gold-100",
          )}
        />
        <span className="relative font-display text-lg leading-none font-extrabold text-gold-600">
          ص
        </span>
      </span>

      <span className="flex flex-col">
        <span
          className={cn(
            "font-display text-xl leading-none font-extrabold",
            isLight ? "text-ivory-50" : "text-ink-950",
          )}
        >
          {STORE.name}
        </span>
        {withTagline ? (
          <span
            className={cn(
              "mt-1 text-[10px] leading-none",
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
