import {
  DEMO_PRODUCTS,
  getDemoFeaturedProducts,
  getDemoNewArrivals as getDemoNewArrivalProducts,
} from "@/data/demo";
import { matchesSearch } from "@/lib/search";
import type {
  CatalogCategory,
  CatalogFilters,
  CatalogProduct,
  CatalogSort,
} from "@/lib/catalog/types";
import { toProductCardData } from "@/lib/product-mapper";
import { DEPARTMENTS } from "@/lib/constants";
import type { DepartmentSlug, ProductDetail } from "@/types/domain";

/**
 * جسر بيانات المعاينة إلى طبقة الكتالوج.
 * يُستخدم فقط عندما لا يكون Supabase مضبوطاً، أو في بناء محلي بلا اتصال.
 * كل عنصر يبقى تجريبياً ومعلَّماً في مصدره (`src/data/demo`).
 */

const MAX_LIMIT = 60;

function clampLimit(limit: number | undefined) {
  if (!limit || limit <= 0) {
    return 24;
  }

  return Math.min(limit, MAX_LIMIT);
}

function sortProducts(products: CatalogProduct[], sort: CatalogSort | undefined) {
  const sorted = [...products];

  switch (sort) {
    case "price-asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "price-desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "rating":
      return sorted.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    case "newest":
    default:
      return sorted;
  }
}

export function getDemoCatalog(filters: CatalogFilters = {}): CatalogProduct[] {
  const products = DEMO_PRODUCTS.map((product) => toProductCardData({ ...product, inStock: true }));
  const filtered = products.filter((product) => {
    if (filters.category && product.category !== filters.category) {
      return false;
    }

    if (
      filters.categorySlug &&
      DEPARTMENTS.some((item) => item.slug === filters.categorySlug) &&
      product.category !== filters.categorySlug
    ) {
      return false;
    }

    if (typeof filters.minPrice === "number" && product.price < filters.minPrice) {
      return false;
    }

    if (typeof filters.maxPrice === "number" && product.price > filters.maxPrice) {
      return false;
    }

    if (filters.inStockOnly && !product.inStock) {
      return false;
    }

    if (filters.search && !matchesSearch(`${product.name} ${product.subtitle}`, filters.search)) {
      return false;
    }

    return true;
  });

  return sortProducts(filtered, filters.sort).slice(0, clampLimit(filters.limit));
}

export function getDemoProductDetail(slug: string): ProductDetail | null {
  const product = DEMO_PRODUCTS.find((item) => item.slug === slug);

  if (!product) {
    return null;
  }

  const card = toProductCardData({ ...product, inStock: true });
  const department = DEPARTMENTS.find((item) => item.slug === product.category);

  return {
    ...card,
    description:
      "قطعة مختارة من تشكيلة الأوائل. هذه بيانات معاينة محلية تُستبدل ببيانات المنتج الحقيقية عند ربط قاعدة البيانات.",
    categoryName: department?.name ?? product.subtitle,
    images: [],
    variants: [],
    stockQuantity: 0,
  };
}

export function getDemoCatalogCategories(department?: DepartmentSlug): CatalogCategory[] {
  return DEPARTMENTS.filter((item) => !department || item.slug === department).map((item) => ({
    id: `demo-${item.slug}`,
    slug: item.slug,
    name: item.name,
    department: item.slug,
  }));
}

export function getDemoFeatured(limit = 8): CatalogProduct[] {
  return getDemoFeaturedProducts(limit).map((product) =>
    toProductCardData({ ...product, inStock: true }),
  );
}

export function getDemoNewArrivals(limit = 4): CatalogProduct[] {
  return getDemoNewArrivalProducts(limit).map((product) =>
    toProductCardData({ ...product, inStock: true }),
  );
}

export function getDemoDepartmentCounts(): Record<DepartmentSlug, number> {
  return {
    abayas: DEMO_PRODUCTS.filter((product) => product.category === "abayas").length,
    cosmetics: DEMO_PRODUCTS.filter((product) => product.category === "cosmetics").length,
    accessories: DEMO_PRODUCTS.filter((product) => product.category === "accessories").length,
  };
}

export function getDemoProductSlugs(): string[] {
  return DEMO_PRODUCTS.map((product) => product.slug);
}
