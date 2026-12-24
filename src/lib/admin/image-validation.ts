/**
 * تحقق صور المنتجات — وحدة نقية بلا اعتماديات خارجية.
 *
 * الحدود تطابق bucket `product-images`:
 * - الحجم الأقصى: 5 MB (5242880 بايت).
 * - الأنواع: JPEG / PNG / WebP فقط.
 * - النوع يُستنتج من البايتات السحرية لا من امتداد الاسم أو النوع المعلن.
 * - مسار التخزين `{product_id}/{file_id}.{ext}` ولا يُقبل أي مسار خارج مجلد المنتج.
 */

export const PRODUCT_IMAGE_BUCKET = "product-images" as const;
export const CATEGORY_IMAGE_BUCKET = "category-images" as const;
export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const CATEGORY_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const MAX_PRODUCT_IMAGES = 12;

export const PRODUCT_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ProductImageMimeType = (typeof PRODUCT_IMAGE_MIME_TYPES)[number];

export type ProductImageExtension = "jpg" | "png" | "webp";
export const PRODUCT_IMAGE_EXTENSIONS: readonly ProductImageExtension[] = ["jpg", "png", "webp"];

export const PRODUCT_IMAGE_ACCEPT = PRODUCT_IMAGE_MIME_TYPES.join(",");

const MIME_TO_EXTENSION: Record<ProductImageMimeType, ProductImageExtension> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const EXTENSION_TO_MIME: Record<string, ProductImageMimeType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE_NAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;
const CATEGORY_FILE_NAME_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

function startsWithBytes(bytes: Uint8Array, signature: readonly number[]): boolean {
  if (bytes.length < signature.length) {
    return false;
  }

  return signature.every((value, index) => bytes[index] === value);
}

function isAscii(bytes: Uint8Array, offset: number, text: string): boolean {
  if (bytes.length < offset + text.length) {
    return false;
  }

  for (let index = 0; index < text.length; index += 1) {
    if (bytes[offset + index] !== text.charCodeAt(index)) {
      return false;
    }
  }

  return true;
}

/** يستنتج نوع الصورة من بايتاتها الفعلية، أو null إن لم تكن صيغة مسموحة. */
export function detectProductImageMime(bytes: Uint8Array): ProductImageMimeType | null {
  if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  if (startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }

  if (isAscii(bytes, 0, "RIFF") && isAscii(bytes, 8, "WEBP")) {
    return "image/webp";
  }

  return null;
}

export type ProductImageValidationErrorCode =
  "empty" | "too_large" | "unsupported_type" | "type_mismatch" | "extension_mismatch";

export type ProductImageValidationResult =
  | {
      readonly ok: true;
      readonly mimeType: ProductImageMimeType;
      readonly extension: ProductImageExtension;
      readonly size: number;
    }
  | {
      readonly ok: false;
      readonly code: ProductImageValidationErrorCode;
      readonly message: string;
    };

