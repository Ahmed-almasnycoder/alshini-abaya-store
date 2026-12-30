import { cn } from "@/lib/utils";
import type { ProductArtKey, ProductTone } from "@/types/domain";

const TONE_GLYPH: Record<ProductTone, string> = {
  sand: "text-ink-800/85",
  rose: "text-rose-800/75",
  ink: "text-ink-900/90",
  sage: "text-sage-600/85",
};

type ProductArtProps = {
  art: ProductArtKey;
  tone: ProductTone;
  className?: string;
};

/** رسم خطي أنيق للعباية على خلفية محايدة — بديل مؤقت عن صور المنتجات الحقيقية. */
export function ProductArt({ art, tone, className }: ProductArtProps) {
  return (
    <div
      className={cn(
        "relative flex media-frame h-full w-full items-center justify-center overflow-hidden",
        className,
      )}
      aria-hidden="true"
    >
      <div className="absolute inset-x-[17%] top-[11%] bottom-0 rounded-t-full border border-ink-900/8" />
      <div className="absolute inset-x-[24%] top-[20%] bottom-0 rounded-t-full border border-dashed border-ink-900/6" />
      <ArtGlyph kind={art} className={cn("relative z-10 h-[58%] w-auto", TONE_GLYPH[tone])} />
      <span className="absolute start-1/2 bottom-5 h-px w-10 -translate-x-1/2 bg-ink-900/12" />
    </div>
  );
}

type ArtGlyphProps = {
  kind: ProductArtKey;
  className?: string;
};

export function ArtGlyph({ kind, className }: ArtGlyphProps) {
  return (
    <svg
      viewBox="0 0 120 160"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role="presentation"
    >
      {kind === "abaya" ? (
        <>
          <path d="M60 16c-3 0-5 1-6 4l-15 8c-3 2-5 5-4 9l8 33 6-2-5 72c7 3 25 3 32 0l-5-72 6 2 8-33c1-4-1-7-4-9l-15-8c-1-3-3-4-6-4Z" />
          <path d="M53 21c2 4 5 5 7 5s5-1 7-5" />
          <path d="M60 32v26" />
          <path d="M49 63c7 3 15 3 22 0" />
          <path d="M54 98c2 2 10 2 12 0" />
        </>
      ) : null}

      {kind === "dress" ? (
        <>
          <path d="M48 18l12 8 12-8 9 26-7 4 16 88c-13 4-47 4-60 0l16-88-7-4 9-26Z" />
          <path d="M48 18c3 6 8 9 12 9s9-3 12-9" />
          <path d="M60 30v34" />
          <path d="M45 106c10 4 20 4 30 0" />
        </>
      ) : null}

      {kind === "daraa" ? (
        <>
          <path d="M44 20c4 4 10 6 16 6s12-2 16-6l14 14-8 24-8-4 18 82c-16 6-48 6-64 0l18-82-8 4-8-24 14-14Z" />
          <path d="M48 25c3 9 7 15 12 15s9-6 12-15" />
          <path d="M60 40v30" />
          <path d="M52 46l8 8 8-8" />
          <path d="M36 120c15 5 33 5 48 0" />
          <path d="M33 129c17 5 37 5 54 0" />
        </>
      ) : null}
    </svg>
  );
}
