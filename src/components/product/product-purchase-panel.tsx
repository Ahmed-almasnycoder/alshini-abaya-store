"use client";

import * as React from "react";
import { MessageCircle, Minus, Plus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { AddToCartButton } from "@/components/product/add-to-cart-button";
import { SizeGuideDialog } from "@/components/product/size-guide-dialog";
import { WishlistButton } from "@/components/product/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { openWhatsAppOrder } from "@/lib/cart/whatsapp";
import { STORE } from "@/lib/constants";
import { cn, formatNumber, formatPrice } from "@/lib/utils";
import type { ProductBadge, ProductDetail } from "@/types/domain";

const BADGE_VARIANTS: Record<Exclude<ProductBadge, "الأكثر مبيعاً">, "burgundy" | "ink" | "outline"> = {
  جديد: "burgundy",
  خصم: "ink",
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
  const [quantity, setQuantity] = React.useState(1);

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

  const stockCount =
    product.variants.length > 0
      ? (selectedVariant?.stockQuantity ?? 0)
      : product.stockQuantity;
  const maxQuantity = Math.max(1, Math.min(99, stockCount));
  const safeQuantity = Math.min(quantity, maxQuantity);

  const available =
    product.variants.length > 0
      ? Boolean(selectedVariant && selectedVariant.stockQuantity > 0)
      : product.inStock === true && product.stockQuantity > 0;

  const variantLabel = selectedVariant
    ? [selectedVariant.size, selectedVariant.colorName].filter(Boolean).join(" · ")
    : undefined;
  const badge =
    product.badge && product.badge !== "الأكثر مبيعاً" ? product.badge : null;
  const specRows = [
    { label: "رقم الموديل", value: product.specs.modelNumber },
    { label: "القماش", value: product.specs.fabric },
    { label: "القصّة", value: product.specs.cut },
    { label: "الكم", value: product.specs.sleeve },
    { label: "الطرحة", value: product.specs.tarha },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value));

  function handleDirectWhatsApp() {
    if (!available) {
      return;
    }

    const result = openWhatsAppOrder(
      [
        {
          product,
          ...(selectedVariant
            ? {
                variant: {
                  id: selectedVariant.id,
                  label: variantLabel ?? product.name,
                  priceDelta: selectedVariant.priceDelta,
                },
              }
            : {}),
          quantity: safeQuantity,
          lineTotal: price * safeQuantity,
          maxQuantity,
          available: true,
          stockAdjusted: false,
        },
      ],
      {
        whatsappUrl: STORE.whatsappUrl,
        openUrl: (url) => {
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          anchor.style.display = "none";
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
        },
      },
    );

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.info("راجعي رسالة الطلب وأرسليها بنفسك عبر واتساب", {
      description: "فتح واتساب لا يُرسل الطلب ولا يؤكده. أرسلي الرسالة واتفقي على الدفع والتوصيل.",
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        {badge ? <Badge variant={BADGE_VARIANTS[badge]}>{badge}</Badge> : null}
        {discount > 0 ? <Badge variant="ink">خصم {discount}%</Badge> : null}
        <span className="text-[10px] tracking-[0.14em] text-burgundy-600">{product.subtitle}</span>
      </div>

      <h1 className="mt-4 font-display text-3xl leading-tight font-bold text-ink-950 sm:text-4xl">
        {product.name}
      </h1>

      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-display text-2xl font-bold text-ink-950">{formatPrice(price)}</span>
        {compareAtPrice ? (
          <s className="text-sm text-ink-400">{formatPrice(compareAtPrice)}</s>
        ) : null}
      </div>

      <p className="mt-3 text-xs font-semibold">
        {available ? (
          <span className="text-sage-600">متوفر للطلب</span>
        ) : (
          <span className="text-burgundy-700">غير متوفر حالياً</span>
        )}
      </p>

      {product.description || specRows.length > 0 ? (
        <div className="mt-5 space-y-3.5 border-y border-ink-100 py-4">
          {product.description ? (
            <div>
              <h2 className="font-display text-xs font-bold text-ink-950">الوصف</h2>
              <p className="mt-1.5 text-sm leading-7 whitespace-pre-line text-ink-600">
                {product.description}
              </p>
            </div>
          ) : null}

          {specRows.length > 0 ? (
            <div className="rounded-xl border border-ink-100 bg-ink-50/70 px-4 py-3">
              <h2 className="font-display text-xs font-bold text-ink-950">مواصفات القطعة</h2>
              <dl className="mt-2 divide-y divide-ink-100 text-xs">
                {specRows.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-4 py-2">
                    <dt className="text-ink-500">{row.label}</dt>
                    <dd className="font-semibold text-ink-950">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
        </div>
      ) : null}

      {sizes.length > 0 ? (
        <fieldset className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <legend className="text-[11px] font-semibold text-ink-700">المقاس</legend>
            <SizeGuideDialog />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                aria-pressed={selectedSize === size}
                className={cn(
                  "min-w-12 rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200",
                  selectedSize === size
                    ? "border-ink-950 bg-ink-950 text-ivory-50 shadow-sm"
                    : "border-ink-200 bg-white text-ink-700 hover:border-ink-950 hover:text-ink-950",
                )}
              >
                {size}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <div className="mt-6">
          <SizeGuideDialog />
        </div>
      )}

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
                    ? "border-burgundy-600"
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

      <div className="mt-7 space-y-3">
        {available ? (
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-ink-600">الكمية</span>
            <div className="flex items-center gap-1 rounded-full border border-ink-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                disabled={safeQuantity <= 1}
                className="grid size-8 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-40"
                aria-label="تقليل الكمية"
              >
                <Minus className="size-3.5" aria-hidden="true" />
              </button>
              <span className="w-7 text-center text-sm font-semibold text-ink-950 tabular-nums">
                {formatNumber(safeQuantity)}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((prev) => Math.min(maxQuantity, prev + 1))}
                disabled={safeQuantity >= maxQuantity}
                className="grid size-8 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-100 disabled:opacity-40"
                aria-label="زيادة الكمية"
              >
                <Plus className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <AddToCartButton
            product={product}
            quantity={safeQuantity}
            variant={
              selectedVariant
                ? {
                    id: selectedVariant.id,
                    label: variantLabel ?? product.name,
                    priceDelta: selectedVariant.priceDelta,
                  }
                : undefined
            }
            buttonVariant="primary"
            size="lg"
            disabled={!available}
            className="min-w-44 flex-1 rounded-full bg-ink-950 text-ivory-50 hover:bg-ink-800"
          />
          <WishlistButton
            product={product}
            className="static size-12 shrink-0 rounded-full border-ink-200 bg-white"
          />
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          disabled={!available}
          onClick={handleDirectWhatsApp}
          className="w-full gap-2 rounded-full bg-[#25D366] text-white shadow-sm hover:bg-[#1fb85a]"
        >
          <MessageCircle className="size-4" aria-hidden="true" />
          اطلبي الآن عبر واتساب
        </Button>

        <p className="text-center text-xs leading-6 text-ink-600">
          يمكنكِ طلب صور أو فيديو للقطعة على الطبيعة عبر واتساب قبل التأكيد.
        </p>
      </div>

      <ul className="mt-8 grid gap-2.5 border-t border-ink-900/10 pt-6 text-[11px] leading-6 text-ink-500">
        <li className="flex items-center gap-2">
          <MessageCircle className="size-4 text-burgundy-600" aria-hidden="true" />
          أكّدي الطلب عبر واتساب للاتفاق على الدفع والتوصيل.
        </li>
        <li className="flex items-center gap-2">
          <ShieldCheck className="size-4 text-burgundy-600" aria-hidden="true" />
          الأسعار بالريال اليمني.
        </li>
      </ul>
    </div>
  );
}
