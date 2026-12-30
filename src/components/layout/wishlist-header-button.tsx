"use client";

import { Heart } from "lucide-react";

import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { cn, formatItemCount } from "@/lib/utils";

export function WishlistHeaderButton({ className }: { className?: string }) {
  const { count, openWishlist } = useWishlist();

  return (
    <button
      type="button"
      onClick={openWishlist}
      className={cn(
        "relative inline-flex size-11 items-center justify-center rounded-full text-ink-800 transition-colors hover:bg-ivory-100 hover:text-ink-950 dark:text-ink-100 dark:hover:bg-white/10",
        className,
      )}
      aria-label={`المفضلة — ${formatItemCount(count)}`}
    >
      <Heart className="size-5" aria-hidden="true" />
      {count > 0 ? (
        <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-burgundy-700 px-1 text-2xs leading-5 font-bold text-ivory-50">
          {count}
        </span>
      ) : null}
    </button>
  );
}
