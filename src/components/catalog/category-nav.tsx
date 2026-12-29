import Link from "next/link";

import { cn } from "@/lib/utils";
import type { CatalogCategory } from "@/lib/catalog/types";

type CategoryNavProps = {
  basePath: string;
  categories: readonly CatalogCategory[];
  activeSlug?: string;
};

const itemClass =
  "relative inline-flex h-11 shrink-0 items-center px-1 text-sm whitespace-nowrap transition-colors";

const inactiveClass = "font-medium text-ink-500 hover:text-ink-950";

const activeClass =
  "font-bold text-ink-950 after:absolute after:inset-x-0 after:bottom-0 after:h-[2.5px] after:rounded-full after:bg-ink-950";

/** تبويبات الأقسام الفرعية النشطة بخط سفلي أنيق دون التصنيف الجذري. */
export function CategoryNav({ basePath, categories, activeSlug }: CategoryNavProps) {
  if (categories.length === 0) {
    return null;
  }

  return (
    <nav
      aria-label="أقسام العبايات"
      className="no-scrollbar mb-3.5 flex items-center gap-5 overflow-x-auto border-b border-ink-200/80"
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
            {category.name}
          </Link>
        );
      })}
    </nav>
  );
}
