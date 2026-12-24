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
            "flex items-center gap-3 text-2xs font-semibold text-burgundy-700",
            align === "center" && "justify-center",
          )}
        >
          <span className="h-px w-6 bg-burgundy-600/50" aria-hidden="true" />
          <span>{eyebrow}</span>
        </div>
        <h2 className="mt-4 text-[1.8rem] leading-[1.25] font-bold text-ink-950 sm:text-4xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-3 max-w-lg text-sm leading-7 text-ink-500 md:text-[15px]">
            {description}
          </p>
        ) : null}
      </div>

      {action ? (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-2 self-start rounded-sm border-b border-ink-900/20 pb-1.5 text-xs font-semibold text-ink-800 transition-colors hover:border-burgundy-600 hover:text-burgundy-700 focus-visible:ring-2 focus-visible:ring-burgundy-500 focus-visible:ring-offset-4 focus-visible:ring-offset-ivory-50 focus-visible:outline-none"
        >
          {action.label}
          <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
        </Link>
      ) : null}
    </div>
  );
}
