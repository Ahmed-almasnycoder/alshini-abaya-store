import "server-only";

import { randomBytes, randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import { logServerError } from "@/lib/supabase/errors";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type {
  CategoryRow,
  Database,
  ProductBadgeDb,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";

import { getAdminContext } from "./auth";
import { revalidateCatalogCache } from "./cache";
import {
  MAX_PRODUCT_IMAGES,
  PRODUCT_IMAGE_BUCKET,
  buildProductImageStoragePath,
  isOwnedProductImagePath,
  validateProductImageFile,
} from "./image-validation";
import type {
  AdminActionResult,
  AdminActionResultFailure,
  AdminCategory,
  AdminProductDetail,
  AdminProductFilters,
  AdminProductImage,
  AdminProductListItem,
  AdminProductVariant,
  NormalizedProductVariant,
  ProductSaveResult,
  ProductWriteInput,
} from "./types";
import { isDatabaseUuid, parseProductWriteInput, slugifyProductName } from "./validation";

type AdminSupabase = SupabaseClient<Database>;

export type AdminListResult<T> =
  { readonly ok: true; readonly items: readonly T[] } | AdminActionResultFailure;

export type AdminItemResult<T> = { readonly ok: true; readonly item: T } | AdminActionResultFailure;

export type AdminUploadImageResult =
  { readonly ok: true; readonly image: AdminProductImage } | AdminActionResultFailure;

function failure(
  code: string,
  message: string,
  fieldErrors?: Readonly<Record<string, string>>,
): AdminActionResultFailure {
  return fieldErrors ? { ok: false, code, message, fieldErrors } : { ok: false, code, message };
}

function isUniqueViolation(error: { code?: string | null; message?: string | null } | null) {
  return error?.code === "23505" || /duplicate key|unique constraint/i.test(error?.message ?? "");
}

function mapProductWriteError(
  error: {
    code?: string | null;
    message?: string | null;
  } | null,
): AdminActionResultFailure {
  const message = error?.message ?? "";

  if (isUniqueViolation(error)) {
    if (/sku/i.test(message)) {
      return failure("conflict", "رمز SKU مستخدم مسبقاً.", {
        sku: "رمز SKU مستخدم مسبقاً لمنتج أو متغير آخر.",
      });
    }

    if (/slug/i.test(message)) {
      return failure("conflict", "الرابط المختصر مستخدم مسبقاً.", {
        slug: "الرابط المختصر مستخدم مسبقاً، جرّبي رابطاً آخر.",
      });
    }

    if (/product_variants/i.test(message)) {
      return failure("conflict", "يوجد متغير مكرر في المنتج.", {
        variants: "هذا المقاس/اللون مكرر، أو رمز SKU مستخدم مسبقاً.",
      });
    }
  }

  if (error?.code === "23503") {
    return failure("invalid_input", "التصنيف المحدد غير موجود.", {
      categoryId: "التصنيف المحدد غير موجود.",
    });
  }

  if (error?.code === "23514") {
    return failure("invalid_input", "بعض القيم لا تحقق قيود قاعدة البيانات. راجعي السعر والمخزون.");
  }

  if (error?.code === "42501") {
    return failure("forbidden", "لا تملكين صلاحية تنفيذ هذه العملية.");
  }

  return failure("save_failed", "تعذّر حفظ المنتج. حاولي مجدداً بعد قليل.");
}

async function resolveUniqueSlug(
  supabase: AdminSupabase,
  desired: string,
  excludeId: string | null,
): Promise<string | null> {
  const base =
    desired.slice(0, 64).replace(/-+$/g, "") || `product-${randomBytes(4).toString("hex")}`;

  for (let attempt = 1; attempt <= 30; attempt += 1) {
    const candidate = attempt === 1 ? base : `${base}-${attempt}`;

    let query = supabase.from("products").select("id").eq("slug", candidate).limit(1);

    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const { data, error } = await query;

    if (error) {
      logServerError("admin:products-slug-check", error);
      return null;
    }

    if (!data || data.length === 0) {
      return candidate;
    }
  }

  const fallback = `${base.slice(0, 54)}-${randomBytes(4).toString("hex")}`;
  return fallback;
}

async function fetchProductSlug(
  supabase: AdminSupabase,
  productId: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("products")
    .select("slug")
    .eq("id", productId)
    .maybeSingle();

  if (error) {
    logServerError("admin:products-slug", error);
    return null;
  }

  return data?.slug ?? null;
}

async function mapProductDetail(
  supabase: AdminSupabase,
  productId: string,
): Promise<AdminItemResult<AdminProductDetail>> {
  const { data: product, error } = await supabase
    .from("products")
    .select(
      "id, category_id, slug, name, subtitle, description, price, compare_at_price, badge, stock_quantity, sku, is_featured, is_published, is_active, sort_order, published_at, created_at, updated_at",
    )
    .eq("id", productId)
    .maybeSingle();

  if (error) {
    logServerError("admin:products-detail", error);
    return failure("unavailable", "تعذّر تحميل بيانات المنتج حالياً. حاولي مجدداً بعد قليل.");
  }

  if (!product) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const [imagesResult, variantsResult] = await Promise.all([
    supabase
      .from("product_images")
      .select("id, product_id, storage_path, alt_text, sort_order, is_primary, created_at")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true }),
    supabase
      .from("product_variants")
      .select(
        "id, product_id, size, color_name, color_hex, sku, price_delta, stock_quantity, is_active, created_at, updated_at",
      )
      .eq("product_id", productId)
      .order("created_at", { ascending: true }),
  ]);

  if (imagesResult.error) {
    logServerError("admin:products-detail-images", imagesResult.error);
    return failure("unavailable", "تعذّر تحميل صور المنتج حالياً.");
  }

  if (variantsResult.error) {
    logServerError("admin:products-detail-variants", variantsResult.error);
    return failure("unavailable", "تعذّر تحميل مقاسات وألوان المنتج حالياً.");
  }

  const images: AdminProductImage[] = ((imagesResult.data ?? []) as ProductImageRow[]).map(
    (image) => ({
      id: image.id,
      storagePath: image.storage_path,
      url: getPublicStorageUrl(PRODUCT_IMAGE_BUCKET, image.storage_path),
      altText: image.alt_text ?? "",
      sortOrder: image.sort_order,
      isPrimary: image.is_primary,
    }),
  );

  const variants: AdminProductVariant[] = ((variantsResult.data ?? []) as ProductVariantRow[]).map(
    (variant) => ({
      id: variant.id,
      size: variant.size,
      colorName: variant.color_name,
      colorHex: variant.color_hex,
      sku: variant.sku,
      priceDelta: variant.price_delta,
      stockQuantity: variant.stock_quantity,
      isActive: variant.is_active,
    }),
  );

  const row = product as unknown as ProductRow;

  return {
    ok: true,
    item: {
      id: row.id,
      categoryId: row.category_id,
      slug: row.slug,
      name: row.name,
      subtitle: row.subtitle,
      description: row.description,
      price: row.price,
      compareAtPrice: row.compare_at_price,
      badge: row.badge as ProductBadgeDb | null,
      stockQuantity: row.stock_quantity,
      sku: row.sku,
      isFeatured: row.is_featured,
      isPublished: row.is_published,
      isActive: row.is_active,
      sortOrder: row.sort_order,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      images,
      variants,
    },
  };
}

