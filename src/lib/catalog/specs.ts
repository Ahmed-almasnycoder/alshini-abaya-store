import type { ProductSpecs } from "@/types/domain";

/**
 * أعمدة مواصفات المنتج الاختيارية التي أُضيفت في migration المرحلة الأولى
 * (`20261222100000_catalog_redesign_phase1.sql`).
 *
 * هذه الوحدة نقية بلا اعتماديات خارجية وتُستخدم في:
 * - الكتالوج وخدمة الإدارة لاكتشاف ما إذا كانت الأعمدة مطبقة بعد (قبل/بعد migration).
 * - تحويل صف قاعدة البيانات إلى `ProductSpecs` مع الحفاظ على توافق الإنتاج.
 */
export const PRODUCT_SPEC_COLUMNS = ["model_number", "fabric", "cut", "sleeve", "tarha"] as const;

export type ProductSpecColumn = (typeof PRODUCT_SPEC_COLUMNS)[number];

export const EMPTY_PRODUCT_SPECS: ProductSpecs = Object.freeze({
  modelNumber: null,
  fabric: null,
  cut: null,
  sleeve: null,
  tarha: null,
});

type ProductSpecRowSource = Partial<Record<ProductSpecColumn, string | null | undefined>>;

function cleanSpecValue(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

/** يقرأ حقول المواصفات من صف قد لا يحتوي الأعمدة الجديدة (قبل تطبيق migration). */
export function pickProductSpecs(row: ProductSpecRowSource): ProductSpecs {
  return {
    modelNumber: cleanSpecValue(row.model_number),
    fabric: cleanSpecValue(row.fabric),
    cut: cleanSpecValue(row.cut),
    sleeve: cleanSpecValue(row.sleeve),
    tarha: cleanSpecValue(row.tarha),
  };
}

type SupabaseLikeError = {
  code?: string | null;
  message?: string | null;
  details?: string | null;
  hint?: string | null;
};

const MISSING_COLUMN_CODES = new Set(["42703", "PGRST204"]);

/**
 * يتحقق من أن خطأ PostgREST/PostgreSQL سببه عمود غير موجود ضمن القائمة المعطاة.
 * يُستخدم للرجوع بأمان إلى استعلامات الأعمدة الأساسية قبل تطبيق migration.
 */
export function isMissingColumnError(
  error: SupabaseLikeError | null | undefined,
  columns: readonly string[] = PRODUCT_SPEC_COLUMNS,
): boolean {
  if (!error) {
    return false;
  }

  const code = error.code ?? "";

  if (!MISSING_COLUMN_CODES.has(code)) {
    return false;
  }

  const text = `${error.message ?? ""} ${error.details ?? ""} ${error.hint ?? ""}`.toLowerCase();

  return columns.some((column) => text.includes(column.toLowerCase()));
}
