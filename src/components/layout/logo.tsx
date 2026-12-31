import Image from "next/image";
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
      className={cn(
        "group inline-flex min-h-11 shrink-0 items-center gap-2 sm:gap-2.5",
        className,
      )}
      aria-label={`${STORE.name} — الصفحة الرئيسية`}
    >
      <Image
        src="/images/brand/logo-mark.png"
        alt=""
        width={160}
        height={234}
        preload
        className={cn(
          "h-9 w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-10",
          isLight ? "invert" : "dark:invert",
        )}
      />

      <span className="flex flex-col items-start justify-center gap-1">
        <span
          className={cn(
            "font-display text-[1.1rem] leading-[1.1] font-bold whitespace-nowrap sm:text-[1.24rem]",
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
