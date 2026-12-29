"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { ParsedCatalogParams } from "@/lib/catalog/filters";
import type { CatalogCategory, CatalogSort } from "@/lib/catalog/types";
import { CATALOG_SORT_LABELS } from "@/lib/catalog/types";
import { cn, formatPrice } from "@/lib/utils";

type CatalogFiltersProps = {
  basePath: string;
  values: ParsedCatalogParams;
  categories?: readonly CatalogCategory[];
  showSearch?: boolean;
  hideCategoryChip?: boolean;
  resultCount: number;
};

const SORT_OPTIONS = Object.keys(CATALOG_SORT_LABELS) as CatalogSort[];

const toolbarButtonClass =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-ink-200/90 bg-white px-3.5 text-xs font-medium text-ink-800 whitespace-nowrap shadow-[0_1px_4px_-2px_rgb(0_0_0/0.06)] transition-colors hover:border-ink-900 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-burgundy-500/30";

const fieldClass =
  "h-11 w-full rounded-2xl border border-ink-900/12 bg-white/80 px-3.5 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 focus:border-burgundy-500 focus:ring-2 focus:ring-burgundy-500/15";

function formatResultCount(count: number): string {
  if (count === 0) return "لا توجد نتائج";
  if (count === 1) return "منتج واحد";
  if (count === 2) return "منتجان";
  if (count >= 3 && count <= 10) return `${count} منتجات`;
  return `${count} منتجاً`;
}

