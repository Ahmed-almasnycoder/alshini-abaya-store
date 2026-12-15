"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";

import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { cn } from "@/lib/utils";
import type { ProductCardData } from "@/types/domain";

type WishlistButtonProps = {
  product: ProductCardData;
  className?: string;
};

export function WishlistButton({ product, className }: WishlistButtonProps) {
  const { isSaved, toggle, openWishlist } = useWishlist();
  const saved = isSaved(product.id);

  function handleClick() {
    toggle(product);

    if (saved) {
      toast.message("أُزيلت من المفضلة", {
        description: product.name,
        duration: 2500,
      });
      return;
    }

    toast.success("أُضيفت إلى المفضلة", {
      description: product.name,
      action: { label: "عرض المفضلة", onClick: openWishlist },
      duration: 3000,
    });
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={saved}
      aria-label={saved ? `إزالة ${product.name} من المفضلة` : `إضافة ${product.name} إلى المفضلة`}
      className={cn(
        "grid size-9 place-items-center rounded-full border border-ink-900/8 bg-ivory-50/90 text-ink-600 backdrop-blur transition-colors duration-300 hover:border-rose-300 hover:text-rose-600",
        saved && "border-rose-200 bg-rose-50 text-rose-600",
        className,
      )}
    >
      <Heart
        className={cn("size-4 transition-transform", saved && "scale-110 fill-current")}
        aria-hidden="true"
      />
    </button>
  );
}
