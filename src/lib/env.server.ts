import "server-only";

import { publicEnv } from "@/lib/env";

/**
 * متغيرات الخادم الحساسة — لا تُستورد من مكوّنات العميل إطلاقاً.
 *
 * Supabase غير متصل بعد، لذلك لا يوجد تحقق عند الاستيراد: التطبيق يعمل
 * دون إعداد. التحقق يحدث عند أول استخدام فعلي، برسالة خطأ واضحة.
 */

export type SupabaseServerEnv = {
  readonly url: string;
  readonly secretKey: string;
};

function readRequired(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`[env] ${name} مطلوب لتشغيل عمليات Supabase على الخادم.`);
  }

  return value;
}

/** يعيد إعداد Supabase للسيرفر، أو يرمي خطأً واضحاً إن كان الإعداد ناقصاً. */
export function getSupabaseServerEnv(): SupabaseServerEnv {
  if (!publicEnv.supabase) {
    throw new Error(
      "[env] Supabase غير مهيأ: اضبط NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY أولاً.",
    );
  }

  return {
    url: publicEnv.supabase.url,
    secretKey: readRequired("SUPABASE_SECRET_KEY"),
  };
}
