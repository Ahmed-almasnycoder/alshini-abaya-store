import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

type RatingProps = {
  value: number;
  count?: number;
  className?: string;
  showValue?: boolean;
};

export function Rating({ value, count, className, showValue = false }: RatingProps) {
  const rounded = Math.round(value);

  return (
    <div
      className={cn("flex items-center gap-1.5", className)}
      role="img"
      aria-label={`التقييم ${value} من 5`}
    >
      <div className="flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            className={cn(
              "size-3.5",
              index < rounded ? "fill-gold-500 text-gold-500" : "fill-ink-200 text-ink-200",
            )}
          />
        ))}
      </div>
      {showValue ? <span className="text-xs font-semibold text-ink-700">{value}</span> : null}
      {typeof count === "number" ? (
        <span className="text-[11px] text-ink-400">({count})</span>
      ) : null}
    </div>
  );
}