export async function getAdminProduct(idRaw: string): Promise<AdminItemResult<AdminProductDetail>> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const id = idRaw.trim().toLowerCase();

  if (!isDatabaseUuid(id)) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  return mapProductDetail(auth.context.supabase, id);
}

export async function listAdminCategories(): Promise<AdminListResult<AdminCategory>> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const { data, error } = await auth.context.supabase
    .from("categories")
    .select("id, department, slug, name, is_active")
    .eq("department", "abayas")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    logServerError("admin:categories-list", error);
    return failure("unavailable", "تعذّر تحميل التصنيفات حالياً.");
  }

  const items = (
    (data ?? []) as Pick<CategoryRow, "id" | "department" | "slug" | "name" | "is_active">[]
  ).map((category) => ({
    id: category.id,
    department: category.department,
    slug: category.slug,
    name: category.name,
    isActive: category.is_active,
  }));

  return { ok: true, items };
}

type ProductListRow = Pick<
  ProductRow,
  | "id"
  | "category_id"
  | "slug"
  | "name"
  | "price"
  | "compare_at_price"
  | "stock_quantity"
  | "is_published"
  | "is_active"
  | "sort_order"
  | "created_at"
  | "updated_at"
> & {
  categories: Pick<CategoryRow, "name" | "department"> | null;
};

