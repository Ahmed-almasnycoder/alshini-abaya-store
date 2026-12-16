import Link from "next/link";
import { RotateCcw, SlidersHorizontal } from "lucide-react";

import type { CatalogCategory, CatalogSort } from "@/lib/catalog/types";
import { CATALOG_SORT_LABELS } from "@/lib/catalog/types";
import type { ParsedCatalogParams } from "@/lib/catalog/filters";

type CatalogFiltersProps = {
  basePath: string;
  values: ParsedCatalogParams;
  categories?: readonly CatalogCategory[];
  showSearch?: boolean;
};

const selectClassName =
  "h-11 w-full rounded-full border border-ink-900/15 bg-white/80 px-4 text-xs text-ink-900 transition-colors hover:border-ink-900/25 focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none";

export function CatalogFilters({
  basePath,
  values,
  categories = [],
  showSearch = false,
}: CatalogFiltersProps) {
  const hasFilters =
    Boolean(values.search) ||
    Boolean(values.categorySlug) ||
    values.inStockOnly ||
    typeof values.minPrice === "number" ||
    typeof values.maxPrice === "number" ||
    values.sort !== "newest";

  return (
    <form
      action={basePath}
      method="get"
      className="rounded-3xl border border-ink-900/10 bg-ivory-100/50 p-4 sm:p-5"
    >
      <div className="flex items-center gap-2 text-[11px] font-semibold text-ink-600">
        <SlidersHorizontal className="size-3.5 text-gold-700" aria-hidden="true" />
        تصفية وترتيب
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {showSearch ? (
          <label className="flex flex-col gap-1.5 lg:col-span-2">
            <span className="text-[10px] text-ink-500">كلمة البحث</span>
            <input
              type="search"
              name="q"
              defaultValue={values.search ?? ""}
              placeholder="عباية، عطر، حقيبة..."
              className={selectClassName}
            />
          </label>
        ) : null}

        {categories.length > 0 ? (
          <label className="flex flex-col gap-1.5">
            <span className="text-[10px] text-ink-500">التصنيف</span>
            <select
              name="category"
              defaultValue={values.categorySlug ?? ""}
              className={selectClassName}
            >
              <option value="">كل التصنيفات</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
        ) : null}

        <label className="flex flex-col gap-1.5">
          <span className="text-[10px] text-ink-500">الترتيب</span>
          <select name="sort" defaultValue={values.sort} className={selectClassName}>
            {(Object.keys(CATALOG_SORT_LABELS) as CatalogSort[]).map((sort) => (
              <option key={sort} value={sort}>
                {CATALOG_SORT_LABELS[sort]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[10px] text-ink-500">السعر من (ر.ي)</span>
          <input
            type="number"
            name="minPrice"
            min={0}
            step={1}
            inputMode="numeric"
            defaultValue={values.minPrice ?? ""}
            className={selectClassName}
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-[10px] text-ink-500">السعر إلى (ر.ي)</span>
          <input
            type="number"
            name="maxPrice"
            min={0}
            step={1}
            inputMode="numeric"
            defaultValue={values.maxPrice ?? ""}
            className={selectClassName}
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-[11px] text-ink-600">
          <input
            type="checkbox"
            name="inStock"
            value="1"
            defaultChecked={values.inStockOnly}
            className="size-4 rounded border-ink-900/20 accent-gold-600"
          />
          المتوفر فقط
        </label>

        <div className="flex items-center gap-2">
          {hasFilters ? (
            <Link
              href={basePath}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[11px] text-ink-500 transition-colors hover:bg-ink-900/5 hover:text-ink-800"
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              إعادة ضبط
            </Link>
          ) : null}

          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center rounded-full bg-ink-950 px-5 text-xs font-semibold text-ivory-50 transition-colors hover:bg-ink-800"
          >
            تطبيق
          </button>
        </div>
      </div>
    </form>
  );
}