function normalizeMimeType(value: string | undefined): string {
  return (value ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
}

function extensionOf(fileName: string): string {
  const baseName = fileName.split(/[\\/]/).pop() ?? "";
  const dotIndex = baseName.lastIndexOf(".");

  if (dotIndex <= 0 || dotIndex === baseName.length - 1) {
    return "";
  }

  return baseName.slice(dotIndex + 1).toLowerCase();
}

export type ProductImageFileInput = {
  readonly bytes: Uint8Array;
  readonly fileName: string;
  /** النوع المعلن من المتصفح إن وُجد؛ فارغ أو غائب يُتجاهل. */
  readonly declaredMimeType?: string;
};

/** يتحقق من الحجم والمحتوى والنوع المعلن وامتداد الاسم معاً. */
export function validateProductImageFile(
  input: ProductImageFileInput,
): ProductImageValidationResult {
  const { bytes, fileName, declaredMimeType } = input;
  const size = bytes.byteLength;

  if (size === 0) {
    return { ok: false, code: "empty", message: "الملف فارغ." };
  }

  if (size > PRODUCT_IMAGE_MAX_BYTES) {
    return { ok: false, code: "too_large", message: "حجم الصورة يتجاوز 5 ميجابايت." };
  }

  const detected = detectProductImageMime(bytes);

  if (!detected) {
    return {
      ok: false,
      code: "unsupported_type",
      message: "صيغة الصورة غير مدعومة. المسموح: JPG أو PNG أو WebP.",
    };
  }

  const declared = normalizeMimeType(declaredMimeType);

  if (declared && declared !== detected) {
    return {
      ok: false,
      code: "type_mismatch",
      message: "نوع الصورة المعلن لا يطابق محتواها الفعلي.",
    };
  }

  const expectedExtension = MIME_TO_EXTENSION[detected];
  const actualExtension = extensionOf(fileName);
  const extensionMime = EXTENSION_TO_MIME[actualExtension];

  if (actualExtension !== expectedExtension && extensionMime !== detected) {
    return {
      ok: false,
      code: "extension_mismatch",
      message: "امتداد الصورة لا يطابق محتواها الفعلي.",
    };
  }

  return {
    ok: true,
    mimeType: detected,
    extension: expectedExtension,
    size,
  };
}

/**
 * يولّد مسار تخزين من الخادم: `{product_id}/{file_id}.{extension}`.
 * جميع الأجزاء مُتحقق منها؛ لا يُستخدم اسم ملف العميل في المسار.
 */
export function buildProductImageStoragePath(
  productId: string,
  extension: ProductImageExtension,
  fileId: string,
): string | null {
  if (
    !UUID_PATTERN.test(productId) ||
    !UUID_PATTERN.test(fileId) ||
    !PRODUCT_IMAGE_EXTENSIONS.includes(extension)
  ) {
    return null;
  }

  return `${productId.toLowerCase()}/${fileId.toLowerCase()}.${extension}`;
}

export type ParsedProductImagePath = {
  readonly productId: string;
  readonly fileId: string;
  readonly extension: ProductImageExtension;
};

/**
 * يتحقق من مسار صورة منتج بالصيغة `{product_id}/{uuid}.{ext}`.
 * يرفض المسارات المطلقة والنسبية وأي شرائح إضافية أو امتدادات غير مسموحة.
 */
export function parseProductImageStoragePath(storagePath: string): ParsedProductImagePath | null {
  if (!storagePath || storagePath.length > 300) {
    return null;
  }

  if (storagePath.startsWith("/") || storagePath.includes("\\") || storagePath.includes("..")) {
    return null;
  }

  const segments = storagePath.split("/");

  if (segments.length !== 2) {
    return null;
  }

  const [productId, fileName] = segments;

  if (!UUID_PATTERN.test(productId) || !FILE_NAME_PATTERN.test(fileName)) {
    return null;
  }

  const dotIndex = fileName.lastIndexOf(".");
  const extension = fileName.slice(dotIndex + 1).toLowerCase() as ProductImageExtension;

  return {
    productId: productId.toLowerCase(),
    fileId: fileName.slice(0, dotIndex).toLowerCase(),
    extension,
  };
}

/**
 * هل يقع مسار التخزين داخل مجلد المنتج المحدد وبصيغة مرفوعة من الخادم؟
 * تُستخدم قبل حذف/استبدال أي صورة لمنع حذف ملفات منتج آخر حتى لو تلاعب بالصف.
 */
export function isOwnedProductImagePath(productId: string, storagePath: string): boolean {
  if (!UUID_PATTERN.test(productId)) {
    return false;
  }

  const parsed = parseProductImageStoragePath(storagePath);

  return parsed !== null && parsed.productId === productId.toLowerCase();
}

/** يولّد مسار تخزين لصورة قسم من الخادم: `{category_id}/{file_id}.{extension}`. */
export function buildCategoryImageStoragePath(
  categoryId: string,
  extension: ProductImageExtension,
  fileId: string,
): string | null {
  if (
    !UUID_PATTERN.test(categoryId) ||
    !UUID_PATTERN.test(fileId) ||
    !PRODUCT_IMAGE_EXTENSIONS.includes(extension)
  ) {
    return null;
  }

  return `${categoryId.toLowerCase()}/${fileId.toLowerCase()}.${extension}`;
}

export function parseCategoryImageStoragePath(storagePath: string): {
  readonly categoryId: string;
  readonly fileId: string;
  readonly extension: ProductImageExtension;
} | null {
  if (!storagePath || storagePath.length > 300) {
    return null;
  }

  if (storagePath.startsWith("/") || storagePath.includes("\\") || storagePath.includes("..")) {
    return null;
  }

  const segments = storagePath.split("/");

  if (segments.length !== 2) {
    return null;
  }

  const [categoryId, fileName] = segments;

  if (!UUID_PATTERN.test(categoryId) || !CATEGORY_FILE_NAME_PATTERN.test(fileName)) {
    return null;
  }

  const dotIndex = fileName.lastIndexOf(".");
  const extension = fileName.slice(dotIndex + 1).toLowerCase() as ProductImageExtension;

  return {
    categoryId: categoryId.toLowerCase(),
    fileId: fileName.slice(0, dotIndex).toLowerCase(),
    extension,
  };
}

export function isOwnedCategoryImagePath(categoryId: string, storagePath: string): boolean {
  if (!UUID_PATTERN.test(categoryId)) {
    return false;
  }

  const parsed = parseCategoryImageStoragePath(storagePath);
  return parsed !== null && parsed.categoryId === categoryId.toLowerCase();
}
