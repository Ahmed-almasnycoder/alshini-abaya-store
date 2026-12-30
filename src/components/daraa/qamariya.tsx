import { cn } from "@/lib/utils";

/**
 * «القمرية» — النافذة المقوّسة ذات الزجاج الملوّن في عمارة صنعاء القديمة.
 * تُرسم هندسياً (بلا صور) وتُستخدم زخرفةً مميِّزة لهوية فرع الدروع.
 * الخطوط تتبع `currentColor`، والزجاج الملوّن اختياري عبر `glass`.
 */

const CX = 100;
const CY = 100;
const R_OUTER = 90;
const R_INNER = 34;
const SEGMENTS = 8;

/** ألوان زجاج القمريات التقليدية: زمردي، كهرماني، عقيقي، ذهبي. */
const GLASS_COLORS = ["#1d4a3e", "#b08442", "#7a2e3a", "#c9a96e"] as const;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function polar(radius: number, degrees: number): readonly [number, number] {
  const radians = (degrees * Math.PI) / 180;
  return [round(CX + radius * Math.cos(radians)), round(CY + radius * Math.sin(radians))];
}

/** قطاعات المروحة العلوية — تُحسب مرة واحدة على مستوى الوحدة لثبات المخرجات. */
const WEDGES: readonly string[] = Array.from({ length: SEGMENTS }, (_, index) => {
  const step = 180 / SEGMENTS;
  const start = 180 + index * step;
  const end = start + step;
  const [ox0, oy0] = polar(R_OUTER, start);
  const [ox1, oy1] = polar(R_OUTER, end);
  const [ix0, iy0] = polar(R_INNER, start);
  const [ix1, iy1] = polar(R_INNER, end);

  return `M${ox0} ${oy0} A${R_OUTER} ${R_OUTER} 0 0 1 ${ox1} ${oy1} L${ix1} ${iy1} A${R_INNER} ${R_INNER} 0 0 0 ${ix0} ${iy0} Z`;
});

type QamariyaProps = {
  readonly className?: string;
  readonly glass?: boolean;
};

export function Qamariya({ className, glass = false }: QamariyaProps) {
  return (
    <svg
      viewBox="0 0 200 290"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn("pointer-events-none select-none", className)}
    >
      {WEDGES.map((d, index) => (
        <path
          key={d}
          d={d}
          fill={glass ? GLASS_COLORS[index % GLASS_COLORS.length] : "none"}
          fillOpacity={glass ? 0.42 : undefined}
          stroke="currentColor"
          strokeWidth={1}
        />
      ))}

      <g stroke="currentColor" strokeLinecap="round">
        {/* الإطار المقوّس المزدوج */}
        <path d="M10 290V100A90 90 0 0 1 190 100V290" strokeWidth={1.4} />
        <path d="M20 290V100A80 80 0 0 1 180 100V290" strokeWidth={0.8} strokeOpacity={0.55} />

        {/* قلب القمرية */}
        <path
          d="M66 100A34 34 0 0 1 134 100Z"
          strokeWidth={1}
          fill={glass ? "#c9a96e" : "none"}
          fillOpacity={glass ? 0.22 : undefined}
        />
        <path d="M84 100A16 16 0 0 1 116 100" strokeWidth={0.9} strokeOpacity={0.8} />
        <path d="M10 100H190" strokeWidth={1.1} />

        {/* الشبكة السفلية للنافذة */}
        <path
          d="M55 100V290M100 100V290M145 100V290M10 165H190M10 230H190"
          strokeWidth={0.7}
          strokeOpacity={0.6}
        />
        <path
          d="M100 151L114 165L100 179L86 165ZM100 216L114 230L100 244L86 230Z"
          strokeWidth={0.9}
          fill={glass ? "#c9a96e" : "none"}
          fillOpacity={glass ? 0.3 : undefined}
        />
      </g>

      <circle cx={CX} cy={CY} r={4} fill="currentColor" />
    </svg>
  );
}

/** معيّن ذهبي صغير للفواصل والعناوين. */
export function DaraaDiamond({ className }: { readonly className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-1.5 shrink-0 rotate-45 bg-daraa-gold", className)}
    />
  );
}
