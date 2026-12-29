import {
  DEMO_PRODUCTS,
  getDemoFeaturedProducts,
  getDemoNewArrivals as getDemoNewArrivalProducts,
  type DemoProduct,
} from "@/data/demo";
import { EMPTY_PRODUCT_SPECS } from "@/lib/catalog/specs";
import { isStockAvailable } from "@/lib/catalog/stock";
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
 * يُستخدم فقط في التطوير/الاختبار عندما لا يكون Supabase مضبوطاً.
 * كل عنصر يبقى تجريبياً ومعلَّماً في مصدره (`src/data/demo`).
 */

const MAX_LIMIT = 60;

/** مخزون معاينة محلي فقط؛ يبقى منطق التوفر مشتقاً منه مثل بيانات الإنتاج. */
const DEMO_STOCK_QUANTITY = 5;

function toDemoCard(product: DemoProduct): CatalogProduct {
  return toProductCardData({
    ...product,
    inStock: isStockAvailable(DEMO_STOCK_QUANTITY),
  });
}

/**
 * ربط منتجات المعاينة بالأقسام الفرعية الخمسة حتى تحاكي الفلترة الحقيقية
 * عند غياب إعداد Supabase (الربط الحقيقي يتم عبر category_id في القاعدة).
 */
const DEMO_PRODUCT_SUBCATEGORY: Record<string, string> = {
  "demo-001": "black-abayas",
  "demo-002": "black-abayas",
  "demo-003": "black-abayas",
  "demo-004": "black-abayas",
  "demo-005": "black-abayas",
  "demo-006": "black-abayas",
  "demo-007": "black-abayas",
  "demo-008": "black-abayas",
  "demo-009": "black-abayas",
  "demo-010": "black-abayas",
  "demo-011": "black-abayas",
  "demo-012": "khimars",
  "demo-013": "niqabs",
};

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
  const products = DEMO_PRODUCTS.map(toDemoCard);
  const filtered = products.filter((product) => {
    if (filters.category && product.category !== filters.category) {
      return false;
    }

    if (
      filters.categorySlug &&
      filters.categorySlug !== "abayas" &&
      DEMO_PRODUCT_SUBCATEGORY[product.id] !== filters.categorySlug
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

const DEMO_SUBCATEGORIES: readonly CatalogCategory[] = [
  { id: "demo-black-abayas", slug: "black-abayas", name: "عبايات سوداء", department: "abayas" },
  { id: "demo-colored-abayas", slug: "colored-abayas", name: "عبايات ملونة", department: "abayas" },
  { id: "demo-girls-abayas", slug: "girls-abayas", name: "عبايات بناتي", department: "abayas" },
  { id: "demo-wide-abayas", slug: "wide-abayas", name: "عبايات واسعة", department: "abayas" },
  { id: "demo-khimars", slug: "khimars", name: "خمارات", department: "abayas" },
  { id: "demo-niqabs", slug: "niqabs", name: "براقع", department: "abayas" },
];

export function getDemoProductDetail(slug: string): ProductDetail | null {
  const product = DEMO_PRODUCTS.find((item) => item.slug === slug);

  if (!product) {
    return null;
  }

  const card = toDemoCard(product);
  const department = DEPARTMENTS.find((item) => item.slug === product.category);

  return {
    ...card,
    description:
      "قطعة مختارة من تشكيلة الصيني للعبايات. هذه بيانات معاينة محلية تُستبدل ببيانات المنتج الحقيقية عند ربط قاعدة البيانات.",
    categoryName: department?.name ?? product.subtitle,
    images: card.imageUrl ? [{ url: card.imageUrl, alt: product.name }] : [],
    variants: [],
    stockQuantity: DEMO_STOCK_QUANTITY,
    specs: EMPTY_PRODUCT_SPECS,
  };
}

export function getDemoCatalogCategories(department?: DepartmentSlug): CatalogCategory[] {
  return DEMO_SUBCATEGORIES.filter((item) => !department || item.department === department);
}

export function getDemoFeatured(limit = 8): CatalogProduct[] {
  return getDemoFeaturedProducts(limit).map(toDemoCard);
}

export function getDemoNewArrivals(limit = 4): CatalogProduct[] {
  return getDemoNewArrivalProducts(limit).map(toDemoCard);
}

export function getDemoDepartmentCounts(): Record<DepartmentSlug, number> {
  return {
    abayas: DEMO_PRODUCTS.filter((product) => product.category === "abayas").length,
  };
}

export function getDemoProductSlugs(): string[] {
  return DEMO_PRODUCTS.map((product) => product.slug);
}
