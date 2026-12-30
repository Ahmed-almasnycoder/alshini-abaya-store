import Link from "next/link";

import { AddToCartButton } from "@/components/product/add-to-cart-button";
import { ProductImage } from "@/components/product/product-image";
import { QuickViewDialog } from "@/components/product/quick-view-dialog";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductBadge, ProductCardData } from "@/types/domain";

const BADGE_VARIANTS: Record<Exclude<ProductBadge, "الأكثر مبيعاً">, "burgundy" | "ink" | "outline"> = {
  جديد: "burgundy",
  خصم: "ink",
  حصري: "outline",
};

const MEDIA_ASPECT = {
  "4/5": "aspect-[4/5]",
  "2/3": "aspect-[2/3]",
  "3/4": "aspect-[3/4]",
} as const;

type ProductCardProps = {
  product: ProductCardData;
  className?: string;
  mediaAspect?: keyof typeof MEDIA_ASPECT;
};

export function ProductCard({ product, className, mediaAspect = "4/5" }: ProductCardProps) {
  const isDaraa = product.category === "daraa";
  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0;
  // شارة «الأكثر مبيعاً» لا تُعرض دون أرقام مبيعات حقيقية.
  const badge =
    product.badge && product.badge !== "الأكثر مبيعاً" ? product.badge : null;

  if (isDaraa) {
    const primaryColor = product.colors?.[0];

    return (
      <article
        className={cn(
          "group relative flex h-full flex-col overflow-hidden rounded-[1.35rem] border border-daraa-gold/30 bg-card shadow-[0_8px_24px_-16px_rgba(10,29,24,0.22)] transition-all duration-300 hover:-translate-y-1 hover:border-daraa-gold hover:shadow-[0_24px_48px_-22px_rgba(10,29,24,0.35)]",
          className,
        )}
      >
        <div className="relative overflow-hidden bg-sand-100">
          <Link
            href={`/products/${product.slug}`}
            className="block aspect-[3/4] overflow-hidden"
            aria-label={`عرض ${product.name}`}
          >
            <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]">
              <ProductImage
                art={product.art}
                tone={product.tone}
                imageUrl={product.imageUrl}
                alt={product.name}
                fit="cover"
                className="bg-sand-100"
              />
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-daraa-night/25 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100"
            />
          </Link>

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-2 rounded-[0.95rem] border border-daraa-gold/25 transition-colors duration-300 group-hover:border-daraa-gold/60"
          />

          {badge || discount > 0 ? (
            <div className="absolute start-3.5 top-3.5 flex flex-col items-start gap-1">
              {discount > 0 ? (
                <Badge className="rounded-full border border-daraa-gold/30 bg-daraa-garnet px-2.5 py-1 text-[10px] font-bold text-daraa-cream tabular-nums shadow-sm">
                  -{discount}%
                </Badge>
              ) : badge ? (
                <Badge className="rounded-full border border-daraa-gold/40 bg-daraa-night/90 px-2.5 py-1 text-[10px] font-semibold text-daraa-gold-light shadow-sm backdrop-blur-xs">
                  {badge}
                </Badge>
              ) : null}
            </div>
          ) : null}

          <div className="absolute end-3.5 top-3.5">
            <WishlistButton
              product={product}
              className="static size-9 border border-daraa-gold/35 bg-card/90 text-daraa-emerald shadow-sm backdrop-blur-sm hover:border-daraa-gold hover:bg-daraa-night hover:text-daraa-gold-light"
            />
          </div>

          <div className="absolute bottom-3.5 left-1/2 hidden -translate-x-1/2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100 sm:block">
            <QuickViewDialog
              product={product}
              className="grid border-daraa-gold/45 bg-daraa-night/90 text-daraa-gold-light shadow-md backdrop-blur-sm hover:bg-daraa-emerald"
            />
          </div>
        </div>

        <div className="relative flex flex-1 flex-col gap-1.5 px-3.5 pt-3.5 pb-3.5 text-center sm:px-4">
          <div className="flex items-center justify-center gap-1.5 text-[10px] font-semibold tracking-[0.12em] text-champagne-dark">
            <span aria-hidden="true" className="size-1 rotate-45 bg-daraa-gold" />
            <span className="truncate">{product.subtitle || "تشكيلة الدروع"}</span>
            <span aria-hidden="true" className="size-1 rotate-45 bg-daraa-gold" />
          </div>

          <h3 className="line-clamp-2 min-h-[2.6rem] font-display text-[13px] leading-snug font-bold text-ink-950 sm:text-[14px]">
            <Link
              href={`/products/${product.slug}`}
              className="transition-colors hover:text-daraa-emerald dark:hover:text-daraa-gold-light"
            >
              {product.name}
            </Link>
          </h3>

          <div className="mt-auto flex flex-col items-center gap-2 pt-1">
            <div className="flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5">
              <span
                className={cn(
                  "font-display text-[15px] font-extrabold tabular-nums sm:text-base",
                  product.compareAtPrice
                    ? "text-daraa-garnet dark:text-rose-400"
                    : "text-daraa-emerald dark:text-daraa-gold-light",
                )}
              >
                {formatPrice(product.price)}
              </span>
              {product.compareAtPrice ? (
                <s className="text-[11px] text-ink-400 tabular-nums">
                  {formatPrice(product.compareAtPrice)}
                </s>
              ) : null}
            </div>

            {primaryColor ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-daraa-gold/25 bg-champagne-light/60 px-2.5 py-0.5 text-[10px] font-medium text-ink-700">
                <span
                  aria-hidden="true"
                  className="size-2.5 rounded-full border border-black/15"
                  style={{ backgroundColor: primaryColor.hex }}
                />
                <span>{primaryColor.name}</span>
              </div>
            ) : null}
          </div>

          <AddToCartButton
            product={product}
            buttonVariant="outline"
            className="mt-2.5 hidden w-full rounded-full border-daraa-gold/60 bg-transparent text-xs font-bold text-daraa-emerald hover:border-daraa-night hover:bg-daraa-night hover:text-daraa-gold-light dark:text-daraa-gold-light dark:hover:bg-daraa-gold dark:hover:text-daraa-night lg:inline-flex"
          />
        </div>

        <AddToCartButton
          product={product}
          buttonVariant="primary"
          className="w-full rounded-none border-t border-daraa-gold/25 bg-daraa-night py-2.5 text-xs font-bold text-daraa-gold-light hover:bg-daraa-emerald lg:hidden"
        />
      </article>
    );
  }

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-ink-100 bg-white shadow-[0_2px_12px_-6px_rgb(0_0_0/0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:border-ink-200 hover:shadow-soft",
        className,
      )}
    >
      <div className="relative overflow-hidden bg-media">
        <Link
          href={`/products/${product.slug}`}
          className={cn("block overflow-hidden", MEDIA_ASPECT[mediaAspect])}
          aria-label={`عرض ${product.name}`}
        >
          <div className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]">
            <ProductImage
              art={product.art}
              tone={product.tone}
              imageUrl={product.imageUrl}
              alt={product.name}
            />
          </div>
        </Link>

        {badge || discount > 0 ? (
          <div className="absolute start-2.5 top-2.5 flex flex-col items-start gap-1">
            {discount > 0 ? (
              <Badge variant="ink" className="rounded-full bg-ink-950 px-2.5 py-1 text-[10px] font-bold text-ivory-50 tabular-nums shadow-sm">
                -{discount}%
              </Badge>
            ) : badge ? (
              <Badge variant={BADGE_VARIANTS[badge]} className="rounded-full px-2.5 py-1 text-[10px] shadow-sm">
                {badge}
              </Badge>
            ) : null}
          </div>
        ) : null}

        <div className="absolute end-2.5 top-2.5">
          <WishlistButton
            product={product}
            className="static size-9 border border-ink-100 bg-white/95 shadow-sm backdrop-blur-sm"
          />
        </div>

        <div className="absolute bottom-3 left-1/2 hidden -translate-x-1/2 opacity-0 transition-opacity duration-200 group-hover:opacity-100 focus-within:opacity-100 sm:block">
          <QuickViewDialog product={product} className="grid bg-white/95 backdrop-blur-sm" />
        </div>
      </div>

      <div className="flex flex-1 flex-col items-center gap-1 px-3 pt-3 pb-3 text-center">
        <h3 className="line-clamp-2 min-h-[2.6rem] text-[13px] leading-snug font-medium text-ink-900 sm:text-sm">
          <Link
            href={`/products/${product.slug}`}
            className="transition-colors hover:text-ink-950"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5 pt-0.5">
          <span
            className={cn(
              "font-display text-[15px] font-bold tabular-nums",
              product.compareAtPrice ? "text-sale" : "text-ink-950",
            )}
          >
            {formatPrice(product.price)}
          </span>
          {product.compareAtPrice ? (
            <s className="text-[11px] text-ink-400 tabular-nums">{formatPrice(product.compareAtPrice)}</s>
          ) : null}
        </div>

        <AddToCartButton
          product={product}
          buttonVariant="outline"
          className="mt-2.5 hidden w-full rounded-full border-ink-900 bg-white text-xs font-medium text-ink-950 hover:bg-ink-950 hover:text-ivory-50 lg:inline-flex"
        />
      </div>

      <AddToCartButton
        product={product}
        buttonVariant="primary"
        className="w-full rounded-none bg-ink-950 py-2.5 text-xs font-medium text-ivory-50 hover:bg-ink-800 lg:hidden"
      />
    </article>
  );
}
