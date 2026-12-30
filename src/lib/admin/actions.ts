"use server";

import { logServerError } from "@/lib/supabase/errors";

import {
  createAdminManualOrder,
  transitionAdminOrderStatus,
} from "./orders";
import {
  deleteAdminCategoryImage,
  deleteAdminProduct,
  deleteAdminProductImage,
  quickUpdateAdminProduct,
  reorderAdminProductImages,
  saveAdminCategory,
  saveAdminProduct,
  setAdminCategoryActive,
  setAdminProductPublished,
  setPrimaryAdminProductImage,
  updateAdminProductImageColor,
  uploadAdminCategoryImage,
} from "./service";
import { saveAdminStoreSettings } from "./store-settings";
import type { StoreSettingsWriteInput } from "@/lib/store-links";
import type {
  AdminActionResult,
  AdminQuickProductUpdateInput,
  CategorySaveResult,
  ManualOrderCreateResult,
  ManualOrderInput,
  ProductSaveResult,
  ProductWriteInput,
} from "./types";

const UNEXPECTED_ERROR_MESSAGE = "تعذّر إتمام العملية حالياً. حاولي مجدداً بعد قليل.";

function toFailure(error: unknown): AdminActionResult {
  logServerError("admin:action", error);
  return { ok: false, code: "unavailable", message: UNEXPECTED_ERROR_MESSAGE };
}

/**
 * إجراءات لوحة الإدارة — كل إجراء يستدعي خدمة خادمية تتحقق من جلسة الأدمن
 * ودوره في profiles قبل أي قراءة أو كتابة، ثم تتحقق من المدخلات خادمياً.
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

export async function quickUpdateProductAction(
  input: AdminQuickProductUpdateInput,
): Promise<AdminActionResult> {
  try {
    return await quickUpdateAdminProduct(input);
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

export async function updateProductImageColorAction(
  productId: string,
  imageId: string,
  colorInput: { colorName?: string | null; colorHex?: string | null },
): Promise<AdminActionResult & { colorName?: string | null; colorHex?: string | null }> {
  try {
    return await updateAdminProductImageColor(productId, imageId, colorInput);
  } catch (error) {
    return toFailure(error);
  }
}

export async function saveCategoryAction(input: unknown): Promise<CategorySaveResult> {
  try {
    return await saveAdminCategory(input);
  } catch (error) {
    logServerError("admin:action-save-category", error);
    return { ok: false, code: "unavailable", message: UNEXPECTED_ERROR_MESSAGE };
  }
}

export async function setCategoryActiveAction(
  categoryId: string,
  isActive: boolean,
): Promise<AdminActionResult> {
  try {
    return await setAdminCategoryActive(categoryId, isActive === true);
  } catch (error) {
    return toFailure(error);
  }
}

export async function deleteCategoryImageAction(categoryId: string): Promise<AdminActionResult> {
  try {
    return await deleteAdminCategoryImage(categoryId);
  } catch (error) {
    return toFailure(error);
  }
}

export async function uploadCategoryImageAction(
  formData: FormData,
): Promise<AdminActionResult & { imageUrl?: string | null; imagePath?: string | null }> {
  try {
    const categoryId = String(formData.get("categoryId") ?? "");
    const file = formData.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { ok: false, code: "invalid_file", message: "لم يُرفق ملف صورة صالح." };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    return await uploadAdminCategoryImage(categoryId, {
      bytes,
      fileName: file.name,
      declaredMimeType: file.type || undefined,
    });
  } catch (error) {
    logServerError("admin:action-upload-category-image", error);
    return { ok: false, code: "unavailable", message: UNEXPECTED_ERROR_MESSAGE };
  }
}

export async function createManualOrderAction(
  input: ManualOrderInput,
): Promise<ManualOrderCreateResult> {
  try {
    return await createAdminManualOrder(input);
  } catch (error) {
    logServerError("admin:action-create-manual-order", error);
    return { ok: false, code: "unavailable", message: UNEXPECTED_ERROR_MESSAGE };
  }
}

export async function transitionOrderStatusAction(
  orderId: string,
  newStatus: string,
): Promise<AdminActionResult> {
  try {
    return await transitionAdminOrderStatus(orderId, newStatus);
  } catch (error) {
    return toFailure(error);
  }
}

export async function saveStoreSettingsAction(
  input: StoreSettingsWriteInput,
): Promise<AdminActionResult> {
  try {
    return await saveAdminStoreSettings(input);
  } catch (error) {
    logServerError("admin:action-save-store-settings", error);
    return { ok: false, code: "unavailable", message: UNEXPECTED_ERROR_MESSAGE };
  }
}
