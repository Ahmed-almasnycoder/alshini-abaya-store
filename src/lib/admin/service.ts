import "server-only";

import { randomBytes, randomUUID } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import { isMissingColumnError, pickProductSpecs, PRODUCT_SPEC_COLUMNS } from "@/lib/catalog/specs";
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
  CATEGORY_IMAGE_BUCKET,
  MAX_PRODUCT_IMAGES,
  PRODUCT_IMAGE_BUCKET,
  buildCategoryImageStoragePath,
  buildProductImageStoragePath,
  isOwnedCategoryImagePath,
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
  CategorySaveResult,
  NormalizedProductVariant,
  ProductSaveResult,
  ProductWriteInput,
} from "./types";
import {
  isDatabaseUuid,
  parseCategoryWriteInput,
  parseProductWriteInput,
  slugifyProductName,
} from "./validation";

type AdminSupabase = SupabaseClient<Database>;

const ADMIN_PRODUCT_DETAIL_BASE_SELECT =
  "id, category_id, slug, name, subtitle, description, price, compare_at_price, badge, stock_quantity, sku, is_featured, is_published, is_active, sort_order, published_at, created_at, updated_at";

const ADMIN_PRODUCT_DETAIL_SELECT = `${ADMIN_PRODUCT_DETAIL_BASE_SELECT}, ${PRODUCT_SPEC_COLUMNS.join(", ")}`;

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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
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

/**
 * يقرأ صف المنتج مع حقول المواصفات إن كانت الأعمدة مطبقة، ويعود تلقائياً
 * إلى الأعمدة الأساسية قبل تطبيق migration المرحلة الأولى (توافق الإنتاج).
 */
async function fetchAdminProductRow(supabase: AdminSupabase, productId: string) {
  const full = await supabase
    .from("products")
    .select(ADMIN_PRODUCT_DETAIL_SELECT)
    .eq("id", productId)
    .maybeSingle();

  if (!full.error || !isMissingColumnError(full.error, PRODUCT_SPEC_COLUMNS)) {
    return full;
  }

  return supabase
    .from("products")
    .select(ADMIN_PRODUCT_DETAIL_BASE_SELECT)
    .eq("id", productId)
    .maybeSingle();
}

/** هل أعمدة المواصفات الجديدة مطبقة في قاعدة البيانات المتصلة؟ */
async function hasProductSpecColumns(supabase: AdminSupabase): Promise<boolean> {
  const { error } = await supabase
    .from("products")
    .select("id, model_number", { head: true })
    .limit(1);

  if (!error) {
    return true;
  }

  if (isMissingColumnError(error, ["model_number"])) {
    return false;
  }

  logServerError("admin:products-spec-columns-check", error);
  return false;
}

