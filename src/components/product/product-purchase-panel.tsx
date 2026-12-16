"use client";

import * as React from "react";
import { ShieldCheck, Truck } from "lucide-react";

import { AddToCartButton } from "@/components/product/add-to-cart-button";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Rating } from "@/components/ui/rating";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductBadge, ProductDetail } from "@/types/domain";

const BADGE_VARIANTS: Record<ProductBadge, "ink" | "gold" | "rose" | "outline"> = {
  جديد: "ink",
  "الأكثر مبيعاً": "gold",
  خصم: "rose",
  حصري: "outline",
};

export function ProductPurchasePanel({ product }: { product: ProductDetail }) {
  const sizes = React.useMemo(
    () => Array.from(new Set(product.variants.map((item) => item.size).filter(Boolean))),
    [product.variants],
  ) as string[];

  const colors = React.useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; hex: string | null }[] = [];

    for (const variant of product.variants) {
      if (!variant.colorName || seen.has(variant.colorName)) {
        continue;
      }

      seen.add(variant.colorName);
      list.push({ name: variant.colorName, hex: variant.colorHex });
    }

    return list;
  }, [product.variants]);

  const [selectedSize, setSelectedSize] = React.useState<string | null>(sizes[0] ?? null);
  const [selectedColor, setSelectedColor] = React.useState<string | null>(colors[0]?.name ?? null);

  const selectedVariant = product.variants.find(
    (variant) =>
      (variant.size ?? null) === (sizes.length > 0 ? selectedSize : null) &&
      (variant.colorName ?? null) === (colors.length > 0 ? selectedColor : null),
  );

  const priceDelta = selectedVariant?.priceDelta ?? 0;
  const price = product.price + priceDelta;
  const compareAtPrice = product.compareAtPrice ? product.compareAtPrice + priceDelta : undefined;
  const discount =
    compareAtPrice && compareAtPrice > price ? Math.round((1 - price / compareAtPrice) * 100) : 0;

  const available =
    product.variants.length > 0
      ? Boolean(selectedVariant && selectedVariant.stockQuantity > 0)
      : product.inStock !== false;

  const variantLabel = selectedVariant
    ? [selectedVariant.size, selectedVariant.colorName].filter(Boolean).join(" · ")
    : undefined;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {product.badge ? (
          <Badge variant={BADGE_VARIANTS[product.badge]}>{product.badge}</Badge>
        ) : null}
        {discount > 0 ? <Badge variant="rose">خصم {discount}%</Badge> : null}
        <span className="text-[10px] tracking-[0.14em] text-gold-700">{product.subtitle}</span>
      </div>

      <h1 className="mt-4 font-display text-3xl leading-tight font-bold text-ink-950 sm:text-4xl">
        {product.name}
      </h1>

      <div className="mt-3">
        <Rating value={product.rating} count={product.reviews} />
      </div>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-2xl font-bold text-ink-950">{formatPrice(price)}</span>
        {compareAtPrice ? (
          <s className="text-sm text-ink-400">{formatPrice(compareAtPrice)}</s>
        ) : null}
      </div>

      <p className="mt-3 text-xs font-semibold">
        {available ? (
          <span className="text-sage-700">متوفر للطلب</span>
        ) : (
          <span className="text-rose-600">غير متوفر حالياً</span>
        )}
      </p>

      {sizes.length > 0 ? (
        <fieldset className="mt-7">
          <legend className="text-[11px] font-semibold text-ink-600">المقاس</legend>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                aria-pressed={selectedSize === size}
                className={cn(
                  "min-w-12 rounded-full border px-4 py-2 text-xs font-medium transition-colors",
                  selectedSize === size
                    ? "border-ink-950 bg-ink-950 text-ivory-50"
                    : "border-ink-900/15 bg-white/70 text-ink-700 hover:border-gold-500 hover:text-gold-800",
                )}
              >
                {size}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {colors.length > 0 ? (
        <fieldset className="mt-6">
          <legend className="text-[11px] font-semibold text-ink-600">
            اللون{selectedColor ? `: ${selectedColor}` : ""}
          </legend>
          <div className="mt-2.5 flex flex-wrap gap-2.5">
            {colors.map((color) => (
              <button
                key={color.name}
                type="button"
                onClick={() => setSelectedColor(color.name)}
                aria-label={color.name}
                aria-pressed={selectedColor === color.name}
                title={color.name}
                className={cn(
                  "grid size-9 place-items-center rounded-full border-2 transition-colors",
                  selectedColor === color.name
                    ? "border-gold-600"
                    : "border-transparent hover:border-ink-900/15",
                )}
              >
                <span
                  className="size-6 rounded-full border border-ink-900/10"
                  style={{ backgroundColor: color.hex ?? "#d8c8b8" }}
                />
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <AddToCartButton
          product={product}
          variant={
            selectedVariant
              ? {
                  id: selectedVariant.id,
                  label: variantLabel ?? product.name,
                  priceDelta: selectedVariant.priceDelta,
                }
              : undefined
          }
          buttonVariant="gold"
          size="lg"
          disabled={!available}
          className="min-w-44 flex-1"
        />
        <WishlistButton
          product={product}
          className="static size-12 shrink-0 border-ink-900/15 bg-white/70"
        />
      </div>

      <ul className="mt-8 grid gap-2.5 border-t border-ink-900/10 pt-6 text-[11px] leading-6 text-ink-500">
        <li className="flex items-center gap-2">
          <Truck className="size-4 text-gold-700" aria-hidden="true" />
          توصيل إلى جميع المحافظات اليمنية — الدفع عند الاستلام أو تحويل بنكي.
        </li>
        <li className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-gold-700" aria-hidden="true" />
          استبدال خلال 3 أيام — الأسعار بالريال اليمني.
        </li>
      </ul>
    </div>
  );
}