export async function listAdminProducts(
  filters: AdminProductFilters,
): Promise<AdminListResult<AdminProductListItem>> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const { supabase } = auth.context;

  let query = supabase
    .from("products")
    .select(
      "id, category_id, slug, name, price, compare_at_price, stock_quantity, is_published, is_active, sort_order, created_at, updated_at, categories!inner(name, department)",
    )
    .order("sort_order", { ascending: true })
    .order("updated_at", { ascending: false })
    .limit(200);

  const search = filters.query.trim();

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  if (filters.categoryId && isDatabaseUuid(filters.categoryId)) {
    query = query.eq("category_id", filters.categoryId);
  }

  if (filters.status === "published") {
    query = query.eq("is_published", true);
  } else if (filters.status === "draft") {
    query = query.eq("is_published", false);
  }

  const { data, error } = await query;

  if (error) {
    logServerError("admin:products-list", error);
    return failure("unavailable", "تعذّر تحميل المنتجات حالياً. حاولي تحديث الصفحة.");
  }

  const rows = (data ?? []) as unknown as ProductListRow[];

  if (rows.length === 0) {
    return { ok: true, items: [] };
  }

  const productIds = rows.map((row) => row.id);

  const [imagesResult, variantsResult] = await Promise.all([
    supabase
      .from("product_images")
      .select("id, product_id, storage_path, is_primary, sort_order")
      .in("product_id", productIds)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true }),
    supabase.from("product_variants").select("id, product_id").in("product_id", productIds),
  ]);

  if (imagesResult.error) {
    logServerError("admin:products-list-images", imagesResult.error);
    return failure("unavailable", "تعذّر تحميل صور المنتجات حالياً.");
  }

  if (variantsResult.error) {
    logServerError("admin:products-list-variants", variantsResult.error);
    return failure("unavailable", "تعذّر تحميل متغيرات المنتجات حالياً.");
  }

  const primaryImageByProduct = new Map<string, string>();

  for (const image of (imagesResult.data ?? []) as Pick<
    ProductImageRow,
    "id" | "product_id" | "storage_path" | "is_primary" | "sort_order"
  >[]) {
    if (image.is_primary || !primaryImageByProduct.has(image.product_id)) {
      primaryImageByProduct.set(image.product_id, image.storage_path);
    }
  }

  const variantCountByProduct = new Map<string, number>();

  for (const variant of (variantsResult.data ?? []) as Pick<
    ProductVariantRow,
    "id" | "product_id"
  >[]) {
    variantCountByProduct.set(
      variant.product_id,
      (variantCountByProduct.get(variant.product_id) ?? 0) + 1,
    );
  }

  const items: AdminProductListItem[] = rows.map((row) => {
    const imagePath = primaryImageByProduct.get(row.id) ?? null;

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      categoryId: row.category_id,
      categoryName: row.categories?.name ?? "غير مصنّف",
      department: row.categories?.department ?? "",
      price: row.price,
      compareAtPrice: row.compare_at_price,
      stockQuantity: row.stock_quantity,
      isPublished: row.is_published,
      isActive: row.is_active,
      sortOrder: row.sort_order,
      imageUrl: imagePath ? getPublicStorageUrl(PRODUCT_IMAGE_BUCKET, imagePath) : null,
      variantsCount: variantCountByProduct.get(row.id) ?? 0,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  });

  return { ok: true, items };
}

