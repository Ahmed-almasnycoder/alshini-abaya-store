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
  align = "center",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center"
          ? "items-center text-center"
          : "sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "flex flex-col items-center text-center")}>
        {eyebrow ? (
          <p className="text-2xs font-medium tracking-[0.12em] text-ink-500">{eyebrow}</p>
        ) : null}
        <h2
          className={cn(
            "mt-1 text-xl leading-[1.3] font-bold text-ink-950 sm:text-2xl lg:text-[1.7rem]",
            align === "center" &&
              "after:mx-auto after:mt-2 after:block after:h-[2.5px] after:w-10 after:rounded-full after:bg-ink-950",
          )}
        >
          {title}
        </h2>
        {description ? (
          <p className="mt-2 max-w-lg text-sm leading-7 text-ink-500">
            {description}
          </p>
        ) : null}
      </div>

      {action && align !== "center" ? (
        <Link
          href={action.href}
          className="group inline-flex shrink-0 items-center gap-2 self-start rounded-sm border-b border-ink-900/20 pb-1.5 text-xs font-semibold text-ink-900 transition-colors hover:border-ink-950 hover:text-ink-950 focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-4 focus-visible:ring-offset-white focus-visible:outline-none"
        >
          {action.label}
          <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
        </Link>
      ) : null}
    </div>
  );
}
