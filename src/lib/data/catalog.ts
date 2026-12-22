import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";

import { mapProductDetail, mapProductRow, hasStock } from "@/lib/catalog/mapper";
import type {
  CatalogCategory,
  CatalogFilters,
  CatalogProduct,
  CatalogSort,
} from "@/lib/catalog/types";
import {
  getDemoCatalog,
  getDemoCatalogCategories,
  getDemoDepartmentCounts,
  getDemoFeatured,
  getDemoNewArrivals,
  getDemoProductDetail,
  getDemoProductSlugs,
} from "@/lib/data/demo-fallback";
import { isDepartmentSlug } from "@/lib/catalog/mapper";
import { getCatalogClient } from "@/lib/supabase/catalog";
import type {
  CategoryRow,
  Database,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";
import type { DepartmentSlug, ProductDetail } from "@/types/domain";

const MAX_LIMIT = 60;
const DEFAULT_LIMIT = 24;

const PRODUCT_SELECT =
  "id, category_id, slug, name, subtitle, description, price, compare_at_price, rating, reviews_count, badge, stock_quantity, sku, is_featured, is_published, is_active, published_at, created_at, updated_at, categories!inner(department, name, slug)";

type ProductRowWithCategory = ProductRow & {
  categories: Pick<CategoryRow, "department" | "name" | "slug"> | null;
};

function clampLimit(limit: number | undefined) {
  if (!limit || limit <= 0) {
    return DEFAULT_LIMIT;
  }

  return Math.min(limit, MAX_LIMIT);
}

function sanitizeSearch(value: string | undefined) {
  if (!value) {
    return "";
  }

  return value
    .replace(/[%_,()"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

function applySort<T extends { order: (column: string, options: { ascending: boolean }) => T }>(
  query: T,
  sort: CatalogSort | undefined,
): T {
  switch (sort) {
    case "price-asc":
      return query.order("price", { ascending: true });
    case "price-desc":
      return query.order("price", { ascending: false });
    case "rating":
      return query.order("rating", { ascending: false });
    case "newest":
    default:
      return query.order("created_at", { ascending: false });
  }
}

function assertNoError(error: { message: string } | null, context: string): void {
  if (error) {
    console.error(`[catalog:${context}]`, error.message);
    throw new Error("تعذّر تحميل بيانات المتجر. حاولي تحديث الصفحة بعد قليل.");
  }
}

async function fetchMedia(
  client: SupabaseClient<Database>,
  productIds: readonly string[],
): Promise<Map<string, { images: ProductImageRow[]; variants: ProductVariantRow[] }>> {
  const media = new Map<string, { images: ProductImageRow[]; variants: ProductVariantRow[] }>();

  if (productIds.length === 0) {
    return media;
  }

  const [imagesResult, variantsResult] = await Promise.all([
    client
      .from("product_images")
      .select("id, product_id, storage_path, alt_text, sort_order, is_primary, created_at")
      .in("product_id", productIds)
      .order("sort_order", { ascending: true }),
    client
      .from("product_variants")
      .select(
        "id, product_id, size, color_name, color_hex, sku, price_delta, stock_quantity, is_active, created_at, updated_at",
      )
      .in("product_id", productIds)
      .eq("is_active", true),
  ]);

  assertNoError(imagesResult.error, "images");
  assertNoError(variantsResult.error, "variants");

  for (const id of productIds) {
    media.set(id, { images: [], variants: [] });
  }

  for (const image of (imagesResult.data ?? []) as ProductImageRow[]) {
    media.get(image.product_id)?.images.push(image);
  }

  for (const variant of (variantsResult.data ?? []) as ProductVariantRow[]) {
    media.get(variant.product_id)?.variants.push(variant);
  }

  return media;
}

async function queryCatalog(filters: CatalogFilters): Promise<CatalogProduct[]> {
  const client = getCatalogClient();

  if (!client) {
    return getDemoCatalog(filters);
  }

  const limit = clampLimit(filters.limit);
  const fetchLimit = filters.inStockOnly ? MAX_LIMIT : limit;
  const search = sanitizeSearch(filters.search);

  let query = client
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .eq("is_active", true)
    .eq("categories.department", filters.category ?? "abayas")
    .limit(fetchLimit);

  if (filters.categorySlug) {
    query = query.eq("categories.slug", filters.categorySlug);
  }

  if (search) {
    query = query.or(
      `name.ilike.%${search}%,subtitle.ilike.%${search}%,description.ilike.%${search}%`,
    );
  }

  if (typeof filters.minPrice === "number") {
    query = query.gte("price", Math.max(0, Math.floor(filters.minPrice)));
  }

  if (typeof filters.maxPrice === "number") {
    query = query.lte("price", Math.max(0, Math.floor(filters.maxPrice)));
  }

  query = applySort(query, filters.sort);

  const { data, error } = await query;
  assertNoError(error, "products");

  const rows = (data ?? []) as unknown as ProductRowWithCategory[];
  const media = await fetchMedia(
    client,
    rows.map((row) => row.id),
  );

  const products = rows.map((row) =>
    mapProductRow(row, media.get(row.id) ?? { images: [], variants: [] }),
  );

  const filtered = filters.inStockOnly ? products.filter((product) => product.inStock) : products;

  return filtered.slice(0, limit);
}

/** منتجات الكتالوج العامة — مخزّنة بالساعة مع وسم products. */
export async function getCatalogProducts(filters: CatalogFilters = {}): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products");

  return queryCatalog(filters);
}

/** التصنيفات الفرعية النشطة لبناء مرشحات الصفحات. */
export async function getCatalogCategories(
  department?: DepartmentSlug,
): Promise<CatalogCategory[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "categories");

  const client = getCatalogClient();

  if (!client) {
    return getDemoCatalogCategories(department);
  }

  const query = client
    .from("categories")
    .select("id, department, slug, name")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const { data, error } = await query.eq("department", department ?? "abayas");
  assertNoError(error, "categories");

  return ((data ?? []) as Pick<CategoryRow, "id" | "department" | "slug" | "name">[])
    .filter((category) => isDepartmentSlug(category.department))
    .map((category) => ({
      id: category.id,
      slug: category.slug,
      name: category.name,
      department: category.department as DepartmentSlug,
    }));
}

/** تفاصيل منتج منشور ونشط عبر الـslug. */
export async function getProductDetailBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products", `product:${slug}`);

  const client = getCatalogClient();

  if (!client) {
    return getDemoProductDetail(slug);
  }

  const { data, error } = await client
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("slug", slug)
    .eq("is_published", true)
    .eq("is_active", true)
    .eq("categories.department", "abayas")
    .maybeSingle();

  assertNoError(error, "product-detail");

  if (!data) {
    return null;
  }

  const row = data as unknown as ProductRowWithCategory;
  const media = await fetchMedia(client, [row.id]);

  return mapProductDetail(row, media.get(row.id) ?? { images: [], variants: [] });
}

export async function getFeaturedProducts(limit = 8): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products", "featured");

  const client = getCatalogClient();

  if (!client) {
    return getDemoFeatured(limit);
  }

  const { data, error } = await client
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .eq("is_active", true)
    .eq("is_featured", true)
    .eq("categories.department", "abayas")
    .order("created_at", { ascending: false })
    .limit(clampLimit(limit));

  assertNoError(error, "featured");

  const rows = (data ?? []) as unknown as ProductRowWithCategory[];
  const media = await fetchMedia(
    client,
    rows.map((row) => row.id),
  );

  return rows.map((row) => mapProductRow(row, media.get(row.id) ?? { images: [], variants: [] }));
}