async function syncProductVariants(
  supabase: AdminSupabase,
  productId: string,
  variants: readonly NormalizedProductVariant[],
): Promise<AdminActionResult> {
  const { data: existingRows, error } = await supabase
    .from("product_variants")
    .select("id, size, color_name")
    .eq("product_id", productId);

  if (error) {
    logServerError("admin:products-variants-existing", error);
    return failure("unavailable", "تعذّر تحميل مقاسات وألوان المنتج الحالية.");
  }

  const existingByKey = new Map<string, string>();

  for (const row of (existingRows ?? []) as Pick<
    ProductVariantRow,
    "id" | "size" | "color_name"
  >[]) {
    const key = `${(row.size ?? "").toLowerCase()}|${(row.color_name ?? "").toLowerCase()}`;
    existingByKey.set(key, row.id);
  }

  const keptIds = new Set<string>();

  for (const variant of variants) {
    const key = `${(variant.size ?? "").toLowerCase()}|${(variant.colorName ?? "").toLowerCase()}`;
    const existingId = existingByKey.get(key);
    const payload = {
      size: variant.size,
      color_name: variant.colorName,
      color_hex: variant.colorHex,
      sku: variant.sku,
      price_delta: variant.priceDelta,
      stock_quantity: variant.stockQuantity,
      is_active: variant.isActive,
    };

    if (existingId) {
      keptIds.add(existingId);

      const { error: updateError } = await supabase
        .from("product_variants")
        .update(payload)
        .eq("id", existingId)
        .eq("product_id", productId);

      if (updateError) {
        logServerError("admin:products-variants-update", updateError);
        return mapProductWriteError(updateError);
      }
    } else {
      const { data: inserted, error: insertError } = await supabase
        .from("product_variants")
        .insert({ product_id: productId, ...payload })
        .select("id")
        .single();

      if (insertError || !inserted) {
        logServerError("admin:products-variants-insert", insertError);
        return mapProductWriteError(insertError);
      }

      keptIds.add(inserted.id);
    }
  }

  const removedIds = ((existingRows ?? []) as Pick<ProductVariantRow, "id">[])
    .map((row) => row.id)
    .filter((id) => !keptIds.has(id));

  if (removedIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("product_variants")
      .delete()
      .eq("product_id", productId)
      .in("id", removedIds);

    if (deleteError) {
      logServerError("admin:products-variants-delete", deleteError);
      return failure("save_failed", "تعذّر تحديث قائمة المقاسات والألوان. حاولي مجدداً.");
    }
  }

  return { ok: true, message: "تم حفظ المقاسات والألوان." };
}

/**
 * إنشاء منتج أو تعديله — يتحقق من الصلاحية والدور خادمياً ثم يتحقق من كل الحقول
 * ويعيد تطبيع الأسعار والمخزون قبل الحفظ. أي حقول إضافية يرسلها العميل تُتجاهل.
 */
export async function saveAdminProduct(rawInput: ProductWriteInput): Promise<ProductSaveResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const parsed = parseProductWriteInput(rawInput);

  if (!parsed.ok) {
    return failure("invalid_input", "راجعي الحقول المطلوبة والمحددة أدناه.", parsed.fieldErrors);
  }

  const data = parsed.data;
  const { supabase } = auth.context;

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id")
    .eq("id", data.categoryId)
    .eq("department", "abayas")
    .maybeSingle();

  if (categoryError) {
    logServerError("admin:products-category-check", categoryError);
    return failure("unavailable", "تعذّر التحقق من التصنيف حالياً.");
  }

  if (!category) {
    return failure("invalid_input", "التصنيف المحدد غير موجود.", {
      categoryId: "التصنيف المحدد غير موجود.",
    });
  }

  const rawId = typeof rawInput.id === "string" ? rawInput.id.trim().toLowerCase() : "";
  let existing: Pick<ProductRow, "id" | "slug" | "published_at"> | null = null;

  if (rawId) {
    if (!isDatabaseUuid(rawId)) {
      return failure("invalid_input", "معرّف المنتج غير صالح.");
    }

    const { data: existingRow, error: existingError } = await supabase
      .from("products")
      .select("id, slug, published_at")
      .eq("id", rawId)
      .maybeSingle();

    if (existingError) {
      logServerError("admin:products-existing", existingError);
      return failure("unavailable", "تعذّر التحقق من المنتج حالياً.");
    }

    if (!existingRow) {
      return failure("not_found", "لم يُعثر على المنتج المطلوب تعديله.");
    }

    existing = existingRow;
  }

  let desiredSlug: string;

  if (data.slug) {
    desiredSlug = data.slug;
  } else if (existing) {
    desiredSlug = existing.slug;
  } else {
    desiredSlug = slugifyProductName(data.name) || `product-${randomBytes(4).toString("hex")}`;
  }

  const slug = await resolveUniqueSlug(supabase, desiredSlug, existing?.id ?? null);

  if (!slug) {
    return failure("unavailable", "تعذّر توليد رابط مختصر فريد للمنتج. حاولي مجدداً.");
  }

  const publishedAt = data.isPublished
    ? (existing?.published_at ?? new Date().toISOString())
    : null;

  const rowPayload = {
    category_id: data.categoryId,
    slug,
    name: data.name,
    subtitle: data.subtitle,
    description: data.description,
    price: data.price,
    compare_at_price: data.compareAtPrice,
    badge: data.badge,
    stock_quantity: data.stockQuantity,
    sku: data.sku,
    sort_order: data.sortOrder,
    is_featured: data.isFeatured,
    is_published: data.isPublished,
    published_at: publishedAt,
  };

  let productId: string;

  if (existing) {
    const { data: updated, error: updateError } = await supabase
      .from("products")
      .update(rowPayload)
      .eq("id", existing.id)
      .select("id")
      .maybeSingle();

    if (updateError) {
      logServerError("admin:products-update", updateError);
      return mapProductWriteError(updateError);
    }

    if (!updated) {
      return failure("not_found", "لم يُعثر على المنتج المطلوب تعديله.");
    }

    productId = updated.id;
  } else {
    const { data: inserted, error: insertError } = await supabase
      .from("products")
      .insert(rowPayload)
      .select("id")
      .single();

    if (insertError || !inserted) {
      logServerError("admin:products-insert", insertError);
      return mapProductWriteError(insertError);
    }

    productId = inserted.id;
  }

  const created = !existing;
  const variantsResult = await syncProductVariants(supabase, productId, data.variants);

  if (!variantsResult.ok) {
    // عند فشل حفظ المتغيرات بعد إنشاء المنتج نتراجع عن الإنشاء حتى لا يبقى منتج ناقص
    // ولا يُنشئ إعادة المحاولة نسخة مكررة.
    if (created) {
      const { error: rollbackError } = await supabase.from("products").delete().eq("id", productId);

      if (rollbackError) {
        logServerError("admin:products-create-rollback", rollbackError);
      }
    }

    return variantsResult;
  }

  revalidateCatalogCache([existing?.slug, slug]);

  return {
    ok: true,
    productId,
    slug,
    created,
    message: created ? "تم إنشاء المنتج بنجاح." : "تم حفظ تعديلات المنتج بنجاح.",
  };
}

