"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type {
  AdminCategory,
  AdminProductDepartmentFilter,
  AdminProductFilters,
} from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const selectClassName =
  "h-10 rounded-full border border-ink-900/15 bg-white/85 px-4 text-xs text-ink-800 transition-colors focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none";

const ROOT_SLUGS = new Set(["abayas", "daraa"]);

type ProductFiltersProps = {
  readonly categories: readonly AdminCategory[];
  readonly filters: AdminProductFilters;
};

export function ProductFilters({ categories, filters }: ProductFiltersProps) {
  const router = useRouter();
  const [query, setQuery] = useState(filters.query);
  const [department, setDepartment] = useState<AdminProductDepartmentFilter>(
    filters.department ?? "all",
  );
  const [categoryId, setCategoryId] = useState(filters.categoryId);
  const [status, setStatus] = useState<AdminProductFilters["status"]>(filters.status);

  const visibleCategories = categories.filter(
    (category) =>
      !ROOT_SLUGS.has(category.slug) &&
      (department === "all" || category.department === department),
  );

  const applyFilters = (next?: Partial<AdminProductFilters>) => {
    const params = new URLSearchParams();
    const nextQuery = (next?.query ?? query).trim();
    const nextDepartment = next?.department ?? department;
    const nextCategory = next?.categoryId ?? categoryId;
    const nextStatus = next?.status ?? status;

    if (nextQuery) params.set("q", nextQuery);
    if (nextDepartment !== "all") params.set("department", nextDepartment);
    if (nextCategory) params.set("category", nextCategory);
    if (nextStatus !== "all") params.set("status", nextStatus);

    const search = params.toString();
    router.push(search ? `/admin/products?${search}` : "/admin/products");
  };

  const hasActiveFilters = Boolean(
    filters.query ||
      filters.categoryId ||
      filters.status !== "all" ||
      (filters.department && filters.department !== "all"),
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        applyFilters();
      }}
      className="flex flex-col gap-3 rounded-2xl border border-ink-900/10 bg-white/75 p-4 shadow-soft sm:flex-row sm:flex-wrap sm:items-center"
    >
      <div className="relative min-w-0 flex-1 sm:min-w-52">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <input
          type="search"
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={60}
          placeholder="ابحثي باسم المنتج..."
          aria-label="بحث باسم المنتج"
          className="h-10 w-full rounded-full border border-ink-900/15 bg-white/85 ps-10 pe-4 text-xs text-ink-900 transition-colors placeholder:text-ink-400 hover:border-ink-900/25 focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none"
        />
      </div>

      <select
        aria-label="التصفية حسب القسم الرئيسي"
        value={department}
        onChange={(event) => {
          const value = event.target.value as AdminProductDepartmentFilter;
          setDepartment(value);
          setCategoryId("");
          applyFilters({ department: value, categoryId: "" });
        }}
        className={cn(selectClassName, "sm:w-36")}
      >
        <option value="all">كل الأقسام</option>
        <option value="abayas">العبايات</option>
        <option value="daraa">الدروع</option>
      </select>

      <select
        aria-label="التصفية حسب التصنيف"
        value={categoryId}
        onChange={(event) => {
          const value = event.target.value;
          setCategoryId(value);
          applyFilters({ categoryId: value });
        }}
        className={cn(selectClassName, "sm:w-44")}
      >
        <option value="">كل التصنيفات</option>
        {visibleCategories.map((category) => (
          <option key={category.id} value={category.id}>
            {department === "all"
              ? `${category.department === "daraa" ? "الدروع" : "العبايات"} — ${category.name}`
              : category.name}
          </option>
        ))}
      </select>

      <select
        aria-label="التصفية حسب حالة النشر"
        value={status}
        onChange={(event) => {
          const value = event.target.value as AdminProductFilters["status"];
          setStatus(value);
          applyFilters({ status: value });
        }}
        className={cn(selectClassName, "sm:w-36")}
      >
        <option value="all">كل الحالات</option>
        <option value="published">منشور</option>
        <option value="draft">مسودة</option>
      </select>

      <div className="flex items-center gap-1.5">
        <Button type="submit" size="sm" variant="primary">
          تطبيق
        </Button>
        {hasActiveFilters ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setDepartment("all");
              setCategoryId("");
              setStatus("all");
              router.push("/admin/products");
            }}
          >
            <X className="size-3.5" aria-hidden="true" />
            مسح
          </Button>
        ) : null}
      </div>
    </form>
  );
}
