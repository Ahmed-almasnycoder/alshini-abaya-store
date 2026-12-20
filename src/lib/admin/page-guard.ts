import "server-only";

import { redirect } from "next/navigation";

import { getAdminContext, type AdminContext } from "./auth";

export type AdminPageGuard =
  | { readonly ok: true; readonly context: AdminContext }
  | {
      readonly ok: false;
      readonly kind: "forbidden" | "unavailable";
      readonly message: string;
    };

/**
 * بوابة صفحات لوحة الإدارة: غير المسجّل يُحوَّل إلى صفحة الدخول مع العودة
 * إلى المسار المطلوب، والمستخدم العادي يُعرض له رفض صريح دون تحميل أي بيانات إدارية.
 */
export async function guardAdminPage(nextPath: string): Promise<AdminPageGuard> {
  const auth = await getAdminContext();

  if (auth.ok) {
    return { ok: true, context: auth.context };
  }

  if (auth.code === "unauthenticated") {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  return { ok: false, kind: auth.code, message: auth.message };
}