export async function setAdminProductPublished(
  productIdRaw: string,
  isPublished: boolean,
): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const productId = productIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(productId)) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const { supabase } = auth.context;

  const { data: existing, error: existingError } = await supabase
    .from("products")
    .select("id, slug, published_at")
    .eq("id", productId)
    .maybeSingle();

  if (existingError) {
    logServerError("admin:products-toggle-load", existingError);
    return failure("unavailable", "تعذّر تحميل المنتج حالياً.");
  }

  if (!existing) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const { error: updateError } = await supabase
    .from("products")
    .update({
      is_published: isPublished,
      published_at: isPublished ? (existing.published_at ?? new Date().toISOString()) : null,
    })
    .eq("id", productId);

  if (updateError) {
    logServerError("admin:products-toggle", updateError);
    return failure("save_failed", "تعذّر تحديث حالة نشر المنتج. حاولي مجدداً.");
  }

  revalidateCatalogCache([existing.slug]);

  return {
    ok: true,
    message: isPublished
      ? "تم نشر المنتج وأصبح ظاهراً في المتجر."
      : "تم إخفاء المنتج من واجهة المتجر.",
  };
}

/**
 * حذف منتج نهائياً مع حماية سجل الطلبات:
 * - يُرفض الحذف إن وُجد أي بند طلب (`order_items`) مرتبط بالمنتج.
 * - تُحذف الصور من Storage فقط بعد نجاح حذف الصف، وفقط للمسارات المملوكة للمنتج.
 */
export async function deleteAdminProduct(productIdRaw: string): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const productId = productIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(productId)) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const { supabase } = auth.context;

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, slug")
    .eq("id", productId)
    .maybeSingle();

  if (productError) {
    logServerError("admin:products-delete-load", productError);
    return failure("unavailable", "تعذّر تحميل المنتج حالياً.");
  }

  if (!product) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const { count, error: orderItemsError } = await supabase
    .from("order_items")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);

  if (orderItemsError) {
    logServerError("admin:products-delete-orders-check", orderItemsError);
    return failure("unavailable", "تعذّر التحقق من ارتباط المنتج بالطلبات حالياً.");
  }

  if ((count ?? 0) > 0) {
    return failure(
      "has_orders",
      "لا يمكن حذف هذا المنتج لأنه مرتبط بطلبات سابقة؛ حفاظاً على سجل الطلبات يمكنك إخفاؤه من المتجر بدلاً من حذفه.",
    );
  }

  const { data: images, error: imagesError } = await supabase
    .from("product_images")
    .select("storage_path")
    .eq("product_id", productId);

  if (imagesError) {
    logServerError("admin:products-delete-images-load", imagesError);
    return failure("unavailable", "تعذّر قراءة صور المنتج قبل الحذف.");
  }

  const { data: deleted, error: deleteError } = await supabase
    .from("products")
    .delete()
    .eq("id", productId)
    .select("id")
    .maybeSingle();

  if (deleteError || !deleted) {
    logServerError("admin:products-delete", deleteError);
    return mapProductWriteError(deleteError);
  }

  const ownedPaths = ((images ?? []) as Pick<ProductImageRow, "storage_path">[])
    .map((image) => image.storage_path)
    .filter((path) => isOwnedProductImagePath(productId, path));

  let warning: string | undefined;

  if (ownedPaths.length > 0) {
    const { error: storageError } = await supabase.storage
      .from(PRODUCT_IMAGE_BUCKET)
      .remove(ownedPaths);

    if (storageError) {
      logServerError("admin:products-delete-storage", storageError);
      warning = "حُذف المنتج من قاعدة البيانات، لكن تعذّر حذف بعض ملفات الصور من التخزين.";
    }
  }

  revalidateCatalogCache([product.slug]);

  const result: AdminActionResult = warning
    ? { ok: true, message: "تم حذف المنتج نهائياً.", warning }
    : { ok: true, message: "تم حذف المنتج وصوره نهائياً." };

  return result;
}

