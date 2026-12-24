import Link from "next/link";

import { cn } from "@/lib/utils";
import type { CatalogCategory } from "@/lib/catalog/types";

type CategoryNavProps = {
  basePath: string;
  categories: readonly CatalogCategory[];
  activeSlug?: string;
};

const itemClass =
  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors";

const inactiveClass =
  "border-ink-900/10 bg-white/55 text-ink-600 hover:border-burgundy-500/40 hover:text-burgundy-700";

const activeClass = "border-burgundy-700 bg-burgundy-700 text-ivory-50";

/** روابط الأقسام الفرعية النشطة داخل صفحة القسم دون التصنيف الجذري. */
export function CategoryNav({ basePath, categories, activeSlug }: CategoryNavProps) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="أقسام العبايات"
      className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 py-1"
    >
      <Link
        href={basePath}
        aria-current={activeSlug ? undefined : "page"}
        className={cn(itemClass, activeSlug ? inactiveClass : activeClass)}
      >
        الكل
      </Link>

      {categories.map((category) => {
        const active = activeSlug === category.slug;

        return (
          <Link
            key={category.id}
            href={`${basePath}?category=${encodeURIComponent(category.slug)}`}
            aria-current={active ? "page" : undefined}
            className={cn(itemClass, active ? activeClass : inactiveClass)}
          >
            {category.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={category.imageUrl}
                alt=""
                loading="lazy"
                className="size-6 shrink-0 rounded-full bg-ivory-100 object-contain"
              />
            ) : null}
            {category.name}
          </Link>
        );
      })}
    </nav>
  );
}
