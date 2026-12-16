import "server-only";

import { logServerError } from "@/lib/supabase/errors";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { PAYMENT_PROOF_BUCKET, parsePaymentProofStoragePath } from "@/lib/storage/validation";

export const PAYMENT_PROOF_DEFAULT_URL_TTL_SECONDS = 300;
const PAYMENT_PROOF_MIN_URL_TTL_SECONDS = 30;
const PAYMENT_PROOF_MAX_URL_TTL_SECONDS = 3600;

/**
 * ينشئ رابطاً موقعاً قصير العمر لإيصال دفع خاص.
 *
 * - يعمل بجلسة المستخدم الحالي، فتحترم سياسة RLS: صاحب الطلب أو الإدارة فقط
 *   من يستطيع إنشاء الرابط؛ لا يُستخدم مفتاح service role هنا.
 * - يعيد null إن لم يكن Supabase مضبوطاً أو رُفض الطلب أو فشل التوقيع.
 * - لا يُستخدم أبداً مع bucket عام؛ الإيصالات خاصة دائماً.
 */
export async function createPaymentProofSignedUrl(
  storagePath: string,
  expiresInSeconds: number = PAYMENT_PROOF_DEFAULT_URL_TTL_SECONDS,
): Promise<string | null> {
  if (!parsePaymentProofStoragePath(storagePath)) {
    return null;
  }

  const ttl = Math.min(
    PAYMENT_PROOF_MAX_URL_TTL_SECONDS,
    Math.max(PAYMENT_PROOF_MIN_URL_TTL_SECONDS, Math.trunc(expiresInSeconds)),
  );

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.storage
    .from(PAYMENT_PROOF_BUCKET)
    .createSignedUrl(storagePath, ttl);

  if (error || !data?.signedUrl) {
    if (error) {
      logServerError("storage:payment-proof-signed-url", error);
    }

    return null;
  }

  return data.signedUrl;
}
