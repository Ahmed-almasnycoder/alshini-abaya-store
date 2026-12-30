"use client";

import * as React from "react";

import { ProductGallery } from "@/components/product/product-gallery";
import { ProductPurchasePanel } from "@/components/product/product-purchase-panel";
import type { ProductDetail } from "@/types/domain";

/**
 * تنسيق مترابط بين المعرض ولوحة الشراء:
 * اختيار لون من مواصفات الدرع يبدّل الصورة الرئيسية فوراً،
 * وتصفح صورة مرتبطة بلون يحدّد ذلك اللون تلقائياً.
 */
export function ProductDetailShowcase({ product }: { product: ProductDetail }) {
  const initialColor =
    product.variants.find((variant) => variant.colorName)?.colorName ??
    product.images.find((image) => image.colorName)?.colorName ??
    null;

  const [selectedColor, setSelectedColor] = React.useState<string | null>(initialColor);
  const [activeImageIndex, setActiveImageIndex] = React.useState(0);

  function handleSelectColor(colorName: string) {
    setSelectedColor(colorName);
    const matchingIndex = product.images.findIndex((image) => image.colorName === colorName);
    if (matchingIndex >= 0) {
      setActiveImageIndex(matchingIndex);
    }
  }

  function handleActiveImageChange(index: number) {
    setActiveImageIndex(index);
    const imageColor = product.images[index]?.colorName;
    if (imageColor) {
      setSelectedColor(imageColor);
    }
  }

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[0.98fr_1.02fr] lg:gap-12">
      <ProductGallery
        images={product.images}
        art={product.art}
        tone={product.tone}
        name={product.name}
        department={product.category}
        activeIndex={activeImageIndex}
        onActiveIndexChange={handleActiveImageChange}
      />

      <ProductPurchasePanel
        product={product}
        selectedColor={selectedColor}
        onSelectColor={handleSelectColor}
      />
    </div>
  );
}
