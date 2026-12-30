"use client";

import {
  PRODUCT_IMAGE_MAX_BYTES,
  PRODUCT_IMAGE_MIME_TYPES,
  type ProductImageMimeType,
} from "./image-validation";
import type { AdminProductImage } from "./types";

const ALLOWED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;

function extensionOf(fileName: string): string {
  const baseName = fileName.split(/[\\/]/).pop() ?? "";
  const dotIndex = baseName.lastIndexOf(".");

  if (dotIndex <= 0 || dotIndex === baseName.length - 1) {
    return "";
  }

  return baseName.slice(dotIndex + 1).toLowerCase();
}

function mimeMatchesExtension(mime: string, extension: string): boolean {
  if (mime === "image/jpeg") {
    return extension === "jpg" || extension === "jpeg";
  }

  if (mime === "image/png") {
    return extension === "png";
  }

  if (mime === "image/webp") {
    return extension === "webp";
  }

  return false;
}

/** تحقق سريع قبل الرفع في المتصفح؛ التحقق النهائي (بايتات سحرية) يجري على الخادم دائماً. */
export function validateSelectedImageFile(file: File): string | null {
  if (!file || file.size === 0) {
    return "الملف فارغ.";
  }

  if (file.size > PRODUCT_IMAGE_MAX_BYTES) {
    return `حجم الصورة "${file.name}" يتجاوز 5 ميجابايت.`;
  }

  const mime = (file.type || "").toLowerCase();
  const extension = extensionOf(file.name);

  if (mime) {
    if (!(PRODUCT_IMAGE_MIME_TYPES as readonly string[]).includes(mime)) {
      return `صيغة الصورة "${file.name}" غير مدعومة. المسموح: JPG أو PNG أو WebP.`;
    }

    if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
      return `امتداد الصورة "${file.name}" غير مدعوم. المسموح: JPG أو PNG أو WebP.`;
    }

    if (!mimeMatchesExtension(mime, extension)) {
      return `امتداد الصورة "${file.name}" لا يطابق نوعها.`;
    }

    return null;
  }

  if (!ALLOWED_EXTENSIONS.includes(extension as (typeof ALLOWED_EXTENSIONS)[number])) {
    return `صيغة الصورة "${file.name}" غير مدعومة. المسموح: JPG أو PNG أو WebP.`;
  }

  return null;
}

const COMPRESS_THRESHOLD_BYTES = 1.2 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 2000;

function extensionForMime(mime: ProductImageMimeType): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

/**
 * ضغط/تحسين الصورة في المتصفح قبل الرفع:
 * - يصغّر الأبعاد إلى حد أقصى 2000px مع الحفاظ على النسبة (لا قصّ).
 * - يعيد الترميز بجودة عالية 0.9 (أو PNG بلا فقد إن كانت شفافة).
 * - لا يستبدل الأصل إن كان الحجم الناتج أكبر أو تجاوز 5 MB، حفاظاً على الجودة.
 */
export async function optimizeImageForUpload(file: File): Promise<File> {
  if (
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    typeof createImageBitmap !== "function"
  ) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxSide = Math.max(bitmap.width, bitmap.height);
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / maxSide);
    const needsResize = scale < 1;
    const needsRecompress = file.size > COMPRESS_THRESHOLD_BYTES;

    if (!needsResize && !needsRecompress) {
      bitmap.close();
      return file;
    }

    const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
    const targetHeight = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const context = canvas.getContext("2d");

    if (!context) {
      bitmap.close();
      return file;
    }

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
    bitmap.close();

    const outputType: ProductImageMimeType =
      file.type === "image/png"
        ? "image/png"
        : file.type === "image/webp"
          ? "image/webp"
          : "image/jpeg";

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, outputType, outputType === "image/png" ? undefined : 0.9);
    });

    if (!blob || blob.size === 0 || blob.size >= file.size || blob.size > PRODUCT_IMAGE_MAX_BYTES) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    const optimizedName = `${baseName}.${extensionForMime(outputType)}`;

    return new File([blob], optimizedName, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

export type UploadProductImageResponse =
  | { readonly ok: true; readonly image: AdminProductImage }
  | { readonly ok: false; readonly code: string; readonly message: string };

type UploadProgressParams = {
  readonly productId: string;
  readonly file: File;
  readonly isPrimary: boolean;
  readonly colorName?: string | null;
  readonly colorHex?: string | null;
  readonly onProgress?: (percent: number) => void;
};

/** رفع الصورة إلى Route Handler الإداري مع تتبع تقدم الرفع عبر XHR. */
export function uploadProductImageWithProgress({
  productId,
  file,
  isPrimary,
  colorName,
  colorHex,
  onProgress,
}: UploadProgressParams): Promise<UploadProductImageResponse> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/admin/products/${encodeURIComponent(productId)}/images`);
    xhr.responseType = "json";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onerror = () => {
      resolve({
        ok: false,
        code: "network_error",
        message: "تعذّر الاتصال بالخادم أثناء رفع الصورة. تحققي من الشبكة وحاولي مجدداً.",
      });
    };

    xhr.onabort = () => {
      resolve({ ok: false, code: "aborted", message: "أُلغي رفع الصورة." });
    };

    xhr.onload = () => {
      const body = xhr.response as UploadProductImageResponse | null;

      if (xhr.status >= 200 && xhr.status < 300 && body && body.ok) {
        onProgress?.(100);
        resolve(body);
        return;
      }

      if (body && body.ok === false && typeof body.message === "string") {
        resolve({ ok: false, code: body.code, message: body.message });
        return;
      }

      if (xhr.status === 401 || xhr.status === 403) {
        resolve({
          ok: false,
          code: "forbidden",
          message: "ليست لديك صلاحية رفع الصور.",
        });
        return;
      }

      resolve({
        ok: false,
        code: "upload_failed",
        message: "تعذّر رفع الصورة. حاولي مجدداً.",
      });
    };

    const formData = new FormData();
    formData.append("file", file, file.name);

    if (isPrimary) {
      formData.append("isPrimary", "true");
    }

    if (colorName?.trim()) {
      formData.append("colorName", colorName.trim());
      if (colorHex?.trim()) {
        formData.append("colorHex", colorHex.trim());
      }
    }

    xhr.send(formData);
  });
}
