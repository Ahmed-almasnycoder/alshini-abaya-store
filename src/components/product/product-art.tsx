import { cn } from "@/lib/utils";
import type { ProductArtKey, ProductTone } from "@/types/domain";

const TONE_STYLES: Record<
  ProductTone,
  { surface: string; frame: string; glyph: string; glow: string; pattern: string }
> = {
  sand: {
    surface: "bg-gradient-to-br from-sand-100 via-ivory-100 to-sand-200",
    frame: "border-ink-900/15",
    glyph: "text-ink-800",
    glow: "bg-gold-300/45",
    pattern: "pattern-arabesque",
  },
  rose: {
    surface: "bg-gradient-to-br from-rose-100 via-ivory-50 to-rose-200",
    frame: "border-rose-700/15",
    glyph: "text-rose-700",
    glow: "bg-rose-300/55",
    pattern: "pattern-arabesque",
  },
  ink: {
    surface: "bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950",
    frame: "border-gold-300/25",
    glyph: "text-gold-300",
    glow: "bg-gold-500/25",
    pattern: "pattern-arabesque-light",
  },
  sage: {
    surface: "bg-gradient-to-br from-sage-100 via-ivory-50 to-sage-200",
    frame: "border-sage-600/20",
    glyph: "text-sage-600",
    glow: "bg-sage-200/70",
    pattern: "pattern-arabesque",
  },
};

type ProductArtProps = {
  art: ProductArtKey;
  tone: ProductTone;
  className?: string;
};

/** رسم خطي أنيق للمنتج — بديل مؤقت عن صور المنتجات الحقيقية. */
export function ProductArt({ art, tone, className }: ProductArtProps) {
  const styles = TONE_STYLES[tone];

  return (
    <div
      className={cn(
        "relative flex h-full w-full items-center justify-center overflow-hidden",
        styles.surface,
        className,
      )}
      aria-hidden="true"
    >
      <div className={cn("absolute inset-0 opacity-70", styles.pattern)} />
      <div className={cn("absolute -end-16 -top-16 size-56 rounded-full blur-3xl", styles.glow)} />
      <div
        className={cn(
          "absolute inset-x-[16%] top-[12%] bottom-0 rounded-t-full border",
          styles.frame,
        )}
      />
      <div
        className={cn(
          "absolute inset-x-[22%] top-[20%] bottom-0 rounded-t-full border border-dashed opacity-60",
          styles.frame,
        )}
      />
      <ArtGlyph kind={art} className={cn("relative z-10 h-[58%] w-auto", styles.glyph)} />
      <span className="absolute start-1/2 bottom-4 h-px w-10 -translate-x-1/2 bg-current opacity-20" />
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

      {kind === "lipstick" ? (
        <>
          <rect x="44" y="88" width="32" height="52" rx="4" />
          <path d="M44 88h32" />
          <path d="M50 88V60c0-5 4-7 9-9 6-2 9-6 9-11V30" />
          <path d="M50 60h20" />
          <path d="M56 30c2-6 6-9 12-11" />
        </>
      ) : null}

      {kind === "serum" ? (
        <>
          <path d="M42 72h36v54a8 8 0 0 1-8 8H50a8 8 0 0 1-8-8V72Z" />
          <path d="M54 72V56h12v16" />
          <path d="M58 50h4v6h-4z" />
          <path d="M60 24v26" />
          <path d="M46 90h28" />
          <path d="M60 106v14" />
        </>
      ) : null}

      {kind === "perfume" ? (
        <>
          <rect x="38" y="68" width="44" height="64" rx="6" />
          <path d="M48 68V56h24v12" />
          <rect x="52" y="44" width="16" height="12" rx="2" />
          <path d="M60 44V26" />
          <path d="M44 92h32" />
        </>
      ) : null}

      {kind === "foundation" ? (
        <>
          <path d="M46 76h28v52a4 4 0 0 1-4 4H50a4 4 0 0 1-4-4V76Z" />
          <path d="M52 76V60h16v16" />
          <path d="M50 60V46h20v14" />
          <path d="M54 46V36h12v10" />
          <path d="M66 32h18v6" />
          <path d="M46 92h28" />
        </>
      ) : null}

      {kind === "bag" ? (
        <>
          <path d="M28 62h64l-6 76H34l-6-76Z" />
          <path d="M44 62V46c0-9 7-16 16-16s16 7 16 16v16" />
          <path d="M28 62c0 9 12 16 32 16s32-7 32-16" />
          <path d="M44 62c0 8 7 14 16 14s16-6 16-14" />
        </>
      ) : null}

      {kind === "jewelry" ? (
        <>
          <path d="M30 28c0 36 13 60 30 60s30-24 30-60" />
          <path d="M60 88l-9 12 9 18 9-18-9-12Z" />
          <circle cx="60" cy="104" r="3" />
          <path d="M38 30h-8M82 30h8" />
        </>
      ) : null}

      {kind === "scarf" ? (
        <>
          <path d="M36 26c16 10 32 10 48 0l-6 34c-12 8-24 8-36 0l-6-34Z" />
          <path d="M46 60c-6 28-2 58 6 80" />
          <path d="M74 60c6 28 2 58-6 80" />
          <path d="M80 136c4 4 8 5 12 4" />
          <path d="M40 136c-4 4-8 5-12 4" />
        </>
      ) : null}

      {kind === "belt" ? (
        <>
          <rect x="22" y="86" width="76" height="20" rx="4" />
          <rect x="46" y="78" width="28" height="36" rx="6" />
          <path d="M52 96h16" />
          <path d="M60 87v18" />
        </>
      ) : null}
    </svg>
  );
}
