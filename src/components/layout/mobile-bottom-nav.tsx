"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingBag } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { cn, formatItemCount } from "@/lib/utils";

const ITEM_CLASS =
  "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { count, openCart } = useCart();
  const { count: wishlistCount, openWishlist } = useWishlist();

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-900/10 bg-ivory-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
      aria-label="تنقل سريع"
    >
      <div className="grid grid-cols-4">
        <Link
          href="/"
          className={cn(ITEM_CLASS, pathname === "/" ? "text-gold-700" : "text-ink-500")}
          aria-current={pathname === "/" ? "page" : undefined}
        >
          <Home className="size-5" aria-hidden="true" />
          الرئيسية
        </Link>

        <Link
          href="/abayas"
          className={cn(
            ITEM_CLASS,
            pathname.startsWith("/abayas") ? "text-gold-700" : "text-ink-500 hover:text-ink-900",
          )}
        >
          <LayoutGrid className="size-5" aria-hidden="true" />
          العبايات
        </Link>

        <button
          type="button"
          onClick={openWishlist}
          className={cn(ITEM_CLASS, "text-ink-500 hover:text-ink-900")}
          aria-label={`المفضلة — ${formatItemCount(wishlistCount)}`}
        >
          <span className="relative" aria-hidden="true">
            <Heart className="size-5" />
            {wishlistCount > 0 ? <CountBadge value={wishlistCount} tone="rose" /> : null}
          </span>
          المفضلة
        </button>

        <button
          type="button"
          onClick={openCart}
          className={cn(ITEM_CLASS, "text-ink-500 hover:text-ink-900")}
          aria-label={`السلة — ${formatItemCount(count)}`}
        >
          <span className="relative" aria-hidden="true">
            <ShoppingBag className="size-5" />
            {count > 0 ? <CountBadge value={count} tone="gold" /> : null}
          </span>
          السلة
        </button>
      </div>
    </nav>
  );
}

function CountBadge({ value, tone }: { value: number; tone: "rose" | "gold" }) {
  return (
    <span
      className={cn(
        "absolute -end-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full px-1 text-[9px] leading-4 font-bold",
        tone === "rose" ? "bg-rose-600 text-white" : "bg-gold-500 text-ink-950",
      )}
    >
      {value}
    </span>
  );
}
