import { AddToCartButton } from "@/components/product/add-to-cart-button";
import { ProductArt } from "@/components/product/product-art";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Rating } from "@/components/ui/rating";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductBadge, ProductCardData } from "@/types/domain";

const BADGE_VARIANTS: Record<ProductBadge, "ink" | "gold" | "rose" | "outline"> = {
  جديد: "ink",
  "الأكثر مبيعاً": "gold",
  خصم: "rose",
  حصري: "outline",
};

type ProductCardProps = {
  product: ProductCardData;
  className?: string;
};

export function ProductCard({ product, className }: ProductCardProps) {
  const discount = product.compareAtPrice
    ? Math.round((1 - product.price / product.compareAtPrice) * 100)
    : 0;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-3xl border border-ink-900/10 bg-white/70 transition-all duration-500 hover:-translate-y-1 hover:border-gold-400/70 hover:shadow-lift",
        className,
      )}
    >
      <div className="relative aspect-[4/5] overflow-hidden">
        <div className="absolute inset-0 transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]">
          <ProductArt art={product.art} tone={product.tone} />
        </div>

        <div className="absolute start-3 top-3 flex flex-col items-start gap-1.5 sm:start-4 sm:top-4">
          {product.badge ? (
            <Badge variant={BADGE_VARIANTS[product.badge]}>{product.badge}</Badge>
          ) : null}
          {discount > 0 ? <Badge variant="rose">خصم {discount}%</Badge> : null}
        </div>

        <WishlistButton product={product} className="absolute end-3 top-3 sm:end-4 sm:top-4" />

        <div className="absolute inset-x-3 bottom-3 translate-y-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 max-lg:translate-y-0 max-lg:opacity-100 sm:inset-x-4 sm:bottom-4">
          <AddToCartButton product={product} className="w-full" />
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
        <p className="text-[11px] font-medium text-gold-700">{product.subtitle}</p>

        <h3 className="font-display text-sm leading-6 font-bold text-ink-950 sm:text-[15px]">
          {product.name}
        </h3>

        <Rating value={product.rating} count={product.reviews} />

        <div className="mt-auto flex flex-wrap items-baseline gap-2 pt-1">
          <span className="font-display text-base font-bold text-ink-950 sm:text-lg">
            {formatPrice(product.price)}
          </span>
          {product.compareAtPrice ? (
            <s className="text-xs text-ink-400">{formatPrice(product.compareAtPrice)}</s>
          ) : null}
        </div>

        {product.colors && product.colors.length > 0 ? (
          <div className="flex items-center gap-1.5 pt-1">
            {product.colors.slice(0, 4).map((color) => (
              <span
                key={`${product.id}-${color.name}`}
                className="size-3.5 rounded-full border border-ink-900/15 ring-1 ring-white"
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
      </div>
    </article>
  );
}
