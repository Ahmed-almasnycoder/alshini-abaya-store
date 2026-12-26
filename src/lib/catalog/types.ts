import type { DepartmentSlug, ProductCardData } from "@/types/domain";

export type CatalogSort = "newest" | "price-asc" | "price-desc" | "rating";

export type CatalogFilters = {
  readonly category?: DepartmentSlug;
  /** تصنيف فرعي داخل القسم (categories.slug). */
  readonly categorySlug?: string;
  readonly search?: string;
  readonly minPrice?: number;
  readonly maxPrice?: number;
  readonly inStockOnly?: boolean;
  readonly sort?: CatalogSort;
  readonly limit?: number;
};

export type CatalogProduct = ProductCardData;

export type CatalogCategory = {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly department: DepartmentSlug;
  readonly description?: string;
  readonly imageUrl?: string;
  readonly linkUrl?: string;
};

export const CATALOG_SORT_LABELS: Record<CatalogSort, string> = {
  newest: "الأحدث",
  "price-asc": "السعر: من الأقل",
  "price-desc": "السعر: من الأعلى",
  rating: "الأعلى تقييماً",
};
