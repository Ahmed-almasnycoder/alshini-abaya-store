import { ArtGlyph, ProductArt } from "@/components/product/product-art";

export function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[32rem] lg:max-w-none">
      <div
        className="absolute inset-10 rounded-t-full bg-gold-200/60 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-t-[13rem] rounded-b-[2.5rem] border border-gold-500/25 bg-gradient-to-b from-sand-100 via-ivory-100 to-sand-200 shadow-lift">
        <div className="absolute inset-0 pattern-arabesque opacity-70" aria-hidden="true" />
        <div
          className="absolute inset-x-10 top-10 bottom-0 rounded-t-full border border-ink-900/15"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-16 top-16 bottom-0 rounded-t-full border border-dashed border-ink-900/10"
          aria-hidden="true"
        />

        <div className="relative flex aspect-[4/5] flex-col items-center justify-end px-10 pb-10">
          <p className="absolute top-14 text-[10px] font-semibold tracking-[0.45em] text-gold-700">
            الأوائل
          </p>
          <ArtGlyph kind="abaya" className="relative z-10 h-[64%] w-auto text-ink-800/90" />
          <div className="relative z-10 mt-6 flex items-center gap-2 rounded-full border border-gold-500/30 bg-ivory-50/80 px-4 py-1.5 text-[10px] text-ink-600 backdrop-blur">
            <span className="size-1.5 rounded-full bg-gold-500" aria-hidden="true" />
            تشكيلة العبايات 2026
          </div>
        </div>
      </div>

      <div className="absolute -start-3 bottom-14 w-36 animate-float-slow overflow-hidden rounded-3xl border border-white/70 bg-rose-50 p-2.5 shadow-lift sm:-start-8 sm:w-44">
        <div className="aspect-[4/5] overflow-hidden rounded-2xl">
          <ProductArt art="lipstick" tone="rose" />
        </div>
        <div className="px-1 pt-2.5 pb-1">
          <p className="text-[10px] font-medium text-rose-600">جديد التجميل</p>
          <p className="mt-0.5 font-display text-xs font-bold text-ink-950">لمسة وردية</p>
        </div>
      </div>

      <div className="absolute -end-2 top-10 rounded-2xl border border-gold-500/30 bg-ivory-50/90 px-4 py-3 text-center shadow-soft backdrop-blur sm:-end-6">
        <p className="font-display text-xl font-extrabold text-gold-700">100%</p>
        <p className="mt-0.5 text-[10px] text-ink-500">منتجات أصلية</p>
      </div>
    </div>
  );
}
