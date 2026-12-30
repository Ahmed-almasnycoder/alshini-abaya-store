import { DaraaDiamond } from "@/components/daraa/qamariya";
import { cn } from "@/lib/utils";

type DaraaSectionHeadingProps = {
  readonly id?: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description?: string;
  readonly align?: "center" | "start";
  readonly className?: string;
};

/** عنوان أقسام فرع الدروع بمعيّنات ذهبية وتباعد طبيعي للحروف العربية. */
export function DaraaSectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: DaraaSectionHeadingProps) {
  const centered = align === "center";

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        centered ? "items-center text-center" : "items-start text-start",
        className,
      )}
    >
      <p className="inline-flex items-center gap-2 text-xs font-bold text-champagne-dark">
        <DaraaDiamond />
        <span>{eyebrow}</span>
        {centered ? (
          <DaraaDiamond />
        ) : (
          <span
            aria-hidden="true"
            className="h-px w-8 bg-gradient-to-l from-daraa-gold/70 to-transparent"
          />
        )}
      </p>
      <h2
        id={id}
        className={cn(
          "font-display leading-snug font-extrabold text-ink-950",
          centered ? "text-[1.6rem] sm:text-[2.05rem]" : "text-[1.45rem] sm:text-[1.9rem]",
        )}
      >
        {title}
      </h2>
      {description ? (
        <p className="max-w-xl text-xs leading-6 text-ink-600 sm:text-sm sm:leading-7">
          {description}
        </p>
      ) : null}
    </div>
  );
}