export async function deleteAdminProductImage(
  productIdRaw: string,
  imageIdRaw: string,
): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const productId = productIdRaw.trim().toLowerCase();
  const imageId = imageIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(productId) || !isDatabaseUuid(imageId)) {
    return failure("not_found", "الصورة المطلوبة غير موجودة.");
  }

  const { supabase } = auth.context;

  const { data: image, error: imageError } = await supabase
    .from("product_images")
    .select("id, product_id, storage_path, is_primary")
    .eq("id", imageId)
    .eq("product_id", productId)
    .maybeSingle();

  if (imageError) {
    logServerError("admin:product-image-load", imageError);
    return failure("unavailable", "تعذّر تحميل الصورة حالياً.");
  }

  if (!image) {
    return failure("not_found", "الصورة المطلوبة غير موجودة.");
  }

  if (!isOwnedProductImagePath(productId, image.storage_path)) {
    logServerError(
      "admin:product-image-ownership",
      new Error("storage path does not belong to requested product"),
    );
    return failure("invalid_path", "مسار ملف الصورة لا يطابق المنتج؛ رُفض حذف الصورة.");
  }

  const { error: deleteError } = await supabase
    .from("product_images")
    .delete()
    .eq("id", imageId)
    .eq("product_id", productId);

  if (deleteError) {
    logServerError("admin:product-image-delete", deleteError);
    return failure("save_failed", "تعذّر حذف الصورة. حاولي مجدداً.");
  }

  let warning: string | undefined;

  if (image.is_primary) {
    const { data: remaining, error: remainingError } = await supabase
      .from("product_images")
      .select("id, is_primary")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true });

    if (remainingError) {
      logServerError("admin:product-image-promote-load", remainingError);
      warning = "حُذفت الصورة، لكن تعذّر ترشيح صورة رئيسية بديلة تلقائياً.";
    } else if (remaining && remaining.length > 0 && !remaining.some((item) => item.is_primary)) {
      const { error: promoteError } = await supabase
        .from("product_images")
        .update({ is_primary: true })
        .eq("id", remaining[0].id)
        .eq("product_id", productId);

      if (promoteError) {
        logServerError("admin:product-image-promote", promoteError);
        warning = "حُذفت الصورة، لكن تعذّر تعيين صورة رئيسية بديلة تلقائياً.";
      }
    }
  }

  const { error: storageError } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .remove([image.storage_path]);

  if (storageError) {
    logServerError("admin:product-image-storage-delete", storageError);
    warning = "حُذف سجل الصورة، لكن تعذّر حذف ملفها من التخزين.";
  }

  revalidateCatalogCache([await fetchProductSlug(supabase, productId)]);

  return warning
    ? { ok: true, message: "تم حذف الصورة من المنتج.", warning }
    : { ok: true, message: "تم حذف الصورة." };
}

