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
        "relative inline-flex size-11 items-center justify-center rounded-full text-ink-800 transition-colors hover:bg-ink-900/5 hover:text-ink-950",
        className,
      )}
      aria-label={`المفضلة — ${formatItemCount(count)}`}
    >
      <Heart className="size-5" aria-hidden="true" />
      {count > 0 ? (
        <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-rose-600 px-1 text-[10px] leading-5 font-bold text-white">
          {count}
        </span>
      ) : null}
    </button>
  );
}