export async function getNewArrivals(limit = 4): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products", "new-arrivals");

  const client = getCatalogClient();

  if (!client) {
    return getDemoNewArrivals(limit);
  }

  const { data, error } = await client
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .eq("is_active", true)
    .eq("categories.department", "abayas")
    .order("created_at", { ascending: false })
    .limit(clampLimit(limit));

  assertNoError(error, "new-arrivals");

  const rows = (data ?? []) as unknown as ProductRowWithCategory[];
  const media = await fetchMedia(
    client,
    rows.map((row) => row.id),
  );

  return rows.map((row) => mapProductRow(row, media.get(row.id) ?? { images: [], variants: [] }));
}

export async function getDepartmentCounts(): Promise<Record<DepartmentSlug, number>> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products");

  const client = getCatalogClient();

  if (!client) {
    return getDemoDepartmentCounts();
  }

  const { data, error } = await client
    .from("products")
    .select("id, categories!inner(department)")
    .eq("is_published", true)
    .eq("is_active", true);

  assertNoError(error, "department-counts");

  const counts: Record<DepartmentSlug, number> = { abayas: 0 };

  for (const row of (data ?? []) as unknown as {
    id: string;
    categories: { department: string } | null;
  }[]) {
    const department = row.categories?.department;

    if (department && isDepartmentSlug(department)) {
      counts[department] += 1;
    }
  }

  return counts;
}

export async function getProductSlugs(): Promise<string[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products");

  const client = getCatalogClient();

  if (!client) {
    return getDemoProductSlugs();
  }

  const { data, error } = await client
    .from("products")
    .select("slug, categories!inner(department)")
    .eq("is_published", true)
    .eq("is_active", true)
    .eq("categories.department", "abayas")
    .order("created_at", { ascending: false })
    .limit(500);

  assertNoError(error, "sitemap");

  return (data ?? []).map((row) => row.slug);
}

/** إتاحة منتج من صف ومتغيراته — تستخدمها اختبارات الوحدة لاحقاً. */
export function isProductAvailable(row: ProductRow, variants: readonly ProductVariantRow[]) {
  return hasStock(row, variants);
}