export async function setPrimaryAdminProductImage(
  productIdRaw: string,
  imageIdRaw: string,
): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const productId = productIdRaw.trim().toLowerCase();
  const imageId = imageIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(productId) || !isDatabaseUuid(imageId)) {
    return failure("not_found", "الصورة المطلوبة غير موجودة.");
  }

  const { supabase } = auth.context;

  const { data: image, error: imageError } = await supabase
    .from("product_images")
    .select("id, is_primary")
    .eq("id", imageId)
    .eq("product_id", productId)
    .maybeSingle();

  if (imageError) {
    logServerError("admin:product-image-primary-load", imageError);
    return failure("unavailable", "تعذّر تحميل الصورة حالياً.");
  }

  if (!image) {
    return failure("not_found", "الصورة المطلوبة غير موجودة.");
  }

  const { data: previousPrimary } = await supabase
    .from("product_images")
    .select("id")
    .eq("product_id", productId)
    .eq("is_primary", true)
    .maybeSingle();

  // إلغاء الرئيسية الحالية أولاً حتى لا يصطدم الفهرس الفريد للصورة الرئيسية.
  const { error: clearError } = await supabase
    .from("product_images")
    .update({ is_primary: false })
    .eq("product_id", productId)
    .eq("is_primary", true);

  if (clearError) {
    logServerError("admin:product-image-primary-clear", clearError);
    return failure("save_failed", "تعذّر تحديث الصورة الرئيسية. حاولي مجدداً.");
  }

  const { error: setError } = await supabase
    .from("product_images")
    .update({ is_primary: true })
    .eq("id", imageId)
    .eq("product_id", productId);

  if (setError) {
    logServerError("admin:product-image-primary-set", setError);

    if (previousPrimary && previousPrimary.id !== imageId) {
      await supabase
        .from("product_images")
        .update({ is_primary: true })
        .eq("id", previousPrimary.id)
        .eq("product_id", productId);
    }

    return failure("save_failed", "تعذّر تحديث الصورة الرئيسية. حاولي مجدداً.");
  }

  revalidateCatalogCache([await fetchProductSlug(supabase, productId)]);

  return { ok: true, message: "تم تعيين الصورة الرئيسية للمنتج." };
}

export async function reorderAdminProductImages(
  productIdRaw: string,
  orderedIdsRaw: readonly string[],
): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const productId = productIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(productId)) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  if (!Array.isArray(orderedIdsRaw) || orderedIdsRaw.length === 0 || orderedIdsRaw.length > 50) {
    return failure("invalid_input", "ترتيب الصور غير صالح.");
  }

  const orderedIds = orderedIdsRaw.map((id) =>
    typeof id === "string" ? id.trim().toLowerCase() : "",
  );

  if (
    orderedIds.some((id) => !isDatabaseUuid(id)) ||
    new Set(orderedIds).size !== orderedIds.length
  ) {
    return failure("invalid_input", "ترتيب الصور غير صالح.");
  }

  const { supabase } = auth.context;

  const { data: existing, error: existingError } = await supabase
    .from("product_images")
    .select("id")
    .eq("product_id", productId);

  if (existingError) {
    logServerError("admin:product-images-reorder-load", existingError);
    return failure("unavailable", "تعذّر تحميل صور المنتج حالياً.");
  }

  const existingIds = new Set((existing ?? []).map((item) => item.id));

  if (existingIds.size !== orderedIds.length || orderedIds.some((id) => !existingIds.has(id))) {
    return failure("invalid_input", "قائمة الترتيب لا تطابق صور المنتج الحالية.");
  }

  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase
        .from("product_images")
        .update({ sort_order: index })
        .eq("id", id)
        .eq("product_id", productId),
    ),
  );

  const failed = results.find((result) => result.error);

  if (failed?.error) {
    logServerError("admin:product-images-reorder", failed.error);
    return failure("save_failed", "تعذّر تحديث ترتيب الصور. حاولي مجدداً.");
  }

  revalidateCatalogCache([await fetchProductSlug(supabase, productId)]);

  return { ok: true, message: "تم تحديث ترتيب الصور." };
}

export type ProductImageUploadInput = {
  readonly bytes: Uint8Array;
  readonly fileName: string;
  readonly declaredMimeType?: string;
  readonly isPrimary?: boolean;
};

/**
 * رفع صورة لمنتج عبر الإدارة:
 * - فحص دور الأدمن خادمياً.
 * - تحقق كامل من بايتات الصورة ونوعها وحجمها.
 * - مسار مولّد من الخادم `{productId}/{uuid}.{ext}` وغير قابل للاختيار من العميل.
 * - الرفع بجلسة الأدمن عبر RLS (سياسات Storage الإدارية) لا بمفتاح سري.
 * - إبطال كاش الكتالوج بعد النجاح.
 */
