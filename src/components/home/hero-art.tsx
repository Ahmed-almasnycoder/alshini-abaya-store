import { ArtGlyph, ProductArt } from "@/components/product/product-art";

export function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[30rem] lg:max-w-none">
      <div className="relative aspect-[4/5] media-frame overflow-hidden rounded-[1.5rem] border border-ink-900/8 sm:aspect-[5/6]">
        <div
          className="absolute inset-x-[14%] top-[9%] bottom-0 rounded-t-full border border-ink-900/8"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-[22%] top-[18%] bottom-0 rounded-t-full border border-dashed border-ink-900/6"
          aria-hidden="true"
        />

        <div className="relative flex h-full flex-col items-center justify-end px-8 pb-9">
          <p className="absolute top-8 text-[10px] font-semibold tracking-[0.35em] text-gold-700">
            الصيني للعبايات
          </p>
          <ArtGlyph kind="abaya" className="relative z-10 h-[66%] w-auto text-ink-800/85" />
          <p className="relative z-10 mt-6 text-[10px] tracking-[0.2em] text-ink-500">
            تشكيلة العبايات 2026
          </p>
        </div>
      </div>

      <div className="absolute -start-3 bottom-10 w-32 overflow-hidden rounded-xl border border-ink-900/8 bg-card p-2 sm:-start-6 sm:w-40">
        <div className="aspect-[4/5] overflow-hidden rounded-lg">
          <ProductArt art="abaya" tone="sand" />
        </div>
        <div className="px-1 pt-2 pb-0.5">
          <p className="text-[9px] tracking-wide text-gold-700">جديد الموسم</p>
          <p className="mt-0.5 font-display text-[11px] font-bold text-ink-950">عباية مناسبات</p>
        </div>
      </div>
    </div>
  );
}
