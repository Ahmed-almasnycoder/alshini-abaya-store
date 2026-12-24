import Link from "next/link";

import { AddToCartButton } from "@/components/product/add-to-cart-button";
import { ProductImage } from "@/components/product/product-image";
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
} as const;

type ProductCardProps = {
  product: ProductCardData;
  className?: string;
  mediaAspect?: keyof typeof MEDIA_ASPECT;
};

export function ProductCard({ product, className, mediaAspect = "4/5" }: ProductCardProps) {
  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0;
  // شارة «الأكثر مبيعاً» لا تُعرض دون أرقام مبيعات حقيقية.
  const badge =
    product.badge && product.badge !== "الأكثر مبيعاً" ? product.badge : null;

  return (
    <article className={cn("group relative flex h-full flex-col", className)}>
      <div className="relative overflow-hidden rounded-[1.35rem]">
        <Link
          href={`/products/${product.slug}`}
          className={cn("block overflow-hidden", MEDIA_ASPECT[mediaAspect])}
          aria-label={`عرض ${product.name}`}
        >
          <div className="h-full w-full transition-transform duration-[900ms] ease-out group-hover:scale-[1.035]">
            <ProductImage
              art={product.art}
              tone={product.tone}
              imageUrl={product.imageUrl}
              alt={product.name}
            />
          </div>
        </Link>

        <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5">
          {badge ? (
            <Badge variant={BADGE_VARIANTS[badge]}>{badge}</Badge>
          ) : null}
          {discount > 0 ? <Badge variant="ink">خصم {discount}%</Badge> : null}
        </div>

        <WishlistButton product={product} className="absolute end-3 top-3" />

        <div className="absolute inset-x-3 bottom-3 hidden translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 lg:block">
          <AddToCartButton product={product} buttonVariant="light" className="w-full shadow-none" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 pt-4">
        <p className="text-[10px] font-medium tracking-[0.14em] text-burgundy-600">
          {product.subtitle}
        </p>

        <h3 className="text-[15px] leading-6 font-semibold text-ink-950">
          <Link
            href={`/products/${product.slug}`}
            className="transition-colors hover:text-burgundy-700"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 gap-y-1 pt-2">
          <span className="font-display text-[17px] font-bold text-ink-950">
            {formatPrice(product.price)}
          </span>
          {product.compareAtPrice ? (
            <s className="text-[11px] text-ink-400">{formatPrice(product.compareAtPrice)}</s>
          ) : null}
        </div>

        {product.colors && product.colors.length > 0 ? (
          <div className="flex items-center gap-1.5 pt-1.5">
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={`${product.id}-${color.name}`}
                className="size-3 rounded-full border border-ink-900/10 ring-1 ring-white"
                style={{ backgroundColor: color.hex }}
                title={color.name}
                role="img"
                aria-label={color.name}
              />
            ))}
            {product.colors.length > 4 ? (
              <span className="text-[10px] text-ink-400">+{product.colors.length - 4}</span>
            ) : null}
          </div>
        ) : null}

        <AddToCartButton
          product={product}
          buttonVariant="outline"
          className="mt-3 w-full text-[11px] lg:hidden"
        />
      </div>
    </article>
  );
}
