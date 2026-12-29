"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
  const total = images.length;
  const active = images[activeIndex];

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % total);
  }

  return (
    <div>
      <div className="group relative aspect-[4/5] overflow-hidden rounded-2xl border border-ink-100 bg-media shadow-sm">
        <ProductImage
          art={art}
          tone={tone}
          imageUrl={active?.url}
          alt={active?.alt || name}
          sizes="(min-width: 1024px) 48vw, 100vw"
        />

        {total > 1 ? (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="الصورة السابقة"
              className="absolute start-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-ink-100 bg-white/90 text-ink-900 shadow-soft backdrop-blur-sm transition-all hover:scale-105 hover:bg-white"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="الصورة التالية"
              className="absolute end-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-ink-100 bg-white/90 text-ink-900 shadow-soft backdrop-blur-sm transition-all hover:scale-105 hover:bg-white"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </button>
            <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-ink-100 bg-white/90 px-3 py-1 text-[11px] font-semibold text-ink-900 tabular-nums shadow-sm backdrop-blur-sm">
              {activeIndex + 1} / {total}
            </span>
          </>
        ) : null}
      </div>

      {total > 1 ? (
        <div className="no-scrollbar mt-3 flex gap-2.5 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={image.url}
              type="button"
              onClick={() => setActiveIndex(index)}
              aria-label={`عرض صورة ${index + 1} من ${name}`}
              aria-pressed={index === activeIndex}
              className={cn(
                "relative size-18 shrink-0 overflow-hidden rounded-xl border-2 bg-media transition-all",
                index === activeIndex
                  ? "border-ink-950 shadow-sm"
                  : "border-ink-100 opacity-75 hover:border-ink-400 hover:opacity-100",
              )}
            >
              <Image src={image.url} alt="" fill sizes="72px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
