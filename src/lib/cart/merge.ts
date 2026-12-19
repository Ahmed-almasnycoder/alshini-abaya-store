import "server-only";

import { logServerError } from "@/lib/supabase/errors";
import { clearGuestCartCookie, readGuestCartTokenHash } from "./cookies";
import { mergeGuestCartForUser, type MergeGuestCartResult } from "./queries";

/**
 * دمج سلة الزائر في سلة المستخدم فور نجاح المصادقة.
 *
 * - `userId` يجب أن يأتي من نتيجة مصادقة Supabase موثوقة (signIn/signUp/exchangeCode).
 * - الفشل لا يُفشل تسجيل الدخول؛ يُسجَّل خادمياً فقط وتُترك Cookie الزائر لإعادة المحاولة.
 * - بعد نجاح الدمج تُحذف Cookie الزائر (الرمز الخام لا يُخزَّن في القاعدة).
 */
export async function mergeGuestCartAfterAuth(
  userId: string | null | undefined,
): Promise<MergeGuestCartResult | null> {
  if (!userId) {
    return null;
  }

  try {
    const guestTokenHash = await readGuestCartTokenHash();

    if (!guestTokenHash) {
      return null;
    }

    const result = await mergeGuestCartForUser(userId, guestTokenHash);

    if (result) {
      await clearGuestCartCookie();
    }

    return result;
  } catch (error) {
    logServerError("cart:merge-after-auth", error);
    return null;
  }
}
