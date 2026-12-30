import Link from "next/link";

import { cn } from "@/lib/utils";
import type { CatalogCategory } from "@/lib/catalog/types";
import { DARAA_COLLECTION_ANCHOR } from "@/lib/daraa";
import type { DepartmentSlug } from "@/types/domain";

type CategoryNavProps = {
  basePath: string;
  categories: readonly CatalogCategory[];
  activeSlug?: string;
  department?: DepartmentSlug;
};

const VARIANTS = {
  abayas: {
    nav: "no-scrollbar mb-3.5 flex items-center gap-5 overflow-x-auto border-b border-ink-200/80",
    item: "relative inline-flex h-11 shrink-0 items-center px-1 text-sm whitespace-nowrap transition-colors",
    inactive: "font-medium text-ink-500 hover:text-ink-950",
    active:
      "font-bold text-ink-950 after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-ink-950",
  },
  daraa: {
    nav: "no-scrollbar -mx-5 mb-4 flex items-center gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:px-0",
    item: "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] whitespace-nowrap transition-all duration-300",
    inactive:
      "border-daraa-gold/35 bg-card font-medium text-ink-700 hover:border-daraa-gold hover:text-ink-950",
    active:
      "border-daraa-night bg-daraa-night font-bold text-daraa-gold-light shadow-[0_8px_20px_-10px_rgba(10,29,24,0.7)]",
  },
} as const;

/** تبويبات الأقسام الفرعية النشطة دون التصنيف الجذري — بنمط مستقل لكل فرع. */
export function CategoryNav({ basePath, categories, activeSlug, department }: CategoryNavProps) {
  if (categories.length === 0) {
    return null;
  }

  const isDaraa = department === "daraa";
  const variant = isDaraa ? VARIANTS.daraa : VARIANTS.abayas;
  const label = isDaraa ? "أقسام الدروع" : "أقسام العبايات";
  const anchor = isDaraa ? `#${DARAA_COLLECTION_ANCHOR}` : "";

  return (
    <nav aria-label={label} className={variant.nav}>
      <Link
        href={`${basePath}${anchor}`}
        aria-current={activeSlug ? undefined : "page"}
        className={cn(variant.item, activeSlug ? variant.inactive : variant.active)}
      >
        الكل
      </Link>

      {categories.map((category) => {
        const active = activeSlug === category.slug;

        return (
          <Link
            key={category.id}
            href={`${basePath}?category=${encodeURIComponent(category.slug)}${anchor}`}
            aria-current={active ? "page" : undefined}
            className={cn(variant.item, active ? variant.active : variant.inactive)}
          >
            {isDaraa ? (
              <span
                aria-hidden="true"
                className={cn(
                  "size-1.5 rotate-45 transition-colors",
                  active ? "bg-daraa-gold" : "bg-daraa-gold/50",
                )}
              />
            ) : null}
            {category.name}
          </Link>
        );
      })}
    </nav>
  );
}
