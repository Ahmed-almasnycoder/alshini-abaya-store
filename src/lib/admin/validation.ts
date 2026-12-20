import type { NormalizedProductInput, NormalizedProductVariant, ProductWriteInput } from "./types";

/**
 * تحقق نموذج المنتج — وحدة نقية تُستخدم على العميل لإرشاد المستخدم
 * وعلى الخادم كمرجع وحيد قبل الحفظ. لا تُستخدم أي قيم من العميل دون المرور بها.
 */

export const PRODUCT_BADGE_VALUES = ["new", "bestseller", "sale", "exclusive"] as const;

export const PRODUCT_BADGE_LABELS: Record<(typeof PRODUCT_BADGE_VALUES)[number], string> = {
  new: "جديد",
  bestseller: "الأكثر مبيعاً",
  sale: "خصم",
  exclusive: "حصري",
};

export const PRODUCT_LIMITS = {
  name: 120,
  slug: 80,
  subtitle: 160,
  description: 4000,
  sku: 64,
  variantAttribute: 40,
  priceMax: 99_999_999,
  stockMax: 999_999,
  sortOrderMax: 999_999,
  variantsMax: 50,
} as const;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_ANY_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SKU_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const COLOR_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/** يتحقق من معرّف صف من قاعدة البيانات (يقبل UUID بأي إصدار) دون قيود إصدار UUID. */
export function isDatabaseUuid(value: string): boolean {
  return UUID_ANY_PATTERN.test(value);
}

