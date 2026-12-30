import { z } from "zod";

import {
  CATEGORY_LINK_URL_MAX_LENGTH,
  isSafeCategoryLinkUrl,
} from "../catalog/category-link.ts";
import type {
  AdminOrderFilters,
  NormalizedCategoryInput,
  NormalizedManualOrderInput,
  NormalizedManualOrderItem,
  NormalizedProductInput,
  NormalizedProductVariant,
  ProductWriteInput,
} from "./types";

/**
 * تحقق نموذج المنتج — وحدة نقية تُستخدم على العميل لإرشاد المستخدم
 * وعلى الخادم كمرجع وحيد قبل الحفظ. لا تُستخدم أي قيم من العميل دون المرور بها.
 *
 * الحقول الأساسية والمواصفات الجديدة تتحقق عبر Zod، بينما تُحلَّل صفوف
 * المقاسات/الألوان يدوياً لأنها تحتوي قواعد تكرار ورسائل أخطاء لكل صف.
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
  modelNumber: 60,
  fabric: 80,
  cut: 80,
  sleeve: 80,
  tarha: 120,
  sku: 64,
  variantAttribute: 40,
  priceMax: 99_999_999,
  stockMax: 999_999,
  sortOrderMax: 999_999,
  variantsMax: 50,
} as const;

export const CATEGORY_LIMITS = {
  name: 80,
  slug: 60,
  description: 300,
  linkUrl: CATEGORY_LINK_URL_MAX_LENGTH,
  sortOrderMax: 999_999,
} as const;

export const MANUAL_ORDER_LIMITS = {
  customerName: 120,
  customerPhone: 30,
  customerEmail: 180,
  shippingAddress: 500,
  city: 80,
  notes: 500,
  itemsMax: 50,
  lineQuantityMax: 99,
} as const;

// قائمة حالات محلية لتفادي اعتماد وقت التشغيل بين وحدات TS في اختبارات Node.
const ORDER_STATUS_VALUES_LOCAL = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;
const PAYMENT_METHOD_VALUES = ["cod", "bank_transfer"] as const;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

/** تنظيف نص بحث الطلبات من محارف PostgREST/ILIKE الحساسة قبل استخدامه في `.or()`. */
export function sanitizeOrderSearchQuery(value: string | undefined): string {
  if (!value) {
    return "";
  }

  return value
    .replace(/[%_,()"'\\*.:]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

export function parseAdminOrderFilters(
  params: Record<string, string | string[] | undefined>,
): AdminOrderFilters {
  const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const query = sanitizeOrderSearchQuery(first(params.q));
  const rawStatus = first(params.status);
  const status = (ORDER_STATUS_VALUES_LOCAL as readonly string[]).includes(rawStatus ?? "")
    ? (rawStatus as AdminOrderFilters["status"])
    : "all";
  const rawSource = first(params.source);
  const orderSource = rawSource === "online" || rawSource === "manual" ? rawSource : "all";

  return { query, status, orderSource };
}

/**
 * يتحقق من مدخلات إنشاء الطلب اليدوي ويطبّعها. الأسعار والإجماليات لا تُقبل من العميل
 * إطلاقاً؛ تُحسب داخل دالة قاعدة البيانات الذرية من products/product_variants.
 */
export function parseManualOrderInput(raw: unknown): ManualOrderValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, fieldErrors: { _form: "بيانات الطلب غير صالحة." } };
  }

  const fieldErrors: Record<string, string> = {};

  const customerName = trimmedString(raw.customerName);
  if (!customerName) {
    fieldErrors.customerName = "اسم العميل مطلوب.";
  } else if (customerName.length > MANUAL_ORDER_LIMITS.customerName) {
    fieldErrors.customerName = `اسم العميل يجب ألا يتجاوز ${MANUAL_ORDER_LIMITS.customerName} حرفاً.`;
  }

  const customerPhone = trimmedString(raw.customerPhone);
  if (!customerPhone) {
    fieldErrors.customerPhone = "رقم الهاتف مطلوب.";
  } else if (customerPhone.length > MANUAL_ORDER_LIMITS.customerPhone) {
    fieldErrors.customerPhone = `رقم الهاتف يجب ألا يتجاوز ${MANUAL_ORDER_LIMITS.customerPhone} خانة.`;
  }

  const customerEmail = trimmedString(raw.customerEmail);
  if (customerEmail.length > MANUAL_ORDER_LIMITS.customerEmail) {
    fieldErrors.customerEmail = `البريد الإلكتروني يجب ألا يتجاوز ${MANUAL_ORDER_LIMITS.customerEmail} حرفاً.`;
  } else if (customerEmail && !EMAIL_PATTERN.test(customerEmail)) {
    fieldErrors.customerEmail = "صيغة البريد الإلكتروني غير صحيحة.";
  }

  const shippingAddress = trimmedString(raw.shippingAddress);
  if (!shippingAddress) {
    fieldErrors.shippingAddress = "عنوان التوصيل مطلوب.";
  } else if (shippingAddress.length > MANUAL_ORDER_LIMITS.shippingAddress) {
    fieldErrors.shippingAddress = `عنوان التوصيل يجب ألا يتجاوز ${MANUAL_ORDER_LIMITS.shippingAddress} حرفاً.`;
  }

  const city = trimmedString(raw.city);
  if (city.length > MANUAL_ORDER_LIMITS.city) {
    fieldErrors.city = `المدينة يجب ألا تتجاوز ${MANUAL_ORDER_LIMITS.city} حرفاً.`;
  }

  const notes = trimmedString(raw.notes);
  if (notes.length > MANUAL_ORDER_LIMITS.notes) {
    fieldErrors.notes = `الملاحظات يجب ألا تتجاوز ${MANUAL_ORDER_LIMITS.notes} حرفاً.`;
  }

  const paymentMethod = trimmedString(raw.paymentMethod);
  if (!(PAYMENT_METHOD_VALUES as readonly string[]).includes(paymentMethod)) {
    fieldErrors.paymentMethod = "اختاري طريقة دفع صالحة.";
  }

  const items: NormalizedManualOrderItem[] = [];
  const rawItems = raw.items;

  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    fieldErrors.items = "أضيفي منتجاً واحداً على الأقل للطلب.";
  } else if (rawItems.length > MANUAL_ORDER_LIMITS.itemsMax) {
    fieldErrors.items = `لا يمكن إضافة أكثر من ${MANUAL_ORDER_LIMITS.itemsMax} بنداً للطلب.`;
  } else {
    rawItems.forEach((rawItem, index) => {
      if (!isRecord(rawItem)) {
        fieldErrors[`items.${index}.productId`] = "بند الطلب غير صالح.";
        return;
      }

      const productId = trimmedString(rawItem.productId).toLowerCase();
      let valid = true;

      if (!productId) {
        fieldErrors[`items.${index}.productId`] = "اختاري المنتج لهذا البند.";
        valid = false;
      } else if (!isDatabaseUuid(productId)) {
        fieldErrors[`items.${index}.productId`] = "معرّف المنتج غير صالح.";
        valid = false;
      }

      const rawVariantId = rawItem.variantId;
      let variantId: string | null = null;

      if (!isEmpty(rawVariantId)) {
        const normalizedVariantId = trimmedString(rawVariantId).toLowerCase();
        if (!isDatabaseUuid(normalizedVariantId)) {
          fieldErrors[`items.${index}.variantId`] = "معرّف الخيار غير صالح.";
          valid = false;
        } else {
          variantId = normalizedVariantId;
        }
      }

      const quantity = isEmpty(rawItem.quantity)
        ? null
        : parseStrictInteger(rawItem.quantity, {
            min: 1,
            max: MANUAL_ORDER_LIMITS.lineQuantityMax,
          });

      if (quantity === null) {
        fieldErrors[`items.${index}.quantity`] =
          `الكمية يجب أن تكون عدداً صحيحاً بين 1 و ${MANUAL_ORDER_LIMITS.lineQuantityMax}.`;
        valid = false;
      }

      if (!valid || quantity === null) {
        return;
      }

      items.push({ productId, variantId, quantity });
    });
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, fieldErrors };
  }

  return {
    ok: true,
    data: {
      customerName,
      customerPhone,
      customerEmail: customerEmail || null,
      shippingAddress,
      city: city || null,
      notes: notes || null,
      paymentMethod: paymentMethod as NormalizedManualOrderInput["paymentMethod"],
      items,
    },
  };
}

