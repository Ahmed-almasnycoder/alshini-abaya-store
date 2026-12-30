import { cacheLife, cacheTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";

import { mapProductDetail, mapProductRow, hasStock } from "@/lib/catalog/mapper";
import { isMissingColumnError, PRODUCT_SPEC_COLUMNS } from "@/lib/catalog/specs";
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
import { isDemoFallbackAllowed } from "@/lib/data/demo-mode";
import { normalizeCategoryLinkUrl } from "@/lib/catalog/category-link";
import { isDepartmentSlug } from "@/lib/catalog/mapper";
import { getCatalogClient } from "@/lib/supabase/catalog";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type {
  CategoryRow,
  Database,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";
import type { DepartmentSlug, ProductDetail } from "@/types/domain";

const MAX_LIMIT = 200;
const DEFAULT_LIMIT = 24;

const PRODUCT_SELECT =
  "id, category_id, slug, name, subtitle, description, price, compare_at_price, rating, reviews_count, badge, stock_quantity, sku, is_featured, is_published, is_active, published_at, created_at, updated_at, categories!inner(department, name, slug)";

/** أعمدة المواصفات الجديدة اختيارية وتُقرأ فقط في تفاصيل المنتج (وليست في البطاقات). */
const PRODUCT_DETAIL_SELECT = `${PRODUCT_SELECT}, ${PRODUCT_SPEC_COLUMNS.join(", ")}`;

const BASE_SEARCH_COLUMNS = ["name", "subtitle", "description"] as const;

type ProductRowWithCategory = ProductRow & {
  categories: Pick<CategoryRow, "department" | "name" | "slug"> | null;
};

const ACTIVE_DEPARTMENTS: readonly DepartmentSlug[] = ["abayas", "daraa"];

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

  const fetchImages = (columns: string) =>
    client
      .from("product_images")
      .select(columns)
      .in("product_id", productIds)
      .order("sort_order", { ascending: true });

  const [imagesPrimaryResult, variantsResult] = await Promise.all([
    fetchImages("id, product_id, storage_path, alt_text, color_name, color_hex, sort_order, is_primary, created_at"),
    client
      .from("product_variants")
      .select(
        "id, product_id, size, color_name, color_hex, sku, price_delta, stock_quantity, is_active, created_at, updated_at",
      )
      .in("product_id", productIds)
      .eq("is_active", true),
  ]);

  let imagesResult = imagesPrimaryResult;

  if (imagesResult.error && isMissingColumnError(imagesResult.error, ["color_name", "color_hex"])) {
    imagesResult = (await fetchImages(
      "id, product_id, storage_path, alt_text, sort_order, is_primary, created_at",
    )) as typeof imagesResult;
  }

  assertNoError(imagesResult.error, "images");
  assertNoError(variantsResult.error, "variants");

  for (const id of productIds) {
    media.set(id, { images: [], variants: [] });
  }

  for (const image of (imagesResult.data ?? []) as unknown as ProductImageRow[]) {
    media.get(image.product_id)?.images.push(image);
  }

  for (const variant of (variantsResult.data ?? []) as ProductVariantRow[]) {
    media.get(variant.product_id)?.variants.push(variant);
  }

  return media;
}

function buildCatalogQuery(
  client: SupabaseClient<Database>,
  filters: CatalogFilters,
  options: { readonly searchSpecs: boolean },
) {
  const limit = clampLimit(filters.limit);
  const fetchLimit = filters.inStockOnly ? MAX_LIMIT : limit;
  const search = sanitizeSearch(filters.search);

  let query = client
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .eq("is_active", true)
    .limit(fetchLimit);

  query = filters.category
    ? query.eq("categories.department", filters.category)
    : query.in("categories.department", [...ACTIVE_DEPARTMENTS]);

  if (
    filters.categorySlug &&
    filters.categorySlug !== "abayas" &&
    filters.categorySlug !== "daraa"
  ) {
    query = query
      .eq("categories.slug", filters.categorySlug)
      .eq("categories.is_active", true);
  }

  if (search) {
    const columns: readonly string[] = options.searchSpecs
      ? [...BASE_SEARCH_COLUMNS, ...PRODUCT_SPEC_COLUMNS]
      : BASE_SEARCH_COLUMNS;

    query = query.or(columns.map((column) => `${column}.ilike.%${search}%`).join(","));
  }

  if (typeof filters.minPrice === "number") {
    query = query.gte("price", Math.max(0, Math.floor(filters.minPrice)));
  }

  if (typeof filters.maxPrice === "number") {
    query = query.lte("price", Math.max(0, Math.floor(filters.maxPrice)));
  }

  return applySort(query, filters.sort);
}

async function queryCatalog(filters: CatalogFilters): Promise<CatalogProduct[]> {
  const client = getCatalogClient();

  if (!client) {
    return isDemoFallbackAllowed() ? getDemoCatalog(filters) : [];
  }

  const limit = clampLimit(filters.limit);
  const search = sanitizeSearch(filters.search);

  // قبل تطبيق migration المواصفات: نفشل بلطف إلى البحث بالأعمدة الأساسية فقط.
  let result = await buildCatalogQuery(client, filters, { searchSpecs: Boolean(search) });

  if (result.error && search && isMissingColumnError(result.error, PRODUCT_SPEC_COLUMNS)) {
    result = await buildCatalogQuery(client, filters, { searchSpecs: false });
  }

  const { data, error } = result;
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
    return isDemoFallbackAllowed() ? getDemoCatalogCategories(department) : [];
  }

  const selectCategories = (columns: string) => {
    let query = client
      .from("categories")
      .select(columns)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (department) {
      query = query.eq("department", department).neq("slug", department);
    } else {
      query = query.in("department", [...ACTIVE_DEPARTMENTS]);
    }

    return query;
  };

  let result = await selectCategories("id, department, slug, name, description, image_path, link_url");

  // قبل تطبيق migration link_url: نقرأ الأعمدة المتوفرة دون link_url.
  if (result.error && isMissingColumnError(result.error, ["link_url"])) {
    result = (await selectCategories(
      "id, department, slug, name, description, image_path",
    )) as typeof result;
  }

  // قبل تطبيق migration المرحلة الأولى: لا يوجد عمود image_path بعد.
  if (result.error && isMissingColumnError(result.error, ["image_path"])) {
    result = (await selectCategories("id, department, slug, name, description")) as typeof result;
  }

  const { data, error } = result;
  assertNoError(error, "categories");

  const rows = (data ?? []) as unknown as Array<
    Pick<CategoryRow, "id" | "department" | "slug" | "name"> & {
      description?: string | null;
      image_path?: string | null;
      link_url?: string | null;
    }
  >;

  return rows
    .filter(
      (category) =>
        isDepartmentSlug(category.department) && category.slug !== category.department,
    )
    .map((category) => ({
      id: category.id,
      slug: category.slug,
      name: category.name,
      department: category.department as DepartmentSlug,
      description: category.description?.trim() || undefined,
      imageUrl: category.image_path
        ? (getPublicStorageUrl("category-images", category.image_path) ?? undefined)
        : undefined,
      linkUrl: normalizeCategoryLinkUrl(category.link_url) ?? undefined,
    }));
}

