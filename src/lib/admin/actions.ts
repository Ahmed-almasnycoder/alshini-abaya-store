"use server";

import { logServerError } from "@/lib/supabase/errors";

import {
  deleteAdminProduct,
  deleteAdminProductImage,
  reorderAdminProductImages,
  saveAdminProduct,
  setAdminProductPublished,
  setPrimaryAdminProductImage,
} from "./service";
import type { AdminActionResult, ProductSaveResult, ProductWriteInput } from "./types";

const UNEXPECTED_ERROR_MESSAGE = "تعذّر إتمام العملية حالياً. حاولي مجدداً بعد قليل.";

function toFailure(error: unknown): AdminActionResult {
  logServerError("admin:action", error);
  return { ok: false, code: "unavailable", message: UNEXPECTED_ERROR_MESSAGE };
}

/**
 * إجراءات لوحة الإدارة — كل إجراء يستدعي خدمة خادمية تتحقق من جلسة الأدمن
 * ودوره في `profiles` قبل أي قراءة أو كتابة، ثم تتحقق من المدخلات خادمياً.
 */
export async function saveProductAction(input: ProductWriteInput): Promise<ProductSaveResult> {
  try {
    return await saveAdminProduct(input);
  } catch (error) {
    logServerError("admin:action-save-product", error);
    return { ok: false, code: "unavailable", message: UNEXPECTED_ERROR_MESSAGE };
  }
}

export async function setProductPublishedAction(
  productId: string,
  isPublished: boolean,
): Promise<AdminActionResult> {
  try {
    return await setAdminProductPublished(productId, isPublished === true);
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteProductAction(productId: string): Promise<AdminActionResult> {
  try {
    return await deleteAdminProduct(productId);
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteProductImageAction(
  productId: string,
  imageId: string,
): Promise<AdminActionResult> {
  try {
    return await deleteAdminProductImage(productId, imageId);
  } catch (error) {
    return toFailure(error);
  }
}

export async function setPrimaryProductImageAction(
  productId: string,
  imageId: string,
): Promise<AdminActionResult> {
  try {
    return await setPrimaryAdminProductImage(productId, imageId);
  } catch (error) {
    return toFailure(error);
  }
}

export async function reorderProductImagesAction(
  productId: string,
  orderedImageIds: string[],
): Promise<AdminActionResult> {
  try {
    return await reorderAdminProductImages(productId, orderedImageIds);
  } catch (error) {
    return toFailure(error);
  }
}