async function mapProductDetail(
  supabase: AdminSupabase,
  productId: string,
): Promise<AdminItemResult<AdminProductDetail>> {
  const { data: product, error } = await fetchAdminProductRow(supabase, productId);

  if (error) {
    logServerError("admin:products-detail", error);
    return failure("unavailable", "تعذّر تحميل بيانات المنتج حالياً. حاولي مجدداً بعد قليل.");
  }

  if (!product) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  let imagesResult = await supabase
    .from("product_images")
    .select("id, product_id, storage_path, alt_text, color_name, color_hex, sort_order, is_primary, created_at")
    .eq("product_id", productId)
    .order("sort_order", { ascending: true });

  if (
    imagesResult.error &&
    isMissingColumnError(imagesResult.error, ["color_name", "color_hex"])
  ) {
    imagesResult = (await supabase
      .from("product_images")
      .select("id, product_id, storage_path, alt_text, sort_order, is_primary, created_at")
      .eq("product_id", productId)
      .order("sort_order", { ascending: true })) as typeof imagesResult;
  }

  const variantsResult = await supabase
    .from("product_variants")
    .select(
      "id, product_id, size, color_name, color_hex, sku, price_delta, stock_quantity, is_active, created_at, updated_at",
    )
    .eq("product_id", productId)
    .order("created_at", { ascending: true });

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
      colorName: image.color_name ?? null,
      colorHex: image.color_hex ?? null,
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
  const specs = pickProductSpecs(row);

  return {
    ok: true,
    item: {
      id: row.id,
      categoryId: row.category_id,
      slug: row.slug,
      name: row.name,
      subtitle: row.subtitle,
      description: row.description,
      modelNumber: specs.modelNumber,
      fabric: specs.fabric,
      cut: specs.cut,
      sleeve: specs.sleeve,
      tarha: specs.tarha,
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

const ACTIVE_DEPARTMENTS = ["abayas", "daraa"] as const;
const ROOT_CATEGORY_SLUGS = new Set<string>(ACTIVE_DEPARTMENTS);

function isSupportedDepartment(value: string): value is (typeof ACTIVE_DEPARTMENTS)[number] {
  return value === "abayas" || value === "daraa";
}

function isRootCategorySlug(slug: string): boolean {
  return ROOT_CATEGORY_SLUGS.has(slug);
}

export async function listAdminCategories(): Promise<AdminListResult<AdminCategory>> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const runListQuery = (columns: string) =>
    auth.context.supabase
      .from("categories")
      .select(columns)
      .in("department", [...ACTIVE_DEPARTMENTS])
      .order("department", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

  let result = await runListQuery(
    "id, department, slug, name, description, image_path, link_url, is_active, sort_order",
  );

  if (result.error && isMissingColumnError(result.error, ["link_url"])) {
    result = (await runListQuery(
      "id, department, slug, name, description, image_path, is_active, sort_order",
    )) as typeof result;
  }

  if (result.error && isMissingColumnError(result.error, ["image_path"])) {
    result = (await runListQuery(
      "id, department, slug, name, description, is_active, sort_order",
    )) as typeof result;
  }

  const { data, error } = result;

  if (error) {
    logServerError("admin:categories-list", error);
    return failure("unavailable", "تعذّر تحميل التصنيفات حالياً.");
  }

  const items = (
    (data ?? []) as unknown as Array<
      Pick<
        CategoryRow,
        "id" | "department" | "slug" | "name" | "description" | "is_active" | "sort_order"
      > & {
        image_path?: string | null;
        link_url?: string | null;
      }
    >
  ).map((category) => {
    const imagePath = category.image_path ?? null;

    return {
      id: category.id,
      department: category.department,
      slug: category.slug,
      name: category.name,
      description: category.description,
      imagePath,
      imageUrl: imagePath ? getPublicStorageUrl(CATEGORY_IMAGE_BUCKET, imagePath) : null,
      linkUrl: category.link_url ?? null,
      isActive: category.is_active,
      sortOrder: category.sort_order,
    };
  });

  return { ok: true, items };
}

export async function getAdminCategory(idRaw: string): Promise<AdminItemResult<AdminCategory>> {
  const auth = await getAdminContext();
  if (!auth.ok) return auth;
  const id = idRaw.trim().toLowerCase();
  if (!isDatabaseUuid(id)) return failure("not_found", "القسم المطلوب غير موجود.");
  const runGetQuery = (columns: string) =>
    auth.context.supabase
      .from("categories")
      .select(columns)
      .eq("id", id)
      .in("department", [...ACTIVE_DEPARTMENTS])
      .maybeSingle();

  let result = await runGetQuery(
    "id, department, slug, name, description, image_path, link_url, is_active, sort_order",
  );
  if (result.error && isMissingColumnError(result.error, ["link_url"])) {
    result = (await runGetQuery(
      "id, department, slug, name, description, image_path, is_active, sort_order",
    )) as typeof result;
  }
  if (result.error && isMissingColumnError(result.error, ["image_path"])) {
    result = (await runGetQuery(
      "id, department, slug, name, description, is_active, sort_order",
    )) as typeof result;
  }
  const { data, error } = result;
  if (error) {
    logServerError("admin:category-get", error);
    return failure("unavailable", "تعذّر تحميل بيانات القسم حالياً.");
  }
  if (!data) return failure("not_found", "القسم المطلوب غير موجود.");
  const row = data as unknown as CategoryRow & {
    image_path?: string | null;
    link_url?: string | null;
  };
  const imagePath = row.image_path ?? null;
  return {
    ok: true,
    item: {
      id: row.id,
      department: row.department,
      slug: row.slug,
      name: row.name,
      description: row.description,
      imagePath,
      imageUrl: imagePath ? getPublicStorageUrl(CATEGORY_IMAGE_BUCKET, imagePath) : null,
      linkUrl: row.link_url ?? null,
      isActive: row.is_active,
      sortOrder: row.sort_order,
    },
  };
}

function mapCategoryWriteError(
  error: { code?: string | null; message?: string | null } | null,
): AdminActionResultFailure {
  if (isUniqueViolation(error)) {
    return failure("conflict", "الرابط المختصر مستخدم مسبقاً.", {
      slug: "الرابط المختصر مستخدم مسبقاً لقسم آخر.",
    });
  }
  if (error?.code === "23514") {
    return failure("invalid_input", "بعض القيم لا تحقق قيود قاعدة البيانات.");
  }
  if (error?.code === "42501") {
    return failure("forbidden", "لا تملكين صلاحية تنفيذ هذه العملية.");
  }
  return failure("save_failed", "تعذّر حفظ القسم. حاولي مجدداً بعد قليل.");
}

export async function saveAdminCategory(rawInput: unknown): Promise<CategorySaveResult> {
  const auth = await getAdminContext();
  if (!auth.ok) return auth;

  const parsed = parseCategoryWriteInput(rawInput);
  if (!parsed.ok) {
    return {
      ok: false,
      code: "invalid_input",
      message: "راجعي الحقول المحددة ثم أعيدي المحاولة.",
      fieldErrors: parsed.fieldErrors,
    };
  }
  const data = parsed.data;
  const input = isRecord(rawInput) ? (rawInput as Record<string, unknown>) : {};
  const idRaw = typeof input.id === "string" ? input.id.trim().toLowerCase() : "";
  if (idRaw && !isDatabaseUuid(idRaw)) {
    return failure("not_found", "القسم المطلوب غير موجود.");
  }
  const id = isDatabaseUuid(idRaw) ? idRaw : null;

  const { supabase } = auth.context;

  let targetDepartment: (typeof ACTIVE_DEPARTMENTS)[number] = data.department;

  if (id) {
    const { data: existing, error: existingError } = await supabase
      .from("categories")
      .select("id, slug, department")
      .eq("id", id)
      .maybeSingle();
    if (existingError) {
      logServerError("admin:category-existing", existingError);
      return failure("unavailable", "تعذّر التحقق من القسم الحالي.");
    }
    if (!existing || !isSupportedDepartment((existing as { department: string }).department)) {
      return failure("not_found", "القسم المطلوب غير موجود.");
    }
    const row = existing as unknown as CategoryRow;
    if (isRootCategorySlug(row.slug)) {
      return {
        ok: false,
        code: "invalid_input",
        message: "التصنيف الجذري للقسم ثابت ولا يُعدَّل من لوحة الأقسام.",
        fieldErrors: { _form: `التصنيف الجذري "${row.slug}" محمي ولا يمكن تعديله.` },
      };
    }
    targetDepartment = row.department as (typeof ACTIVE_DEPARTMENTS)[number];
  }

  let slugQuery = supabase
    .from("categories")
    .select("id")
    .eq("department", targetDepartment)
    .eq("slug", data.slug)
    .limit(1);
  if (id) slugQuery = slugQuery.neq("id", id);
  const { data: dup, error: dupError } = await slugQuery;
  if (dupError) {
    logServerError("admin:category-slug-check", dupError);
    return failure("unavailable", "تعذّر التحقق من الرابط المختصر حالياً.");
  }
  if (dup && dup.length > 0) {
    return {
      ok: false,
      code: "conflict",
      message: "الرابط المختصر مستخدم مسبقاً.",
      fieldErrors: { slug: "الرابط المختصر مستخدم مسبقاً لقسم آخر." },
    };
  }

  const basePayload = {
    department: targetDepartment,
    slug: data.slug,
    name: data.name,
    description: data.description,
    sort_order: data.sortOrder,
    is_active: data.isActive,
  };
  const payload = {
    ...basePayload,
    link_url: data.linkUrl,
  };

  let categoryId = id;
  let created = false;

  if (id) {
    let { error } = await supabase
      .from("categories")
      .update(payload)
      .eq("id", id)
      .eq("department", targetDepartment);
    if (error && isMissingColumnError(error, ["link_url"])) {
      if (data.linkUrl !== null) {
        return failure(
          "unavailable",
          "تعذّر حفظ وجهة الرابط المخصصة لأن عمود link_url غير مطبَّق على قاعدة البيانات بعد.",
          { linkUrl: "يلزم تطبيق ترحيلة link_url أولاً لحفظ وجهة مخصصة." },
        );
      }
      ({ error } = await supabase
        .from("categories")
        .update(basePayload)
        .eq("id", id)
        .eq("department", targetDepartment));
    }
    if (error) {
      logServerError("admin:category-update", error);
      return mapCategoryWriteError(error);
    }
  } else {
    let { data: inserted, error } = await supabase
      .from("categories")
      .insert(payload)
      .select("id")
      .single();
    if (error && isMissingColumnError(error, ["link_url"])) {
      if (data.linkUrl !== null) {
        return failure(
          "unavailable",
          "تعذّر حفظ وجهة الرابط المخصصة لأن عمود link_url غير مطبَّق على قاعدة البيانات بعد.",
          { linkUrl: "يلزم تطبيق ترحيلة link_url أولاً لحفظ وجهة مخصصة." },
        );
      }
      ({ data: inserted, error } = await supabase
        .from("categories")
        .insert(basePayload)
        .select("id")
        .single());
    }
    if (error || !inserted) {
      logServerError("admin:category-insert", error);
      return mapCategoryWriteError(error);
    }
    categoryId = (inserted as { id: string }).id;
    created = true;
  }

  revalidateCatalogCache();
  return {
    ok: true,
    categoryId: categoryId!,
    slug: data.slug,
    created,
    message: created ? "تم إنشاء القسم بنجاح." : "تم حفظ بيانات القسم بنجاح.",
  };
}

export async function setAdminCategoryActive(
  categoryIdRaw: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  const auth = await getAdminContext();
  if (!auth.ok) return auth;
  const categoryId = categoryIdRaw.trim().toLowerCase();
  if (!isDatabaseUuid(categoryId)) return failure("not_found", "القسم المطلوب غير موجود.");

  const { data: existing, error: existingError } = await auth.context.supabase
    .from("categories")
    .select("id, slug, department, is_active")
    .eq("id", categoryId)
    .maybeSingle();
  if (existingError) {
    logServerError("admin:category-active-check", existingError);
    return failure("unavailable", "تعذّر التحقق من القسم حالياً.");
  }
  if (!existing || !isSupportedDepartment((existing as { department: string }).department)) {
    return failure("not_found", "القسم المطلوب غير موجود.");
  }
  const row = existing as unknown as CategoryRow;
  if (isRootCategorySlug(row.slug) && !isActive) {
    return failure("invalid_input", "لا يمكن إخفاء التصنيف الجذري للقسم.");
  }

  const { error } = await auth.context.supabase
    .from("categories")
    .update({ is_active: isActive })
    .eq("id", categoryId)
    .eq("department", row.department);
  if (error) {
    logServerError("admin:category-active", error);
    if (error.code === "42501") return failure("forbidden", "لا تملكين صلاحية تنفيذ هذه العملية.");
    return failure("save_failed", "تعذّر تحديث حالة القسم.");
  }
  revalidateCatalogCache();
  return { ok: true, message: isActive ? "تم إظهار القسم." : "تم إخفاء القسم." };
}

export async function uploadAdminCategoryImage(
  categoryIdRaw: string,
  input: { bytes: Uint8Array; fileName: string; declaredMimeType?: string },
): Promise<AdminActionResult & { imageUrl?: string | null; imagePath?: string | null }> {
  const auth = await getAdminContext();
  if (!auth.ok) return auth;
  const categoryId = categoryIdRaw.trim().toLowerCase();
  if (!isDatabaseUuid(categoryId)) return failure("not_found", "القسم المطلوب غير موجود.");

  const { data: existing, error: existingError } = await auth.context.supabase
    .from("categories")
    .select("id, department, slug, image_path")
    .eq("id", categoryId)
    .maybeSingle();
  if (existingError) {
    logServerError("admin:category-image-check", existingError);
    return failure("unavailable", "تعذّر التحقق من القسم حالياً.");
  }
  if (!existing || !isSupportedDepartment((existing as { department: string }).department)) {
    return failure("not_found", "القسم المطلوب غير موجود.");
  }
  const existingRow = existing as unknown as CategoryRow;
  if (isRootCategorySlug(existingRow.slug)) {
    return failure("invalid_input", "التصنيف الجذري للقسم ثابت ولا تُعدَّل صورته من هنا.");
  }

  const validation = validateProductImageFile(input);
  if (!validation.ok) {
    return failure("invalid_file", validation.message);
  }

  const fileId = randomUUID();
  const storagePath = buildCategoryImageStoragePath(categoryId, validation.extension, fileId);
  if (!storagePath) {
    return failure("invalid_input", "تعذّر إنشاء مسار صورة القسم.");
  }

  const { error: uploadError } = await auth.context.supabase.storage
    .from(CATEGORY_IMAGE_BUCKET)
    .upload(storagePath, input.bytes, {
      contentType: validation.mimeType,
      upsert: false,
      cacheControl: "31536000",
    });
  if (uploadError) {
    logServerError("admin:category-image-upload", uploadError);
    return failure("storage_error", "تعذّر رفع صورة القسم. حاولي مجدداً.");
  }

  const { error: updateError } = await auth.context.supabase
    .from("categories")
    .update({ image_path: storagePath })
    .eq("id", categoryId)
    .eq("department", existingRow.department);
  if (updateError) {
    logServerError("admin:category-image-save", updateError);
    await auth.context.supabase.storage.from(CATEGORY_IMAGE_BUCKET).remove([storagePath]);
    return failure("save_failed", "رُفعت الصورة لكن تعذّر حفظها على القسم. حاولي مجدداً.");
  }

  const oldPath = (existing as unknown as CategoryRow).image_path;
  if (oldPath && oldPath !== storagePath && isOwnedCategoryImagePath(categoryId, oldPath)) {
    const { error: removeError } = await auth.context.supabase.storage
      .from(CATEGORY_IMAGE_BUCKET)
      .remove([oldPath]);
    if (removeError) {
      logServerError("admin:category-image-remove-old", removeError);
      revalidateCatalogCache();
      return {
        ok: true,
        message: "تم تحديث صورة القسم.",
        warning: "تم حفظ الصورة الجديدة لكن تعذّر حذف الصورة القديمة من التخزين.",
        imagePath: storagePath,
        imageUrl: getPublicStorageUrl(CATEGORY_IMAGE_BUCKET, storagePath),
      };
    }
  }

  revalidateCatalogCache();
  return {
    ok: true,
    message: "تم تحديث صورة القسم بنجاح.",
    imagePath: storagePath,
    imageUrl: getPublicStorageUrl(CATEGORY_IMAGE_BUCKET, storagePath),
  };
}

export async function deleteAdminCategoryImage(categoryIdRaw: string): Promise<AdminActionResult> {
  const auth = await getAdminContext();
  if (!auth.ok) return auth;
  const categoryId = categoryIdRaw.trim().toLowerCase();
  if (!isDatabaseUuid(categoryId)) return failure("not_found", "القسم المطلوب غير موجود.");

  const { data: existing, error: existingError } = await auth.context.supabase
    .from("categories")
    .select("id, department, slug, image_path")
    .eq("id", categoryId)
    .maybeSingle();
  if (existingError) {
    logServerError("admin:category-image-delete-check", existingError);
    return failure("unavailable", "تعذّر التحقق من القسم حالياً.");
  }
  if (!existing || !isSupportedDepartment((existing as { department: string }).department)) {
    return failure("not_found", "القسم المطلوب غير موجود.");
  }
  const row = existing as unknown as CategoryRow;
  if (isRootCategorySlug(row.slug)) {
    return failure("invalid_input", "التصنيف الجذري للقسم ثابت ولا تُعدَّل صورته من هنا.");
  }
  if (!row.image_path) {
    return { ok: true, message: "لا توجد صورة للقسم." };
  }
  if (!isOwnedCategoryImagePath(categoryId, row.image_path)) {
    return failure("invalid_input", "مسار صورة القسم غير صالح.");
  }

  const { error: updateError } = await auth.context.supabase
    .from("categories")
    .update({ image_path: null })
    .eq("id", categoryId)
    .eq("department", row.department);
  if (updateError) {
    logServerError("admin:category-image-clear", updateError);
    return failure("save_failed", "تعذّر إزالة صورة القسم.");
  }

  const { error: removeError } = await auth.context.supabase.storage
    .from(CATEGORY_IMAGE_BUCKET)
    .remove([row.image_path]);
  if (removeError) {
    logServerError("admin:category-image-remove", removeError);
    revalidateCatalogCache();
    return {
      ok: true,
      message: "تم إزالة صورة القسم.",
      warning: "أُزيل مرجع الصورة لكن تعذّر حذف الملف من التخزين.",
    };
  }

  revalidateCatalogCache();
  return { ok: true, message: "تم حذف صورة القسم." };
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
    .limit(500);

  const search = filters.query.trim();

  if (search) {
    query = query.ilike("name", `%${search}%`);
  }

  if (filters.categoryId && isDatabaseUuid(filters.categoryId)) {
    query = query.eq("category_id", filters.categoryId);
  }

  if (filters.department === "abayas" || filters.department === "daraa") {
    query = query.eq("categories.department", filters.department);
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
    .in("department", [...ACTIVE_DEPARTMENTS])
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

  const hasSpecValues = Boolean(
    data.modelNumber || data.fabric || data.cut || data.sleeve || data.tarha,
  );
  const specColumnsAvailable = await hasProductSpecColumns(supabase);

  if (!specColumnsAvailable && hasSpecValues) {
    return failure(
      "schema_pending",
      "حقول المواصفات الجديدة غير متاحة في قاعدة البيانات بعد. طبّقي migration المرحلة الأولى أولاً ثم أعيدي المحاولة.",
      {
        modelNumber: "أعمدة المواصفات تحتاج تطبيق migration المرحلة الأولى أولاً.",
      },
    );
  }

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
    ...(specColumnsAvailable
      ? {
          model_number: data.modelNumber,
          fabric: data.fabric,
          cut: data.cut,
          sleeve: data.sleeve,
          tarha: data.tarha,
        }
      : {}),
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

export async function quickUpdateAdminProduct(
  rawInput: unknown,
): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  if (!isRecord(rawInput)) {
    return failure("invalid_input", "بيانات التعديل السريع غير صالحة.");
  }

  const productId = typeof rawInput.id === "string" ? rawInput.id.trim().toLowerCase() : "";
  if (!isDatabaseUuid(productId)) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const name = typeof rawInput.name === "string" ? rawInput.name.trim() : "";
  if (!name || name.length > 120) {
    return failure("invalid_input", "اسم المنتج مطلوب وألا يتجاوز 120 حرفاً.", {
      name: "اسم المنتج مطلوب وألا يتجاوز 120 حرفاً.",
    });
  }

  const categoryId =
    typeof rawInput.categoryId === "string" ? rawInput.categoryId.trim().toLowerCase() : "";
  if (!isDatabaseUuid(categoryId)) {
    return failure("invalid_input", "اختاري تصنيفاً صالحاً.", {
      categoryId: "اختاري تصنيفاً صالحاً.",
    });
  }

  const priceNum = Number(String(rawInput.price ?? "").trim());
  if (!Number.isInteger(priceNum) || priceNum < 0 || priceNum > 99_999_999) {
    return failure("invalid_input", "أدخلي سعراً صحيحاً غير سالب.", {
      price: "أدخلي سعراً صحيحاً غير سالب.",
    });
  }

  const compareRaw = String(rawInput.compareAtPrice ?? "").trim();
  let compareAtPrice: number | null = null;
  if (compareRaw !== "") {
    const compareNum = Number(compareRaw);
    if (!Number.isInteger(compareNum) || compareNum <= priceNum || compareNum > 99_999_999) {
      return failure("invalid_input", "السعر السابق يجب أن يكون أكبر من السعر الحالي.", {
        compareAtPrice: "السعر السابق يجب أن يكون أكبر من السعر الحالي.",
      });
    }
    compareAtPrice = compareNum;
  }

  const stockNum = Number(String(rawInput.stockQuantity ?? "").trim());
  if (!Number.isInteger(stockNum) || stockNum < 0 || stockNum > 999_999) {
    return failure("invalid_input", "كمية المخزون يجب أن تكون عدداً صحيحاً غير سالب.", {
      stockQuantity: "كمية المخزون غير صالحة.",
    });
  }

  const sortRaw = String(rawInput.sortOrder ?? "0").trim();
  const sortOrder = sortRaw === "" ? 0 : Number(sortRaw);
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 999_999) {
    return failure("invalid_input", "ترتيب الظهور غير صالح.", {
      sortOrder: "ترتيب الظهور يجب أن يكون عدداً صحيحاً غير سالب.",
    });
  }

  const isPublished = rawInput.isPublished === true;
  const { supabase } = auth.context;

  const [{ data: category, error: categoryError }, { data: existing, error: existingError }] =
    await Promise.all([
      supabase
        .from("categories")
        .select("id")
        .eq("id", categoryId)
        .in("department", [...ACTIVE_DEPARTMENTS])
        .maybeSingle(),
      supabase
        .from("products")
        .select("id, slug, published_at")
        .eq("id", productId)
        .maybeSingle(),
    ]);

  if (categoryError || existingError) {
    logServerError("admin:quick-update-check", categoryError ?? existingError);
    return failure("unavailable", "تعذّر التحقق من بيانات المنتج حالياً.");
  }

  if (!category) {
    return failure("invalid_input", "التصنيف المحدد غير موجود.", {
      categoryId: "التصنيف المحدد غير موجود.",
    });
  }

  if (!existing) {
    return failure("not_found", "المنتج المطلوب غير موجود.");
  }

  const { error: updateError } = await supabase
    .from("products")
    .update({
      name,
      category_id: categoryId,
      price: priceNum,
      compare_at_price: compareAtPrice,
      stock_quantity: stockNum,
      sort_order: sortOrder,
      is_published: isPublished,
      published_at: isPublished ? (existing.published_at ?? new Date().toISOString()) : null,
    })
    .eq("id", productId);

  if (updateError) {
    logServerError("admin:quick-update-save", updateError);
    return mapProductWriteError(updateError);
  }

  revalidateCatalogCache([existing.slug]);
  return { ok: true, message: "تم حفظ التعديلات السريعة بنجاح." };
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
  readonly colorName?: string | null;
  readonly colorHex?: string | null;
};

const IMAGE_COLOR_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

function normalizeImageColor(input: {
  readonly colorName?: string | null;
  readonly colorHex?: string | null;
}): { readonly colorName: string | null; readonly colorHex: string | null } {
  const name = typeof input.colorName === "string" ? input.colorName.trim().slice(0, 40) : "";
  const rawHex = typeof input.colorHex === "string" ? input.colorHex.trim() : "";
  const hex = name && IMAGE_COLOR_HEX_PATTERN.test(rawHex) ? rawHex.toLowerCase() : null;
  return {
    colorName: name || null,
    colorHex: hex,
  };
}

export async function updateAdminProductImageColor(
  productIdRaw: string,
  imageIdRaw: string,
  colorInput: { readonly colorName?: string | null; readonly colorHex?: string | null },
): Promise<AdminActionResult & { colorName?: string | null; colorHex?: string | null }> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const productId = productIdRaw.trim().toLowerCase();
  const imageId = imageIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(productId) || !isDatabaseUuid(imageId)) {
    return failure("not_found", "الصورة المطلوبة غير موجودة.");
  }

  const normalized = normalizeImageColor(colorInput);
  const { supabase } = auth.context;

  const { error } = await supabase
    .from("product_images")
    .update({
      color_name: normalized.colorName,
      color_hex: normalized.colorHex,
    })
    .eq("id", imageId)
    .eq("product_id", productId);

  if (error) {
    if (isMissingColumnError(error, ["color_name", "color_hex"])) {
      return failure(
        "unavailable",
        "يلزم تطبيق ترحيلة ألوان الصور على قاعدة البيانات أولاً.",
      );
    }
    logServerError("admin:product-image-color", error);
    return failure("save_failed", "تعذّر حفظ لون الصورة. حاولي مجدداً.");
  }

  revalidateCatalogCache([await fetchProductSlug(supabase, productId)]);

  return {
    ok: true,
    colorName: normalized.colorName,
    colorHex: normalized.colorHex,
    message: normalized.colorName
      ? `تم ربط الصورة باللون «${normalized.colorName}».`
      : "تمت إزالة ربط اللون عن الصورة.",
  };
}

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
  const imageColor = normalizeImageColor({
    colorName: input.colorName,
    colorHex: input.colorHex,
  });

  const baseInsert = {
    product_id: productId,
    storage_path: storagePath,
    alt_text: product.name.slice(0, 160),
    sort_order: nextSortOrder,
    is_primary: makePrimary,
  };

  let insertResult = await supabase
    .from("product_images")
    .insert({
      ...baseInsert,
      color_name: imageColor.colorName,
      color_hex: imageColor.colorHex,
    })
    .select("id, product_id, storage_path, alt_text, color_name, color_hex, sort_order, is_primary")
    .single();

  if (
    insertResult.error &&
    isMissingColumnError(insertResult.error, ["color_name", "color_hex"])
  ) {
    insertResult = (await supabase
      .from("product_images")
      .insert(baseInsert)
      .select("id, product_id, storage_path, alt_text, sort_order, is_primary")
      .single()) as typeof insertResult;
  }

  const { data: inserted, error: insertError } = insertResult;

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
      colorName: imageRow.color_name ?? null,
      colorHex: imageRow.color_hex ?? null,
      sortOrder: imageRow.sort_order,
      isPrimary: imageRow.is_primary,
    },
  };
}
