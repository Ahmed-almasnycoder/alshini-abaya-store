"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Home, LayoutGrid, ShoppingBag, Sparkles } from "lucide-react";

import { useCart } from "@/components/cart/cart-provider";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { cn, formatItemCount } from "@/lib/utils";

const ITEM_CLASS =
  "relative flex flex-col items-center gap-1 py-2.5 text-2xs font-medium transition-colors";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { count, openCart } = useCart();
  const { count: wishlistCount, openWishlist } = useWishlist();

  const isHome = pathname === "/";
  const isAbayas = pathname === "/abayas" || pathname.startsWith("/abayas/");
  const isDaraa = pathname === "/daraa" || pathname.startsWith("/daraa/");

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-900/10 bg-ivory-50/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_-20px_rgb(0_0_0/0.18)] backdrop-blur-xl lg:hidden"
      aria-label="تنقل سريع"
    >
      <div className="grid grid-cols-5">
        <Link
          href="/"
          className={cn(
            ITEM_CLASS,
            isHome
              ? "font-bold text-burgundy-700 before:absolute before:top-0 before:h-[2px] before:w-9 before:rounded-full before:bg-burgundy-700"
              : "text-ink-500 hover:text-burgundy-700",
          )}
          aria-current={isHome ? "page" : undefined}
        >
          <Home className="size-5" aria-hidden="true" />
          الرئيسية
        </Link>

        <Link
          href="/abayas"
          className={cn(
            ITEM_CLASS,
            isAbayas
              ? "font-bold text-burgundy-700 before:absolute before:top-0 before:h-[2px] before:w-9 before:rounded-full before:bg-burgundy-700"
              : "text-ink-500 hover:text-burgundy-700",
          )}
          aria-current={isAbayas ? "page" : undefined}
        >
          <LayoutGrid className="size-5" aria-hidden="true" />
          العبايات
        </Link>

        <Link
          href="/daraa"
          className={cn(
            ITEM_CLASS,
            isDaraa
              ? "font-bold text-burgundy-700 before:absolute before:top-0 before:h-[2px] before:w-9 before:rounded-full before:bg-burgundy-700"
              : "text-ink-500 hover:text-burgundy-700",
          )}
          aria-current={isDaraa ? "page" : undefined}
        >
          <Sparkles className="size-5" aria-hidden="true" />
          الدروع
        </Link>

        <button
          type="button"
          onClick={openWishlist}
          className={cn(ITEM_CLASS, "text-ink-500 hover:text-burgundy-700")}
          aria-label={`المفضلة — ${formatItemCount(wishlistCount)}`}
        >
          <span className="relative" aria-hidden="true">
            <Heart className="size-5" />
            {wishlistCount > 0 ? <CountBadge value={wishlistCount} /> : null}
          </span>
          المفضلة
        </button>

        <button
          type="button"
          onClick={openCart}
          className={cn(ITEM_CLASS, "text-ink-500 hover:text-burgundy-700")}
          aria-label={`السلة — ${formatItemCount(count)}`}
        >
          <span className="relative" aria-hidden="true">
            <ShoppingBag className="size-5" />
            {count > 0 ? <CountBadge value={count} /> : null}
          </span>
          السلة
        </button>
      </div>
    </nav>
  );
}

function CountBadge({ value }: { value: number }) {
  return (
    <span className="absolute -end-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-burgundy-700 px-1 text-[9px] leading-4 font-bold text-ivory-50">
      {value}
    </span>
  );
}