async function fetchProductDetailRow(client: SupabaseClient<Database>, slug: string) {
  const buildQuery = (select: string) =>
    client
      .from("products")
      .select(select)
      .eq("slug", slug)
      .eq("is_published", true)
      .eq("is_active", true)
      .in("categories.department", [...ACTIVE_DEPARTMENTS])
      .maybeSingle();

  const full = await buildQuery(PRODUCT_DETAIL_SELECT);

  if (!full.error || !isMissingColumnError(full.error, PRODUCT_SPEC_COLUMNS)) {
    return full;
  }

  // قبل تطبيق migration المرحلة الأولى: نقرأ الأعمدة الأساسية وتعود المواصفات null.
  return buildQuery(PRODUCT_SELECT);
}

/** تفاصيل منتج منشور ونشط عبر الـslug. */
export async function getProductDetailBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products", `product:${slug}`);

  const client = getCatalogClient();

  if (!client) {
    return isDemoFallbackAllowed() ? getDemoProductDetail(slug) : null;
  }

  const { data, error } = await fetchProductDetailRow(client, slug);

  assertNoError(error, "product-detail");

  if (!data) {
    return null;
  }

  const row = data as unknown as ProductRowWithCategory;
  const media = await fetchMedia(client, [row.id]);

  return mapProductDetail(row, media.get(row.id) ?? { images: [], variants: [] });
}

export async function getFeaturedProducts(
  limit = 8,
  department?: DepartmentSlug,
): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products", "featured");

  const client = getCatalogClient();

  if (!client) {
    return isDemoFallbackAllowed() ? getDemoFeatured(limit, department) : [];
  }

  let query = client
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .eq("is_active", true)
    .eq("is_featured", true)
    .order("created_at", { ascending: false })
    .limit(clampLimit(limit));

  query = department
    ? query.eq("categories.department", department)
    : query.in("categories.department", [...ACTIVE_DEPARTMENTS]);

  const { data, error } = await query;

  assertNoError(error, "featured");

  const rows = (data ?? []) as unknown as ProductRowWithCategory[];
  const media = await fetchMedia(
    client,
    rows.map((row) => row.id),
  );

  return rows.map((row) => mapProductRow(row, media.get(row.id) ?? { images: [], variants: [] }));
}

export async function getNewArrivals(
  limit = 4,
  department?: DepartmentSlug,
): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog", "products", "new-arrivals");

  const client = getCatalogClient();

  if (!client) {
    return isDemoFallbackAllowed() ? getDemoNewArrivals(limit, department) : [];
  }

  let query = client
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("is_published", true)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(clampLimit(limit));

  query = department
    ? query.eq("categories.department", department)
    : query.in("categories.department", [...ACTIVE_DEPARTMENTS]);

  const { data, error } = await query;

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
    return isDemoFallbackAllowed() ? getDemoDepartmentCounts() : { abayas: 0, daraa: 0 };
  }

  const { data, error } = await client
    .from("products")
    .select("id, categories!inner(department)")
    .eq("is_published", true)
    .eq("is_active", true);

  assertNoError(error, "department-counts");

  const counts: Record<DepartmentSlug, number> = { abayas: 0, daraa: 0 };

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
    return isDemoFallbackAllowed() ? getDemoProductSlugs() : [];
  }

  const { data, error } = await client
    .from("products")
    .select("slug, categories!inner(department)")
    .eq("is_published", true)
    .eq("is_active", true)
    .in("categories.department", [...ACTIVE_DEPARTMENTS])
    .order("created_at", { ascending: false })
    .limit(500);

  assertNoError(error, "sitemap");

  return (data ?? []).map((row) => row.slug);
}

/** إتاحة منتج من صف ومتغيراته — تستخدمها اختبارات الوحدة لاحقاً. */
export function isProductAvailable(row: ProductRow, variants: readonly ProductVariantRow[]) {
  return hasStock(row, variants);
}
