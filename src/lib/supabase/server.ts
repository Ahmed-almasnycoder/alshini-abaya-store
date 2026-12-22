import "server-only";

import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";

import { publicEnv } from "@/lib/env";
import type { Database } from "@/types/database";

/**
 * عميل Supabase للسيرفر مع إدارة الجلسة عبر cookies (App Router).
 *
 * - يعيد `null` إن لم يكن Supabase مضبوطاً — الشيفرة المستدعية تتعامل مع ذلك.
 * - في Server Components لا يمكن كتابة cookies؛ يُلتقط الخطأ ويترك تحديث
 *   الجلسة إلى `proxy.ts`.
 */
export async function getSupabaseServerClient() {
  if (!publicEnv.supabase) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(publicEnv.supabase.url, publicEnv.supabase.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Component: الكتابة غير مسموحة. proxy يتولى تحديث الجلسة.
        }
      },
    },
  });
}

/**
 * المستخدم الحالي بعد التحقق من الجلسة لدى Supabase.
 *
 * التحقق من صلاحية الجلسة مرتبط بالطلب الحالي: `@supabase/auth-js` يقارن
 * `expires_at` بقيمة `Date.now()` داخل `getUser()`. بدون `connection()` قد
 * تُنفَّذ القراءة أثناء prerender/التحقق من التنقل فيرمي Next.js خطأ
 * `unstable value Date.now()`. ننتظر الطلب الفعلي أولاً حتى تبقى القراءة
 * ديناميكية داخل حدود `<Suspense>` ولا تُخزَّن أبداً.
 */
export async function getCurrentUser() {
  await connection();

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser();

  if (error) {
    return null;
  }

  return data.user;
}
