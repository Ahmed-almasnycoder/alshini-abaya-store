import "server-only";

import { randomUUID } from "node:crypto";

import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { logServerError } from "@/lib/supabase/errors";
import { getCurrentUser } from "@/lib/supabase/server";

import {
  PAYMENT_PROOF_BUCKET,
  type PaymentProofMimeType,
  buildPaymentProofStoragePath,
  canUserUploadPaymentProof,
  isPaymentProofUuid,
  validatePaymentProofFile,
} from "./validation";

export type PaymentProofUploadErrorCode =
  | "unauthenticated"
  | "invalid_order"
  | "invalid_file"
  | "order_unavailable"
  | "order_cancelled"
  | "unavailable"
  | "upload_failed"
  | "record_failed";

export type PaymentProofUploadResult =
  | {
      readonly ok: true;
      readonly proofId: string;
      readonly storagePath: string;
      readonly mimeType: PaymentProofMimeType;
      readonly fileSize: number;
    }
  | {
      readonly ok: false;
      readonly code: PaymentProofUploadErrorCode;
      readonly message: string;
    };

export type UploadPaymentProofInput = {
  readonly orderId: string;
  readonly bytes: Uint8Array;
  readonly fileName: string;
  readonly declaredMimeType?: string;
};

const UNAVAILABLE_MESSAGE = "خدمة رفع الإيصالات غير متاحة حالياً. حاولي مجدداً بعد قليل.";
const ORDER_UNAVAILABLE_MESSAGE = "لم يُعثر على الطلب أو لا تملكين صلاحية رفع إيصال له.";

/**
 * الخدمة الخادمية الوحيدة لرفع إيصال التحويل وإنشاء سجله.
 *
 * - تتحقق من هوية المستخدم الحالي من الجلسة (وليس من مدخلات العميل).
 * - تتحقق من ملكية الطلب وعدم إلغائه.
 * - تتحقق من بايتات الملف وحجمه ونوعه وامتداده عبر `validatePaymentProofFile`.
 * - تولّد اسم الملف ومسار `{user_id}/{order_id}/{uuid}.{ext}` من الخادم.
 * - ترفع إلى bucket خاص بمفتاح service role، ثم تنشئ الصف بقيم خادمية فقط
 *   (`status = 'pending'` و`reviewed_* = null`).
 *
 * لا تُستدعى من أي واجهة بعد؛ ستُربط بمسار Checkout لاحقاً بعد اعتماد تصميمه.
 */
export async function uploadPaymentProofForCurrentUser(
  input: UploadPaymentProofInput,
): Promise<PaymentProofUploadResult> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      ok: false,
      code: "unauthenticated",
      message: "يجب تسجيل الدخول أولاً لرفع إيصال التحويل.",
    };
  }

  const orderId = input.orderId.trim().toLowerCase();

  if (!isPaymentProofUuid(orderId)) {
    return { ok: false, code: "invalid_order", message: ORDER_UNAVAILABLE_MESSAGE };
  }

  const validation = validatePaymentProofFile({
    bytes: input.bytes,
    fileName: input.fileName,
    declaredMimeType: input.declaredMimeType,
  });

  if (!validation.ok) {
    return { ok: false, code: "invalid_file", message: validation.message };
  }

  let admin;

  try {
    admin = getSupabaseAdminClient();
  } catch (error) {
    logServerError("storage:payment-proof-admin-client", error);
    return { ok: false, code: "unavailable", message: UNAVAILABLE_MESSAGE };
  }

  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id, user_id, status")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) {
    logServerError("storage:payment-proof-order", orderError);
    return { ok: false, code: "unavailable", message: UNAVAILABLE_MESSAGE };
  }

  if (!order) {
    return { ok: false, code: "order_unavailable", message: ORDER_UNAVAILABLE_MESSAGE };
  }

  if (!canUserUploadPaymentProof(user.id, { userId: order.user_id, status: order.status })) {
    if (order.user_id === user.id && order.status === "cancelled") {
      return {
        ok: false,
        code: "order_cancelled",
        message: "لا يمكن رفع إيصال لطلب ملغى.",
      };
    }

    return { ok: false, code: "order_unavailable", message: ORDER_UNAVAILABLE_MESSAGE };
  }

  const fileId = randomUUID();
  const storagePath = buildPaymentProofStoragePath(user.id, order.id, validation.extension, fileId);

  if (!storagePath) {
    logServerError("storage:payment-proof-path", new Error("invalid generated storage path"));
    return { ok: false, code: "invalid_order", message: ORDER_UNAVAILABLE_MESSAGE };
  }

  const storedFileName = `${fileId.toLowerCase()}.${validation.extension}`;

  const { error: uploadError } = await admin.storage
    .from(PAYMENT_PROOF_BUCKET)
    .upload(storagePath, input.bytes, {
      contentType: validation.mimeType,
      upsert: false,
    });

  if (uploadError) {
    logServerError("storage:payment-proof-upload", uploadError);
    return {
      ok: false,
      code: "upload_failed",
      message: "تعذّر رفع الإيصال. تحققي من الملف وحاولي مجدداً.",
    };
  }

  const { data: proof, error: proofError } = await admin
    .from("payment_proofs")
    .insert({
      order_id: order.id,
      uploaded_by: user.id,
      storage_path: storagePath,
      file_name: storedFileName,
      mime_type: validation.mimeType,
      file_size: validation.size,
      status: "pending",
      reviewed_by: null,
      reviewed_at: null,
      review_note: null,
    })
    .select("id")
    .single();

  if (proofError || !proof) {
    logServerError("storage:payment-proof-record", proofError);

    const { error: cleanupError } = await admin.storage
      .from(PAYMENT_PROOF_BUCKET)
      .remove([storagePath]);

    if (cleanupError) {
      logServerError("storage:payment-proof-cleanup", cleanupError);
    }

    return {
      ok: false,
      code: "record_failed",
      message: "تعذّر حفظ بيانات الإيصال. حاولي مجدداً بعد قليل.",
    };
  }

  return {
    ok: true,
    proofId: proof.id,
    storagePath,
    mimeType: validation.mimeType,
    fileSize: validation.size,
  };
}