export type ProductValidationResult =
  | { readonly ok: true; readonly data: NormalizedProductInput }
  | { readonly ok: false; readonly fieldErrors: Readonly<Record<string, string>> };

export type CategoryValidationResult =
  | { readonly ok: true; readonly data: NormalizedCategoryInput }
  | { readonly ok: false; readonly fieldErrors: Readonly<Record<string, string>> };

export type ManualOrderValidationResult =
  | { readonly ok: true; readonly data: NormalizedManualOrderInput }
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

// ---------- مخططات Zod للحقول الأساسية والمواصفات ----------

const nameField = z.preprocess(
  (value) => trimmedString(value),
  z
    .string()
    .min(1, "اسم المنتج مطلوب.")
    .max(PRODUCT_LIMITS.name, `اسم المنتج يجب ألا يتجاوز ${PRODUCT_LIMITS.name} حرفاً.`),
);

const slugField = z.preprocess(
  (value) => trimmedString(value).toLowerCase(),
  z
    .string()
    .superRefine((value, ctx) => {
      if (!value) {
        return;
      }

      if (value.length > PRODUCT_LIMITS.slug) {
        ctx.addIssue({
          code: "custom",
          message: `الرابط المختصر يجب ألا يتجاوز ${PRODUCT_LIMITS.slug} حرفاً.`,
        });
      } else if (!SLUG_PATTERN.test(value)) {
        ctx.addIssue({
          code: "custom",
          message: "الرابط المختصر يقبل الأحرف اللاتينية الصغيرة والأرقام والشرطات فقط.",
        });
      }
    })
    .transform((value) => (value ? value : null)),
);