function buildHref(
  basePath: string,
  values: ParsedCatalogParams,
  overrides: Partial<ParsedCatalogParams> = {},
): string {
  const next = { ...values, ...overrides };
  const params = new URLSearchParams();

  if (next.search) params.set("q", next.search);
  if (next.categorySlug) params.set("category", next.categorySlug);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (typeof next.minPrice === "number") params.set("minPrice", String(next.minPrice));
  if (typeof next.maxPrice === "number") params.set("maxPrice", String(next.maxPrice));
  if (next.inStockOnly) params.set("inStock", "1");

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export function CatalogFilters({
  basePath,
  values,
  categories = [],
  showSearch = false,
  hideCategoryChip = false,
  resultCount,
}: CatalogFiltersProps) {
  const router = useRouter();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sortOpen) return;

    const onPointerDown = (event: PointerEvent) => {
      if (sortRef.current && !sortRef.current.contains(event.target as Node)) {
        setSortOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSortOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sortOpen]);

  const activeFilters: Array<{ key: string; label: string; href: string }> = [];

  if (showSearch && values.search) {
    activeFilters.push({
      key: "search",
      label: `البحث: ${values.search}`,
      href: buildHref(basePath, values, { search: undefined }),
    });
  }

  if (!hideCategoryChip && values.categorySlug) {
    const name =
      categories.find((category) => category.slug === values.categorySlug)?.name ??
      values.categorySlug;
    activeFilters.push({
      key: "category",
      label: `القسم: ${name}`,
      href: buildHref(basePath, values, { categorySlug: undefined }),
    });
  }

  if (typeof values.minPrice === "number") {
    activeFilters.push({
      key: "minPrice",
      label: `من ${formatPrice(values.minPrice)}`,
      href: buildHref(basePath, values, { minPrice: undefined }),
    });
  }

  if (typeof values.maxPrice === "number") {
    activeFilters.push({
      key: "maxPrice",
      label: `حتى ${formatPrice(values.maxPrice)}`,
      href: buildHref(basePath, values, { maxPrice: undefined }),
    });
  }

  if (values.inStockOnly) {
    activeFilters.push({
      key: "inStock",
      label: "المتوفر فقط",
      href: buildHref(basePath, values, { inStockOnly: false }),
    });
  }

  const activeCount = activeFilters.length;
  const resetHref = hideCategoryChip
    ? buildHref(basePath, values, {
        search: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        inStockOnly: false,
      })
    : basePath;

  const submitFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const params = new URLSearchParams();

    for (const [key, value] of formData.entries()) {
      if (typeof value === "string" && value.trim()) {
        params.set(key, value.trim());
      }
    }

    const queryString = params.toString();
    setFiltersOpen(false);
    router.push(queryString ? `${basePath}?${queryString}` : basePath);
  };

  return (
    <div className="space-y-3">
      {showSearch ? (
        <form action={basePath} method="get" className="relative max-w-md">
          {values.categorySlug ? (
            <input type="hidden" name="category" value={values.categorySlug} />
          ) : null}
          {values.sort !== "newest" ? (
            <input type="hidden" name="sort" value={values.sort} />
          ) : null}
          {typeof values.minPrice === "number" ? (
            <input type="hidden" name="minPrice" value={String(values.minPrice)} />
          ) : null}
          {typeof values.maxPrice === "number" ? (
            <input type="hidden" name="maxPrice" value={String(values.maxPrice)} />
          ) : null}
          {values.inStockOnly ? <input type="hidden" name="inStock" value="1" /> : null}

          <Search
            className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={values.search ?? ""}
            placeholder="ابحثي عن عباية..."
            aria-label="البحث في المنتجات"
            className={cn(fieldClass, "ps-10 pe-20")}
          />
          <button
            type="submit"
            className="absolute end-1.5 top-1/2 inline-flex h-8 -translate-y-1/2 items-center justify-center rounded-full bg-burgundy-700 px-4 text-[11px] font-semibold text-ivory-50 transition-colors hover:bg-burgundy-800"
          >
            بحث
          </button>
        </form>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          aria-haspopup="dialog"
          className={cn(
            toolbarButtonClass,
            activeCount > 0 && "border-ink-900 font-semibold text-ink-950",
          )}
        >
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          التصفية
          {activeCount > 0 ? (
            <span className="grid size-5 place-items-center rounded-full bg-ink-950 text-[10px] font-bold text-ivory-50">
              {activeCount}
            </span>
          ) : null}
        </button>

        <div className="relative" ref={sortRef}>
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            onClick={() => setSortOpen((previous) => !previous)}
            className={toolbarButtonClass}
          >
            <span className="text-ink-500">الترتيب:</span>
            <span className="font-semibold text-ink-950">{CATALOG_SORT_LABELS[values.sort]}</span>
            <ChevronDown
              className={cn(
                "size-3.5 text-ink-400 transition-transform",
                sortOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {sortOpen ? (
            <div
              role="menu"
              aria-label="ترتيب المنتجات"
              className="absolute start-0 z-30 mt-2 w-48 rounded-2xl border border-ink-900/10 bg-white p-1.5 shadow-lift"
            >
              {SORT_OPTIONS.map((sort) => {
                const active = values.sort === sort;

                return (
                  <Link
                    key={sort}
                    href={buildHref(basePath, values, { sort })}
                    role="menuitem"
                    onClick={() => setSortOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors",
                      active
                        ? "bg-ivory-100 font-semibold text-ink-950"
                        : "text-ink-600 hover:bg-ivory-50 hover:text-ink-950",
                    )}
                  >
                    {CATALOG_SORT_LABELS[sort]}
                    {active ? (
                      <Check className="size-3.5 text-ink-950" aria-hidden="true" />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ) : null}
        </div>

        <Link
          href={buildHref(basePath, values, { inStockOnly: !values.inStockOnly })}
          aria-pressed={values.inStockOnly}
          className={cn(
            toolbarButtonClass,
            values.inStockOnly && "border-ink-950 bg-ink-950 text-ivory-50 hover:text-ivory-50",
          )}
        >
          المتوفر فقط
        </Link>

        <p
          className="ms-auto hidden text-xs font-medium text-ink-500 tabular-nums sm:block"
          aria-live="polite"
        >
          {formatResultCount(resultCount)}
        </p>
      </div>

      {activeCount > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {activeFilters.map((filter) => (
            <Link
              key={filter.key}
              href={filter.href}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ivory-100 px-3 text-[11px] font-medium text-ink-700 transition-colors hover:bg-burgundy-50 hover:text-burgundy-700"
            >
              {filter.label}
              <X className="size-3" aria-hidden="true" />
              <span className="sr-only">إزالة الفلتر</span>
            </Link>
          ))}
          <Link
            href={resetHref}
            className="inline-flex h-8 items-center gap-1.5 px-2 text-[11px] text-ink-500 transition-colors hover:text-burgundy-700"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            إعادة الضبط
          </Link>
        </div>
      ) : null}

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="end">
          <div className="flex h-full flex-col">
            <div className="border-b border-ink-900/8 px-5 py-5 pe-14">
              <SheetTitle className="font-display text-lg font-bold text-ink-950">
                التصفية
              </SheetTitle>
              <SheetDescription className="mt-1 text-xs leading-6 text-ink-500">
                حدّدي القسم والسعر والتوفّر.
              </SheetDescription>
            </div>

            <form
              action={basePath}
              method="get"
              onSubmit={submitFilters}
              className="flex flex-1 flex-col overflow-hidden"
            >
              {showSearch && values.search ? (
                <input type="hidden" name="q" value={values.search} />
              ) : null}
              {values.sort !== "newest" ? (
                <input type="hidden" name="sort" value={values.sort} />
              ) : null}

              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
                {categories.length > 0 ? (
                  <label className="block">
                    <span className="text-[11px] font-semibold text-ink-600">القسم</span>
                    <select
                      name="category"
                      defaultValue={values.categorySlug ?? ""}
                      className={cn(fieldClass, "mt-2")}
                    >
                      <option value="">كل الأقسام</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.slug}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : null}

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-ink-600">
                      السعر من (ر.ي)
                    </span>
                    <input
                      type="number"
                      name="minPrice"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      defaultValue={values.minPrice ?? ""}
                      className={cn(fieldClass, "mt-2")}
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-semibold text-ink-600">
                      السعر إلى (ر.ي)
                    </span>
                    <input
                      type="number"
                      name="maxPrice"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      defaultValue={values.maxPrice ?? ""}
                      className={cn(fieldClass, "mt-2")}
                    />
                  </label>
                </div>

                <label className="flex items-center gap-3 rounded-2xl border border-ink-900/10 bg-white/60 px-4 py-3 text-sm text-ink-800">
                  <input
                    type="checkbox"
                    name="inStock"
                    value="1"
                    defaultChecked={values.inStockOnly}
                    className="size-4 accent-burgundy-700"
                  />
                  المتوفر فقط
                </label>
              </div>

              <div className="flex items-center gap-2 border-t border-ink-900/8 bg-ivory-50 px-5 py-4">
                <Link
                  href={resetHref}
                  onClick={() => setFiltersOpen(false)}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-ink-900/15 px-4 text-xs font-semibold text-ink-700 transition-colors hover:border-burgundy-500 hover:text-burgundy-700"
                >
                  إعادة الضبط
                </Link>
                <button
                  type="submit"
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-burgundy-700 px-4 text-xs font-semibold text-ivory-50 transition-colors hover:bg-burgundy-800"
                >
                  عرض النتائج
                </button>
              </div>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
