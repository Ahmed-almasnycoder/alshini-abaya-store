"use client";

import * as React from "react";
import Image from "next/image";
import { Check, MessageCircle, Minus, Palette, Plus, Share2, ShieldCheck } from "lucide-react";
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

type ColorOption = {
  readonly name: string;
  readonly hex: string | null;
  readonly imageUrl: string | null;
  readonly isOrderableVariant: boolean;
};

type ProductPurchasePanelProps = {
  product: ProductDetail;
  selectedColor?: string | null;
  onSelectColor?: (colorName: string) => void;
};

export function ProductPurchasePanel({
  product,
  selectedColor: controlledColor,
  onSelectColor,
}: ProductPurchasePanelProps) {
  const sizes = React.useMemo(
    () => Array.from(new Set(product.variants.map((item) => item.size).filter(Boolean))),
    [product.variants],
  ) as string[];

  const variantColorNames = React.useMemo(
    () => new Set(product.variants.map((v) => v.colorName).filter(Boolean) as string[]),
    [product.variants],
  );

  const colorOptions = React.useMemo<ColorOption[]>(() => {
    const map = new Map<string, ColorOption>();

    for (const variant of product.variants) {
      if (!variant.colorName) continue;
      if (!map.has(variant.colorName)) {
        const matchedImg = product.images.find((img) => img.colorName === variant.colorName);
        map.set(variant.colorName, {
          name: variant.colorName,
          hex: variant.colorHex ?? matchedImg?.colorHex ?? null,
          imageUrl: matchedImg?.url ?? null,
          isOrderableVariant: true,
        });
      }
    }

    for (const img of product.images) {
      if (!img.colorName) continue;
      const existing = map.get(img.colorName);
      if (!existing) {
        map.set(img.colorName, {
          name: img.colorName,
          hex: img.colorHex ?? null,
          imageUrl: img.url,
          isOrderableVariant: false,
        });
      } else if (!existing.imageUrl) {
        map.set(img.colorName, {
          ...existing,
          imageUrl: img.url,
          hex: existing.hex ?? img.colorHex ?? null,
        });
      }
    }

    return Array.from(map.values());
  }, [product.variants, product.images]);

  const firstOrderableColor =
    colorOptions.find((item) => item.isOrderableVariant)?.name ?? colorOptions[0]?.name ?? null;

  const [selectedSize, setSelectedSize] = React.useState<string | null>(sizes[0] ?? null);
  const [uncontrolledColor, setUncontrolledColor] = React.useState<string | null>(
    firstOrderableColor,
  );
  const [quantity, setQuantity] = React.useState(1);

  const selectedColor =
    controlledColor !== undefined ? controlledColor : uncontrolledColor;

  function selectColor(colorName: string) {
    if (onSelectColor) {
      onSelectColor(colorName);
    } else {
      setUncontrolledColor(colorName);
    }
  }

  const effectiveVariantColor =
    selectedColor && variantColorNames.has(selectedColor)
      ? selectedColor
      : (colorOptions.find((c) => c.isOrderableVariant)?.name ?? null);

  const selectedVariant = product.variants.find(
    (variant) =>
      (variant.size ?? null) === (sizes.length > 0 ? selectedSize : null) &&
      (variant.colorName ?? null) === (variantColorNames.size > 0 ? effectiveVariantColor : null),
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
    ? [selectedVariant.size, selectedColor ?? selectedVariant.colorName].filter(Boolean).join(" · ")
    : undefined;
  const badge =
    product.badge && product.badge !== "الأكثر مبيعاً" ? product.badge : null;
  const isDaraa = product.category === "daraa";

  const specRows = [
    { label: "رقم الموديل", value: product.specs.modelNumber },
    { label: "القماش", value: product.specs.fabric },
    { label: isDaraa ? "الطراز / التفصيل" : "القصّة", value: product.specs.cut },
    { label: isDaraa ? "الكم / التطريز" : "الكم", value: product.specs.sleeve },
    { label: isDaraa ? "الشال / المرفقات" : "الطرحة", value: product.specs.tarha },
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

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    if (!url) return;

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: product.name, text: product.name, url });
        return;
      } catch {
        // أُلغيت المشاركة أو غير مدعومة — ننتقل لنسخ الرابط.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast.success("تم نسخ رابط الموديل بنجاح.");
    } catch {
      toast.error("تعذّر نسخ الرابط.");
    }
  }

  return (
    <div className="space-y-5">
      {/* رأس المنتج: التصنيف + الاسم + السعر وحالة التوفر */}
      <header
        className={cn(
          "border-b pb-5",
          isDaraa ? "border-daraa-gold/25" : "border-ink-100",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          {product.subtitle ? (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold",
                isDaraa
                  ? "border border-daraa-gold/40 bg-champagne-light/80 text-champagne-dark"
                  : "bg-burgundy-50 text-burgundy-700",
              )}
            >
              {isDaraa ? <span aria-hidden="true" className="size-1.5 rotate-45 bg-daraa-gold" /> : null}
              {product.subtitle}
            </span>
          ) : null}
          {badge ? <Badge variant={BADGE_VARIANTS[badge]}>{badge}</Badge> : null}
          {discount > 0 ? <Badge variant="ink">خصم {discount}%</Badge> : null}
        </div>

        <h1 className="mt-3.5 font-display text-2xl leading-snug font-extrabold text-ink-950 sm:text-3xl lg:text-[2.05rem]">
          {product.name}
        </h1>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <span
              className={cn(
                "font-display text-2xl font-extrabold tabular-nums sm:text-[1.75rem]",
                compareAtPrice
                  ? "text-daraa-garnet dark:text-rose-400"
                  : isDaraa
                    ? "text-daraa-emerald dark:text-daraa-gold-light"
                    : "text-ink-950",
              )}
            >
              {formatPrice(price)}
            </span>
            {compareAtPrice ? (
              <s className="text-sm text-ink-400 tabular-nums">{formatPrice(compareAtPrice)}</s>
            ) : null}
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
              available
                ? "border border-sage-200 bg-sage-100/80 text-sage-600"
                : "border border-rose-200 bg-rose-50 text-rose-700",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-1.5 rounded-full",
                available ? "bg-sage-600" : "bg-rose-600",
              )}
            />
            {available ? "متوفر للطلب" : "غير متوفر حالياً"}
          </span>
        </div>
      </header>

      {/* الوصف */}
      {product.description ? (
        <section
          aria-labelledby="product-desc-heading"
          className={cn(
            "rounded-2xl border p-4 sm:p-5",
            isDaraa
              ? "border-daraa-gold/25 bg-white"
              : "border-ink-100 bg-ivory-50/70",
          )}
        >
          <h2
            id="product-desc-heading"
            className={cn(
              "font-display text-xs font-bold text-ink-950",
              isDaraa && "border-s-2 border-daraa-gold ps-2.5",
            )}
          >
            الوصف
          </h2>
          <p className="mt-2 text-sm leading-7 whitespace-pre-line text-ink-600">
            {product.description}
          </p>
        </section>
      ) : null}

      {/* مواصفات الدرع / القطعة + صور الألوان */}
      {specRows.length > 0 || colorOptions.length > 0 ? (
        <section
          aria-labelledby="product-specs-heading"
          className={cn(
            "space-y-4 rounded-2xl border p-4 sm:p-5",
            isDaraa
              ? "border-daraa-gold/30 bg-champagne-light/35"
              : "border-ink-100 bg-ink-50/70",
          )}
        >
          {specRows.length > 0 ? (
            <div>
              <h2
                id="product-specs-heading"
                className={cn(
                  "flex items-center gap-2 font-display text-xs font-bold text-ink-950",
                )}
              >
                {isDaraa ? <span aria-hidden="true" className="size-1.5 rotate-45 bg-daraa-gold" /> : null}
                {isDaraa ? "مواصفات الدرع" : "مواصفات القطعة"}
              </h2>

              <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className={cn(
                      "rounded-xl border bg-white/85 px-3.5 py-2.5",
                      isDaraa ? "border-daraa-gold/20" : "border-ink-100",
                    )}
                  >
                    <dt className="text-[11px] font-medium text-ink-500">{row.label}</dt>
                    <dd className="mt-0.5 text-xs font-bold text-ink-950">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}

          {colorOptions.length > 0 ? (
            <div className={cn(specRows.length > 0 && "border-t border-daraa-gold/20 pt-4")}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 font-display text-xs font-bold text-ink-950">
                  <Palette
                    className={cn("size-3.5", isDaraa ? "text-champagne-dark" : "text-ink-600")}
                    aria-hidden="true"
                  />
                  {isDaraa ? "ألوان الدرع وصوره" : "الألوان المتوفرة"}
                </h3>
                {selectedColor ? (
                  <span className="text-[11px] font-semibold text-ink-700">
                    المحدد: {selectedColor}
                  </span>
                ) : null}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {colorOptions.map((color) => {
                  const active = selectedColor === color.name;

                  return (
                    <button
                      key={color.name}
                      type="button"
                      onClick={() => selectColor(color.name)}
                      aria-pressed={active}
                      className={cn(
                        "group flex items-center gap-2.5 rounded-xl border bg-white p-2 text-start transition-all duration-200",
                        active
                          ? isDaraa
                            ? "border-daraa-night ring-1 ring-daraa-gold shadow-sm"
                            : "border-ink-950 ring-1 ring-ink-950 shadow-sm"
                          : isDaraa
                            ? "border-daraa-gold/25 hover:border-daraa-gold"
                            : "border-ink-200 hover:border-ink-400",
                      )}
                    >
                      <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-ink-900/10 bg-sand-100">
                        {color.imageUrl ? (
                          <Image
                            src={color.imageUrl}
                            alt={color.name}
                            fill
                            sizes="44px"
                            className="object-cover object-top"
                          />
                        ) : (
                          <span
                            className="block h-full w-full"
                            style={{ backgroundColor: color.hex ?? "#d8c8b8" }}
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 truncate text-xs font-bold text-ink-950">
                          <span
                            aria-hidden="true"
                            className="size-2.5 shrink-0 rounded-full border border-black/15"
                            style={{ backgroundColor: color.hex ?? "#d8c8b8" }}
                          />
                          <span className="truncate">{color.name}</span>
                        </p>
                        <p className="mt-0.5 text-[10px] text-ink-500">
                          {color.imageUrl ? "عرض الصورة" : "اختيار اللون"}
                        </p>
                      </div>
                      {active ? (
                        <Check
                          className={cn(
                            "size-3.5 shrink-0",
                            isDaraa ? "text-daraa-emerald" : "text-ink-950",
                          )}
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* المقاس */}
      {sizes.length > 0 ? (
        <fieldset className="rounded-2xl border border-ink-100 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <legend className="font-display text-xs font-bold text-ink-950">المقاس</legend>
            <SizeGuideDialog department={product.category} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setSelectedSize(size)}
                aria-pressed={selectedSize === size}
                className={cn(
                  "min-w-12 rounded-full border px-4 py-2 text-xs font-bold transition-all duration-200",
                  selectedSize === size
                    ? isDaraa
                      ? "border-daraa-night bg-daraa-night text-daraa-gold-light shadow-sm"
                      : "border-ink-950 bg-ink-950 text-ivory-50 shadow-sm"
                    : "border-ink-200 bg-white text-ink-700 hover:border-ink-950 hover:text-ink-950",
                )}
              >
                {size}
              </button>
            ))}
          </div>
        </fieldset>
      ) : (
        <div>
          <SizeGuideDialog department={product.category} />
        </div>
      )}

      {/* الكمية وأزرار الشراء */}
      <div className="space-y-3 pt-1">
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
            className={cn(
              "min-w-44 flex-1 rounded-full",
              isDaraa
                ? "border border-daraa-gold/35 bg-daraa-night text-daraa-gold-light hover:bg-daraa-emerald"
                : "bg-ink-950 text-ivory-50 hover:bg-ink-800",
            )}
          />
          <WishlistButton
            product={product}
            className="static size-12 shrink-0 rounded-full border-ink-200 bg-white"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => void handleShare()}
            aria-label="مشاركة رابط الموديل"
            title="مشاركة الموديل"
            className="size-12 shrink-0 rounded-full border-ink-200 bg-white text-ink-700 hover:border-ink-900 hover:text-ink-950"
          >
            <Share2 className="size-4" aria-hidden="true" />
          </Button>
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

      <ul className="grid gap-2.5 border-t border-ink-900/10 pt-5 text-[11px] leading-6 text-ink-500">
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