export async function uploadProductImageForAdmin(
  productIdRaw: string,
  input: ProductImageUploadInput,
): Promise<AdminUploadImageResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const productId = productIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(productId)) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const validation = validateProductImageFile({
    bytes: input.bytes,
    fileName: input.fileName,
    declaredMimeType: input.declaredMimeType,
  });

  if (!validation.ok) {
    return failure("invalid_file", validation.message);
  }

  const { supabase } = auth.context;

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, name, slug")
    .eq("id", productId)
    .maybeSingle();

  if (productError) {
    logServerError("admin:product-image-upload-product", productError);
    return failure("unavailable", "تعذّر التحقق من المنتج حالياً.");
  }

  if (!product) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const { data: existingImages, error: imagesError } = await supabase
    .from("product_images")
    .select("id, is_primary, sort_order")
    .eq("product_id", productId);

  if (imagesError) {
    logServerError("admin:product-image-upload-existing", imagesError);
    return failure("unavailable", "تعذّر قراءة صور المنتج الحالية.");
  }

  const existing = (existingImages ?? []) as Pick<
    ProductImageRow,
    "id" | "is_primary" | "sort_order"
  >[];

  if (existing.length >= MAX_PRODUCT_IMAGES) {
    return failure(
      "limit_reached",
      `لا يمكن إضافة أكثر من ${MAX_PRODUCT_IMAGES} صورة للمنتج الواحد. احذفي صورة قبل رفع أخرى.`,
    );
  }

  const fileId = randomUUID();
  const storagePath = buildProductImageStoragePath(productId, validation.extension, fileId);

  if (!storagePath) {
    logServerError("admin:product-image-upload-path", new Error("invalid generated storage path"));
    return failure("invalid_input", "تعذّر توليد مسار الصورة.");
  }

  const { error: uploadError } = await supabase.storage
    .from(PRODUCT_IMAGE_BUCKET)
    .upload(storagePath, input.bytes, {
      contentType: validation.mimeType,
      upsert: false,
    });

  if (uploadError) {
    logServerError("admin:product-image-upload-storage", uploadError);
    return failure(
      "storage_error",
      "تعذّر رفع الصورة إلى التخزين. تحققي من حجم الصورة ونوعها وحاولي مجدداً.",
    );
  }

  const previousPrimary = existing.find((item) => item.is_primary) ?? null;
  const makePrimary = input.isPrimary === true || existing.length === 0;
  let clearedPrimary = false;

  if (makePrimary && previousPrimary) {
    const { error: clearError } = await supabase
      .from("product_images")
      .update({ is_primary: false })
      .eq("product_id", productId)
      .eq("is_primary", true);

    if (clearError) {
      logServerError("admin:product-image-upload-clear-primary", clearError);
      await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove([storagePath]);
      return failure("save_failed", "تعذّر حفظ بيانات الصورة. حاولي مجدداً.");
    }

    clearedPrimary = true;
  }

  const nextSortOrder = existing.reduce((max, item) => Math.max(max, item.sort_order), -1) + 1;

  const { data: inserted, error: insertError } = await supabase
    .from("product_images")
    .insert({
      product_id: productId,
      storage_path: storagePath,
      alt_text: product.name.slice(0, 160),
      sort_order: nextSortOrder,
      is_primary: makePrimary,
    })
    .select("id, product_id, storage_path, alt_text, sort_order, is_primary")
    .single();

  if (insertError || !inserted) {
    logServerError("admin:product-image-upload-record", insertError);

    if (clearedPrimary && previousPrimary) {
      await supabase
        .from("product_images")
        .update({ is_primary: true })
        .eq("id", previousPrimary.id)
        .eq("product_id", productId);
    }

    await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove([storagePath]);

    if (isUniqueViolation(insertError)) {
      return failure("conflict", "تعذّر تثبيت الصورة الرئيسية. حاولي مجدداً.");
    }

    return failure("save_failed", "تعذّر حفظ بيانات الصورة. حاولي مجدداً.");
  }

  revalidateCatalogCache([product.slug]);

  const imageRow = inserted as ProductImageRow;

  return {
    ok: true,
    image: {
      id: imageRow.id,
      storagePath: imageRow.storage_path,
      url: getPublicStorageUrl(PRODUCT_IMAGE_BUCKET, imageRow.storage_path),
      altText: imageRow.alt_text ?? "",
      sortOrder: imageRow.sort_order,
      isPrimary: imageRow.is_primary,
    },
  };
}
