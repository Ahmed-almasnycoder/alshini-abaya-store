/**
 * تحقق ملفات إيصالات الدفع — وحدة نقية بلا اعتماديات خارجية.
 *
 * الحدود تطابق قيود جدول `payment_proofs` وbucket `payment-proofs`:
 * - الحجم الأقصى: 5 MB (5242880 بايت).
 * - الأنواع: JPEG / PNG / WebP / PDF.
 * - النوع يُستنتج من البايتات السحرية لا من امتداد الاسم أو النوع المعلن.
 *
 * تُستدعى في الخادم قبل الرفع إلى Storage؛ لا ترفع الواجهة ملفاً مباشرة
 * إلى bucket الإيصالات دون المرور بهذا التحقق.
 */

export const PAYMENT_PROOF_BUCKET = "payment-proofs" as const;
export const PAYMENT_PROOF_MAX_BYTES = 5 * 1024 * 1024;

export const PAYMENT_PROOF_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type PaymentProofMimeType = (typeof PAYMENT_PROOF_MIME_TYPES)[number];

export type PaymentProofExtension = "jpg" | "png" | "webp" | "pdf";

export const PAYMENT_PROOF_EXTENSIONS: readonly PaymentProofExtension[] = [
  "jpg",
  "png",
  "webp",
  "pdf",
];

const MIME_TO_EXTENSION: Record<PaymentProofMimeType, PaymentProofExtension> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

const EXTENSION_TO_MIME: Record<string, PaymentProofMimeType> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export function isPaymentProofUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

/** هل يملك المستخدم رفع إيصال لهذا الطلب؟ (الطلب مملوك له وغير ملغى) */
export function canUserUploadPaymentProof(
  userId: string,
  order: { readonly userId: string | null; readonly status: string },
): boolean {
  return Boolean(userId) && order.userId === userId && order.status !== "cancelled";
}

/**
 * يولّد مسار تخزين من الخادم: `{user_id}/{order_id}/{file_id}.{extension}`.
 * جميع الأجزاء مُتحقق منها؛ لا يُستخدم اسم ملف العميل في المسار.
 */
export function buildPaymentProofStoragePath(
  userId: string,
  orderId: string,
  extension: PaymentProofExtension,
  fileId: string,
): string | null {
  if (
    !UUID_PATTERN.test(userId) ||
    !UUID_PATTERN.test(orderId) ||
    !UUID_PATTERN.test(fileId) ||
    !PAYMENT_PROOF_EXTENSIONS.includes(extension)
  ) {
    return null;
  }

  return `${userId.toLowerCase()}/${orderId.toLowerCase()}/${fileId.toLowerCase()}.${extension}`;
}

function startsWithBytes(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) {
    return false;
  }

  return signature.every((value, index) => bytes[offset + index] === value);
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

/** يستنتج نوع الملف من محتواه الفعلي، أو null إن لم يكن نوعاً مسموحاً. */
export function detectPaymentProofMime(bytes: Uint8Array): PaymentProofMimeType | null {
  if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  if (startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }

  if (isAscii(bytes, 0, "RIFF") && isAscii(bytes, 8, "WEBP")) {
    return "image/webp";
  }

  if (isAscii(bytes, 0, "%PDF-")) {
    return "application/pdf";
  }

  return null;
}

export type PaymentProofValidationErrorCode =
  "empty" | "too_large" | "unsupported_type" | "type_mismatch" | "extension_mismatch";

export type PaymentProofValidationResult =
  | {
      readonly ok: true;
      readonly mimeType: PaymentProofMimeType;
      readonly extension: PaymentProofExtension;
      readonly size: number;
    }
  | {
      readonly ok: false;
      readonly code: PaymentProofValidationErrorCode;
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

type PaymentProofFileInput = {
  readonly bytes: Uint8Array;
  readonly fileName: string;
  /** النوع المعلن من المتصفح إن وُجد؛ فارغ أو غائب يُتجاهل. */
  readonly declaredMimeType?: string;
};

/** يتحقق من الحجم والمحتوى والنوع المعلن وامتداد الاسم معاً. */
export function validatePaymentProofFile(
  input: PaymentProofFileInput,
): PaymentProofValidationResult {
  const { bytes, fileName, declaredMimeType } = input;
  const size = bytes.byteLength;

  if (size === 0) {
    return { ok: false, code: "empty", message: "الملف فارغ." };
  }

  if (size > PAYMENT_PROOF_MAX_BYTES) {
    return { ok: false, code: "too_large", message: "حجم الملف يتجاوز 5 ميجابايت." };
  }

  const detected = detectPaymentProofMime(bytes);

  if (!detected) {
    return {
      ok: false,
      code: "unsupported_type",
      message: "صيغة الملف غير مدعومة. المسموح: JPG أو PNG أو WebP أو PDF.",
    };
  }

  const declared = normalizeMimeType(declaredMimeType);

  if (declared && declared !== detected) {
    return {
      ok: false,
      code: "type_mismatch",
      message: "نوع الملف المعلن لا يطابق محتواه الفعلي.",
    };
  }

  const expectedExtension = MIME_TO_EXTENSION[detected];
  const actualExtension = extensionOf(fileName);
  const extensionMime = EXTENSION_TO_MIME[actualExtension];

  if (actualExtension !== expectedExtension && extensionMime !== detected) {
    return {
      ok: false,
      code: "extension_mismatch",
      message: "امتداد الملف لا يطابق محتواه الفعلي.",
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
 * يتحقق من مسار كائن إيصال الدفع بالصيغة `{user_id}/{order_id}/{file_name}`.
 * يمنع المسارات النسبية والشرطات المائلة الإضافية وأي اسم ملف غير آمن.
 */
export function parsePaymentProofStoragePath(storagePath: string): {
  readonly userId: string;
  readonly orderId: string;
  readonly fileName: string;
} | null {
  if (!storagePath || storagePath.length > 300) {
    return null;
  }

  if (storagePath.startsWith("/") || storagePath.includes("\\") || storagePath.includes("..")) {
    return null;
  }

  const segments = storagePath.split("/");

  if (segments.length !== 3) {
    return null;
  }

  const [userId, orderId, fileName] = segments;

  if (!UUID_PATTERN.test(userId) || !UUID_PATTERN.test(orderId)) {
    return null;
  }

  if (!SAFE_FILE_NAME_PATTERN.test(fileName)) {
    return null;
  }

  const extension = extensionOf(fileName);

  if (!EXTENSION_TO_MIME[extension]) {
    return null;
  }

  return { userId, orderId, fileName };
}
