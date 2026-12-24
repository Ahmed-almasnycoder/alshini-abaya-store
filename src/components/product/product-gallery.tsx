"use client";

import * as React from "react";

import Image from "next/image";
import { cn } from "@/lib/utils";
import type { ProductArtKey, ProductGalleryImage, ProductTone } from "@/types/domain";

import { ProductImage } from "./product-image";

type ProductGalleryProps = {
  images: readonly ProductGalleryImage[];
  art: ProductArtKey;
  tone: ProductTone;
  name: string;
};

export function ProductGallery({ images, art, tone, name }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = React.useState(0);
  const active = images[activeIndex];

  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.4rem]">
        <ProductImage
          art={art}
          tone={tone}
          imageUrl={active?.url}
          alt={active?.alt || name}
          sizes="(min-width: 1024px) 48vw, 100vw"
        />
      </div>

      {images.length > 1 ? (
        <div className="mt-3 no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`عرض صورة ${index + 1} من ${name}`}
              aria-pressed={index === activeIndex}
              className={cn(
                "relative size-16 shrink-0 overflow-hidden rounded-xl border transition-colors",
                index === activeIndex
                  ? "border-burgundy-600"
                  : "border-ink-900/10 hover:border-burgundy-400",
              )}
            >
              <Image src={image.url} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
