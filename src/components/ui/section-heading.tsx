import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow: string;
  title: React.ReactNode;
  description?: string;
  action?: { label: string; href: string };
  align?: "start" | "center";
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "start",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "items-center text-center")}>
        <div
          className={cn(
            "flex items-center gap-3 text-[11px] font-semibold tracking-[0.2em] text-gold-700",
            align === "center" && "justify-center",
          )}
        >
          <span className="h-px w-8 bg-gold-500/60" aria-hidden="true" />
          <span>{eyebrow}</span>
        </div>
        <h2 className="mt-3 text-3xl leading-[1.25] font-bold text-ink-950 md:text-4xl">{title}</h2>
        {description ? (
          <p className="mt-3 max-w-xl text-sm leading-7 text-ink-500 md:text-base">{description}</p>
        ) : null}
      </div>

      {action ? (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-ink-900/15 px-5 py-2.5 text-sm font-medium text-ink-800 transition-colors hover:border-gold-500 hover:text-gold-700"
        >
          {action.label}
          <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
        </Link>
      ) : null}
    </div>
  );
}