/** تنظيف نص البحث من محارف PostgREST/ILIKE الحساسة. */
export function sanitizeProductSearchQuery(value: string | undefined): string {
  if (!value) {
    return "";
  }

  return value
    .replace(/[%_,()"'\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

export function parseAdminProductFilters(params: Record<string, string | string[] | undefined>): {
  readonly query: string;
  readonly categoryId: string;
  readonly status: "all" | "published" | "draft";
} {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const query = sanitizeProductSearchQuery(first(params.q));
  const rawCategory = (first(params.category) ?? "").trim();
  const categoryId = isDatabaseUuid(rawCategory) ? rawCategory : "";
  const rawStatus = first(params.status);
  const status = rawStatus === "published" || rawStatus === "draft" ? rawStatus : "all";

  return { query, categoryId, status };
}

export type ProductValidationResult =
  | { readonly ok: true; readonly data: NormalizedProductInput }
  | { readonly ok: false; readonly fieldErrors: Readonly<Record<string, string>> };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function trimmedString(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  return "";
}

type IntegerOptions = { readonly min: number; readonly max: number };

function parseStrictInteger(value: unknown, { min, max }: IntegerOptions): number | null {
  if (typeof value === "number") {
    if (!Number.isInteger(value) || value < min || value > max) {
      return null;
    }

    return value;
  }

  if (typeof value !== "string") {
    return null;
  }

  const text = value.trim();

  if (!/^\d+$/.test(text)) {
    return null;
  }

  const parsed = Number(text);

  if (!Number.isSafeInteger(parsed) || parsed < min || parsed > max) {
    return null;
  }

  return parsed;
}

function isEmpty(value: unknown): boolean {
  return (
    value === undefined || value === null || (typeof value === "string" && value.trim() === "")
  );
}

function parseVariantSku(raw: unknown): { readonly value: string | null; readonly error?: string } {
  const sku = trimmedString(raw).toUpperCase();

  if (!sku) {
    return { value: null };
  }

  if (sku.length > PRODUCT_LIMITS.sku || !SKU_PATTERN.test(sku)) {
    return {
      value: null,
      error: "رمز SKU يقبل الأحرف اللاتينية والأرقام والرموز . _ - فقط.",
    };
  }

  return { value: sku };
}

/**
 * يتحقق من مدخلات نموذج المنتج ويعيد قيماً مطبّعة جاهزة للحفظ.
 * أي حقل غير صالح يُعيد خطأً مرتبطاً باسم الحقل (بما في ذلك صفوف المتغيرات).
 */
export function parseProductWriteInput(raw: unknown): ProductValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, fieldErrors: { _form: "بيانات المنتج غير صالحة." } };
  }

  // نقرأ فقط الحقول المعروفة؛ ما يرسله العميل من حقول إضافية (مثل rating أو reviews) يُتجاهل.
  const input = raw as Partial<Record<keyof ProductWriteInput, unknown>>;
  const fieldErrors: Record<string, string> = {};

  const name = trimmedString(input.name);

  if (!name) {
    fieldErrors.name = "اسم المنتج مطلوب.";
  } else if (name.length > PRODUCT_LIMITS.name) {
    fieldErrors.name = `اسم المنتج يجب ألا يتجاوز ${PRODUCT_LIMITS.name} حرفاً.`;
  }

  const rawSlug = trimmedString(input.slug).toLowerCase();
  let slug: string | null = null;

  if (rawSlug) {
    if (rawSlug.length > PRODUCT_LIMITS.slug) {
      fieldErrors.slug = `الرابط المختصر يجب ألا يتجاوز ${PRODUCT_LIMITS.slug} حرفاً.`;
    } else if (!SLUG_PATTERN.test(rawSlug)) {
      fieldErrors.slug = "الرابط المختصر يقبل الأحرف اللاتينية الصغيرة والأرقام والشرطات فقط.";
    } else {
      slug = rawSlug;
    }
  }

  const subtitle = trimmedString(input.subtitle);
  if (subtitle.length > PRODUCT_LIMITS.subtitle) {
    fieldErrors.subtitle = `الوصف المختصر يجب ألا يتجاوز ${PRODUCT_LIMITS.subtitle} حرفاً.`;
  }

  const description = trimmedString(input.description);
  if (description.length > PRODUCT_LIMITS.description) {
    fieldErrors.description = `الوصف يجب ألا يتجاوز ${PRODUCT_LIMITS.description} حرفاً.`;
  }

  const categoryId = trimmedString(input.categoryId);
  if (!categoryId) {
    fieldErrors.categoryId = "اختر تصنيف المنتج.";
  } else if (!isDatabaseUuid(categoryId)) {
    fieldErrors.categoryId = "التصنيف المحدد غير صالح.";
  }

  let price: number | null = null;
  if (isEmpty(input.price)) {
    fieldErrors.price = "السعر مطلوب.";
  } else {
    price = parseStrictInteger(input.price, { min: 0, max: PRODUCT_LIMITS.priceMax });
    if (price === null) {
      fieldErrors.price = "أدخل السعر رقماً صحيحاً بالريال اليمني (بدون كسور).";
    }
  }

  let compareAtPrice: number | null = null;
  if (!isEmpty(input.compareAtPrice)) {
    compareAtPrice = parseStrictInteger(input.compareAtPrice, {
      min: 0,
      max: PRODUCT_LIMITS.priceMax,
    });

    if (compareAtPrice === null) {
      fieldErrors.compareAtPrice = "أدخل السعر السابق رقماً صحيحاً بالريال اليمني.";
    } else if (price !== null && compareAtPrice <= price) {
      fieldErrors.compareAtPrice = "يجب أن يكون السعر السابق أكبر من السعر الحالي.";
    }
  }

  const rawBadge = trimmedString(input.badge);
  let badge: NormalizedProductInput["badge"] = null;
  if (rawBadge) {
    if ((PRODUCT_BADGE_VALUES as readonly string[]).includes(rawBadge)) {
      badge = rawBadge as NonNullable<NormalizedProductInput["badge"]>;
    } else {
      fieldErrors.badge = "الشارة المحددة غير صالحة.";
    }
  }

  let stockQuantity: number | null = null;
  if (isEmpty(input.stockQuantity)) {
    fieldErrors.stockQuantity = "كمية المخزون مطلوبة.";
  } else {
    stockQuantity = parseStrictInteger(input.stockQuantity, {
      min: 0,
      max: PRODUCT_LIMITS.stockMax,
    });
    if (stockQuantity === null) {
      fieldErrors.stockQuantity = "كمية المخزون يجب أن تكون رقماً صحيحاً غير سالب.";
    }
  }

  const productSku = parseVariantSku(input.sku);
  if (productSku.error) {
    fieldErrors.sku = productSku.error;
  }

  let sortOrder = 0;
  if (!isEmpty(input.sortOrder)) {
    const parsedSortOrder = parseStrictInteger(input.sortOrder, {
      min: 0,
      max: PRODUCT_LIMITS.sortOrderMax,
    });
    if (parsedSortOrder === null) {
      fieldErrors.sortOrder = "ترتيب الظهور يجب أن يكون رقماً صحيحاً من 0 إلى 999999.";
    } else {
      sortOrder = parsedSortOrder;
    }
  }

  const variants: NormalizedProductVariant[] = [];
  const rawVariants = input.variants;

  if (rawVariants !== undefined && !Array.isArray(rawVariants)) {
    fieldErrors.variants = "قائمة المقاسات والألوان غير صالحة.";
  } else if (Array.isArray(rawVariants)) {
    if (rawVariants.length > PRODUCT_LIMITS.variantsMax) {
      fieldErrors.variants = `لا يمكن إضافة أكثر من ${PRODUCT_LIMITS.variantsMax} متغيراً للمنتج.`;
    }

    const seenCombinations = new Set<string>();
    const seenSkus = new Set<string>();

    rawVariants.slice(0, PRODUCT_LIMITS.variantsMax).forEach((rawVariant, index) => {
      if (!isRecord(rawVariant)) {
        fieldErrors[`variants.${index}.size`] = "صف المتغير غير صالح.";
        return;
      }

      const size = trimmedString(rawVariant.size);
      const colorName = trimmedString(rawVariant.colorName);
      const rawColorHex = trimmedString(rawVariant.colorHex).toLowerCase();
      let valid = true;

      if (!size && !colorName) {
        fieldErrors[`variants.${index}.size`] = "حدد المقاس أو اللون على الأقل.";
        valid = false;
      }

      if (size.length > PRODUCT_LIMITS.variantAttribute) {
        fieldErrors[`variants.${index}.size`] = "المقاس أطول من المسموح.";
        valid = false;
      }

      if (colorName.length > PRODUCT_LIMITS.variantAttribute) {
        fieldErrors[`variants.${index}.colorName`] = "اسم اللون أطول من المسموح.";
        valid = false;
      }

      let colorHex: string | null = null;
      if (rawColorHex) {
        if (!COLOR_HEX_PATTERN.test(rawColorHex)) {
          fieldErrors[`variants.${index}.colorHex`] = "كود اللون يجب أن يكون بصيغة #RRGGBB.";
          valid = false;
        } else if (!colorName) {
          fieldErrors[`variants.${index}.colorName`] = "أدخل اسم اللون مع كود اللون.";
          valid = false;
        } else {
          colorHex = rawColorHex;
        }
      }

      const priceDelta = isEmpty(rawVariant.priceDelta)
        ? 0
        : parseStrictInteger(rawVariant.priceDelta, { min: 0, max: PRODUCT_LIMITS.priceMax });

      if (priceDelta === null) {
        fieldErrors[`variants.${index}.priceDelta`] = "فرق السعر يجب أن يكون رقماً صحيحاً غير سالب.";
        valid = false;
      }

      const variantStock = isEmpty(rawVariant.stockQuantity)
        ? 0
        : parseStrictInteger(rawVariant.stockQuantity, { min: 0, max: PRODUCT_LIMITS.stockMax });

      if (variantStock === null) {
        fieldErrors[`variants.${index}.stockQuantity`] =
          "مخزون المتغير يجب أن يكون رقماً صحيحاً غير سالب.";
        valid = false;
      }

      const variantSku = parseVariantSku(rawVariant.sku);
      if (variantSku.error) {
        fieldErrors[`variants.${index}.sku`] = variantSku.error;
        valid = false;
      } else if (variantSku.value) {
        if (seenSkus.has(variantSku.value)) {
          fieldErrors[`variants.${index}.sku`] = "رمز SKU مكرر في صف آخر.";
          valid = false;
        } else {
          seenSkus.add(variantSku.value);
        }
      }

      const combinationKey = `${size.toLowerCase()}|${colorName.toLowerCase()}`;
      if (size || colorName) {
        if (seenCombinations.has(combinationKey)) {
          fieldErrors[`variants.${index}.size`] = "هذا المقاس/اللون مكرر في صف آخر.";
          valid = false;
        } else {
          seenCombinations.add(combinationKey);
        }
      }

      if (!valid || priceDelta === null || variantStock === null) {
        return;
      }

      variants.push({
        size: size || null,
        colorName: colorName || null,
        colorHex,
        sku: variantSku.value,
        priceDelta,
        stockQuantity: variantStock,
        isActive: rawVariant.isActive !== false,
      });
    });
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    data: {
      name,
      slug,
      subtitle: subtitle || null,
      description: description || null,
      categoryId,
      price: price as number,
      compareAtPrice,
      badge,
      stockQuantity: stockQuantity as number,
      sku: productSku.value,
      sortOrder,
      isFeatured: input.isFeatured === true,
      isPublished: input.isPublished === true,
      variants,
    },
  };
}

/** يحوّل اسم المنتج إلى جزء slug لاتيني آمن؛ يعيد نصاً فارغاً إن كان الاسم عربياً بالكامل. */
export function slugifyProductName(name: string): string {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");

  return SLUG_PATTERN.test(slug) ? slug : "";
}

/** القيم المسموحة لفلترة حالة النشر في لوحة الإدارة. */
export const ADMIN_PRODUCT_STATUS_VALUES = ["all", "published", "draft"] as const;