function optionalTextField(maxLength: number, tooLongMessage: string) {
  return z.preprocess(
    (value) => trimmedString(value),
    z
      .string()
      .max(maxLength, tooLongMessage)
      .transform((value) => (value ? value : null)),
  );
}

const subtitleField = optionalTextField(
  PRODUCT_LIMITS.subtitle,
  `الوصف المختصر يجب ألا يتجاوز ${PRODUCT_LIMITS.subtitle} حرفاً.`,
);

const descriptionField = optionalTextField(
  PRODUCT_LIMITS.description,
  `الوصف يجب ألا يتجاوز ${PRODUCT_LIMITS.description} حرفاً.`,
);

const modelNumberField = optionalTextField(
  PRODUCT_LIMITS.modelNumber,
  `رقم الموديل يجب ألا يتجاوز ${PRODUCT_LIMITS.modelNumber} حرفاً.`,
);

const fabricField = optionalTextField(
  PRODUCT_LIMITS.fabric,
  `القماش يجب ألا يتجاوز ${PRODUCT_LIMITS.fabric} حرفاً.`,
);

const cutField = optionalTextField(
  PRODUCT_LIMITS.cut,
  `القصة يجب ألا تتجاوز ${PRODUCT_LIMITS.cut} حرفاً.`,
);

const sleeveField = optionalTextField(
  PRODUCT_LIMITS.sleeve,
  `الكم يجب ألا يتجاوز ${PRODUCT_LIMITS.sleeve} حرفاً.`,
);

const tarhaField = optionalTextField(
  PRODUCT_LIMITS.tarha,
  `الطرحة يجب ألا تتجاوز ${PRODUCT_LIMITS.tarha} حرفاً.`,
);

const categoryIdField = z.preprocess(
  (value) => trimmedString(value),
  z
    .string()
    .min(1, "اختر تصنيف المنتج.")
    .refine((value) => isDatabaseUuid(value), "التصنيف المحدد غير صالح."),
);

const priceField = z
  .unknown()
  .optional()
  .superRefine((value, ctx) => {
    if (isEmpty(value)) {
      ctx.addIssue({ code: "custom", message: "السعر مطلوب." });
      return;
    }

    if (parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.priceMax }) === null) {
      ctx.addIssue({
        code: "custom",
        message: "أدخل السعر رقماً صحيحاً بالريال اليمني (بدون كسور).",
      });
    }
  })
  .transform((value) => parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.priceMax }) ?? 0);

