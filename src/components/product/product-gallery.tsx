"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";
import type { DepartmentSlug, ProductArtKey, ProductGalleryImage, ProductTone } from "@/types/domain";

import { ProductImage } from "./product-image";

type ProductGalleryProps = {
  images: readonly ProductGalleryImage[];
  art: ProductArtKey;
  tone: ProductTone;
  name: string;
  department?: DepartmentSlug;
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
};

export function ProductGallery({
  images,
  art,
  tone,
  name,
  department = "abayas",
  activeIndex: controlledIndex,
  onActiveIndexChange,
}: ProductGalleryProps) {
  const [uncontrolledIndex, setUncontrolledIndex] = React.useState(0);
  const total = images.length;
  const rawIndex = controlledIndex !== undefined ? controlledIndex : uncontrolledIndex;
  const activeIndex = total > 0 ? Math.min(Math.max(0, rawIndex), total - 1) : 0;
  const active = images[activeIndex];
  const isDaraa = department === "daraa";

  function setIndex(nextIndex: number) {
    if (onActiveIndexChange) {
      onActiveIndexChange(nextIndex);
    } else {
      setUncontrolledIndex(nextIndex);
    }
  }

  function goPrev() {
    if (total <= 1) return;
    setIndex((activeIndex - 1 + total) % total);
  }

  function goNext() {
    if (total <= 1) return;
    setIndex((activeIndex + 1) % total);
  }

  return (
    <div>
      <div
        className={cn(
          "group relative overflow-hidden rounded-2xl border shadow-sm",
          isDaraa
            ? "aspect-[3/4] border-daraa-gold/35 bg-sand-100"
            : "aspect-[4/5] border-ink-100 bg-media",
        )}
      >
        <ProductImage
          art={art}
          tone={tone}
          imageUrl={active?.url}
          alt={active?.alt || name}
          fit={isDaraa ? "cover" : "contain"}
          sizes="(min-width: 1024px) 48vw, 100vw"
        />

        {active?.colorName ? (
          <span
            className={cn(
              "absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold shadow-sm backdrop-blur-sm",
              isDaraa
                ? "border-daraa-gold/40 bg-daraa-night/85 text-daraa-gold-light"
                : "border-ink-100 bg-white/90 text-ink-900",
            )}
          >
            <span
              aria-hidden="true"
              className="size-2.5 rounded-full border border-white/30"
              style={{ backgroundColor: active.colorHex ?? "#d8c8b8" }}
            />
            {active.colorName}
          </span>
        ) : null}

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
              key={`${image.url}-${index}`}
              type="button"
              onClick={() => setIndex(index)}
              aria-label={`عرض صورة ${index + 1}${image.colorName ? ` — ${image.colorName}` : ""} من ${name}`}
              aria-pressed={index === activeIndex}
              className={cn(
                "relative size-18 shrink-0 overflow-hidden rounded-xl border-2 bg-media transition-all",
                index === activeIndex
                  ? isDaraa
                    ? "border-daraa-gold shadow-sm"
                    : "border-ink-950 shadow-sm"
                  : "border-ink-100 opacity-75 hover:border-ink-400 hover:opacity-100",
              )}
            >
              <Image src={image.url} alt="" fill sizes="72px" className="object-cover" />
              {image.colorName ? (
                <span
                  aria-hidden="true"
                  title={image.colorName}
                  className="absolute end-1 bottom-1 size-3 rounded-full border border-white shadow-xs"
                  style={{ backgroundColor: image.colorHex ?? "#d8c8b8" }}
                />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
