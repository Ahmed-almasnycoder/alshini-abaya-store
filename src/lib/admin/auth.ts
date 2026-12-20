import "server-only";

import type { SupabaseClient, User } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";
import { logServerError } from "@/lib/supabase/errors";
import { getCurrentUser, getSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

export type AdminContext = {
  readonly user: User;
  readonly supabase: SupabaseClient<Database>;
};

export type AdminAuthResult =
  | { readonly ok: true; readonly context: AdminContext }
  | {
      readonly ok: false;
      readonly code: "unauthenticated" | "forbidden" | "unavailable";
      readonly message: string;
    };

/**
 * بوابة صلاحيات الإدارة — تُستدعى في الخادم عند كل قراءة أو كتابة إدارية.
 *
 * - تتحقق من وجود جلسة صالحة عبر Supabase Auth.
 * - تقرأ دور المستخدم من `public.profiles` بجلسة المستخدم نفسها (RLS تسمح له بقراءة ملفه).
 * - لا تعتمد مطلقاً على إخفاء الأزرار أو أي قيمة يرسلها المتصفح.
 * - إخفاء الأزرار ليس حماية؛ الصلاحية تُفحص هنا في كل طلب/إجراء.
 */
export async function getAdminContext(): Promise<AdminAuthResult> {
  if (!publicEnv.supabase) {
    return {
      ok: false,
      code: "unavailable",
      message: "خدمة المتجر غير مهيأة بعد. أضيفي إعدادات Supabase أولاً.",
    };
  }

  const user = await getCurrentUser();

  if (!user) {
    return {
      ok: false,
      code: "unauthenticated",
      message: "يجب تسجيل الدخول بحساب الإدارة أولاً.",
    };
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return {
      ok: false,
      code: "unavailable",
      message: "تعذّر الاتصال بخدمة المتجر حالياً.",
    };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    logServerError("admin:auth-profile", error);
    return {
      ok: false,
      code: "unavailable",
      message: "تعذّر التحقق من صلاحيات الحساب حالياً. حاولي مجدداً بعد قليل.",
    };
  }

  if (!data || data.role !== "admin") {
    return {
      ok: false,
      code: "forbidden",
      message: "هذه العملية متاحة لحساب الإدارة فقط.",
    };
  }

  return { ok: true, context: { user, supabase } };
}