const compareAtPriceField = z
  .unknown()
  .optional()
  .superRefine((value, ctx) => {
    if (isEmpty(value)) {
      return;
    }

    if (parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.priceMax }) === null) {
      ctx.addIssue({
        code: "custom",
        message: "أدخل السعر السابق رقماً صحيحاً بالريال اليمني.",
      });
    }
  })
  .transform((value) =>
    isEmpty(value) ? null : parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.priceMax }),
  );

const badgeField = z.preprocess(
  (value) => trimmedString(value),
  z
    .string()
    .refine(
      (value) => value === "" || (PRODUCT_BADGE_VALUES as readonly string[]).includes(value),
      "الشارة المحددة غير صالحة.",
    )
    .transform((value) =>
      value ? (value as NonNullable<NormalizedProductInput["badge"]>) : null,
    ),
);

const stockQuantityField = z
  .unknown()
  .optional()
  .superRefine((value, ctx) => {
    if (isEmpty(value)) {
      ctx.addIssue({ code: "custom", message: "كمية المخزون مطلوبة." });
      return;
    }

    if (parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.stockMax }) === null) {
      ctx.addIssue({
        code: "custom",
        message: "كمية المخزون يجب أن تكون رقماً صحيحاً غير سالب.",
      });
    }
  })
  .transform(
    (value) => parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.stockMax }) ?? 0,
  );

const skuField = z.preprocess(
  (value) => trimmedString(value).toUpperCase(),
  z
    .string()
    .superRefine((value, ctx) => {
      if (!value) {
        return;
      }

      if (value.length > PRODUCT_LIMITS.sku || !SKU_PATTERN.test(value)) {
        ctx.addIssue({
          code: "custom",
          message: "رمز SKU يقبل الأحرف اللاتينية والأرقام والرموز . _ - فقط.",
        });
      }
    })
    .transform((value) => (value ? value : null)),
);

const sortOrderField = z
  .unknown()
  .optional()
  .superRefine((value, ctx) => {
    if (isEmpty(value)) {
      return;
    }

    if (parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.sortOrderMax }) === null) {
      ctx.addIssue({
        code: "custom",
        message: "ترتيب الظهور يجب أن يكون رقماً صحيحاً من 0 إلى 999999.",
      });
    }
  })
  .transform((value) =>
    isEmpty(value)
      ? 0
      : (parseStrictInteger(value, { min: 0, max: PRODUCT_LIMITS.sortOrderMax }) ?? 0),
  );

const categoryNameField = z.preprocess(
  (value) => trimmedString(value),
  z
    .string()
    .min(1, "اسم القسم مطلوب.")
    .max(CATEGORY_LIMITS.name, `اسم القسم يجب ألا يتجاوز ${CATEGORY_LIMITS.name} حرفاً.`),
);

const categorySlugField = z.preprocess(
  (value) => trimmedString(value).toLowerCase(),
  z
    .string()
    .min(1, "الرابط المختصر للقسم مطلوب.")
    .superRefine((value, ctx) => {
      if (value.length > CATEGORY_LIMITS.slug) {
        ctx.addIssue({
          code: "custom",
          message: `الرابط المختصر يجب ألا يتجاوز ${CATEGORY_LIMITS.slug} حرفاً.`,
        });
      } else if (!SLUG_PATTERN.test(value)) {
        ctx.addIssue({
          code: "custom",
          message: "الرابط المختصر يقبل الأحرف اللاتينية الصغيرة والأرقام والشرطات فقط.",
        });
      }
    }),
);

const categoryDescriptionField = optionalTextField(
  CATEGORY_LIMITS.description,
  `وصف القسم يجب ألا يتجاوز ${CATEGORY_LIMITS.description} حرفاً.`,
);

const categoryLinkUrlField = z.preprocess(
  (value) => trimmedString(value),
  z
    .string()
    .superRefine((value, ctx) => {
      if (!value) {
        return;
      }

      if (value.length > CATEGORY_LIMITS.linkUrl) {
        ctx.addIssue({
          code: "custom",
          message: `وجهة الرابط يجب ألا تتجاوز ${CATEGORY_LIMITS.linkUrl} حرفاً.`,
        });
      } else if (!isSafeCategoryLinkUrl(value)) {
        ctx.addIssue({
          code: "custom",
          message: "يُسمح بالمسارات الداخلية فقط (تبدأ بـ / ودون روابط خارجية أو بروتوكولات).",
        });
      }
    })
    .transform((value) => (value ? value : null)),
);

const categorySortOrderField = z
  .unknown()
  .optional()
  .superRefine((value, ctx) => {
    if (isEmpty(value)) {
      return;
    }

    if (parseStrictInteger(value, { min: 0, max: CATEGORY_LIMITS.sortOrderMax }) === null) {
      ctx.addIssue({
        code: "custom",
        message: "ترتيب الظهور يجب أن يكون رقماً صحيحاً من 0 إلى 999999.",
      });
    }
  })
  .transform((value) =>
    isEmpty(value)
      ? 0
      : (parseStrictInteger(value, { min: 0, max: CATEGORY_LIMITS.sortOrderMax }) ?? 0),
  );

const productBaseSchema = z
  .object({
    name: nameField,
    slug: slugField,
    subtitle: subtitleField,
    description: descriptionField,
    modelNumber: modelNumberField,
    fabric: fabricField,
    cut: cutField,
    sleeve: sleeveField,
    tarha: tarhaField,
    categoryId: categoryIdField,
    price: priceField,
    compareAtPrice: compareAtPriceField,
    badge: badgeField,
    stockQuantity: stockQuantityField,
    sku: skuField,
    sortOrder: sortOrderField,
    isFeatured: z.unknown().optional().transform((value) => value === true),
    isPublished: z.unknown().optional().transform((value) => value === true),
  })
  .superRefine((data, ctx) => {
    if (data.compareAtPrice !== null && data.compareAtPrice <= data.price) {
      ctx.addIssue({
        code: "custom",
        path: ["compareAtPrice"],
        message: "يجب أن يكون السعر السابق أكبر من السعر الحالي.",
      });
    }
  });

const CATEGORY_DEPARTMENT_VALUES = ["abayas", "daraa"] as const;

const categoryDepartmentField = z
  .unknown()
  .optional()
  .transform((value) => {
    const normalized = trimmedString(value).toLowerCase();
    return normalized === "daraa" ? "daraa" : "abayas";
  })
  .pipe(z.enum(CATEGORY_DEPARTMENT_VALUES));

const categoryWriteSchema = z.object({
  department: categoryDepartmentField,
  name: categoryNameField,
  slug: categorySlugField,
  description: categoryDescriptionField,
  linkUrl: categoryLinkUrlField,
  sortOrder: categorySortOrderField,
  isActive: z.unknown().optional().transform((value) => value === true),
});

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

  const baseResult = productBaseSchema.safeParse(raw);

  if (!baseResult.success) {
    for (const issue of baseResult.error.issues) {
      const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";

      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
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

  if (!baseResult.success) {
    return {
      ok: false,
      fieldErrors: { _form: baseResult.error.issues[0]?.message ?? "بيانات المنتج غير صالحة." },
    };
  }

  const data = baseResult.data;

  return {
    ok: true,
    data: {
      name: data.name,
      slug: data.slug,
      subtitle: data.subtitle,
      description: data.description,
      modelNumber: data.modelNumber,
      fabric: data.fabric,
      cut: data.cut,
      sleeve: data.sleeve,
      tarha: data.tarha,
      categoryId: data.categoryId,
      price: data.price,
      compareAtPrice: data.compareAtPrice,
      badge: data.badge,
      stockQuantity: data.stockQuantity,
      sku: data.sku,
      sortOrder: data.sortOrder,
      isFeatured: data.isFeatured,
      isPublished: data.isPublished,
      variants,
    },
  };
}

/**
 * يتحقق من مدخلات نموذج القسم ويطبّع الاسم والرابط والوصف والترتيب وحالة الظهور.
 * أي حقل غير صالح يُعيد خطأً مرتبطاً باسم الحقل.
 */
export function parseCategoryWriteInput(raw: unknown): CategoryValidationResult {
  if (!isRecord(raw)) {
    return { ok: false, fieldErrors: { _form: "بيانات القسم غير صالحة." } };
  }

  const result = categoryWriteSchema.safeParse(raw);

  if (!result.success) {
    const fieldErrors: Record<string, string> = {};

    for (const issue of result.error.issues) {
      const key = issue.path.length > 0 ? issue.path.map(String).join(".") : "_form";

      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return { ok: false, fieldErrors };
  }

  return { ok: true, data: result.data };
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
