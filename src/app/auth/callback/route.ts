import { NextResponse } from "next/server";

import { mergeGuestCartAfterAuth } from "@/lib/cart/merge";
import { safeRedirectPath } from "@/lib/auth/validation";
import { publicEnv } from "@/lib/env";
import { getSupabaseServerClient } from "@/lib/supabase/server";

/**
 * يعالج روابط البريد من Supabase (تأكيد الحساب / استعادة كلمة المرور):
 * يبدّل رمز PKCE بجلسة في cookies ثم يوجّه إلى مسار داخلي آمن.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeRedirectPath(url.searchParams.get("next"), "/account");

  function redirectTo(path: string) {
    return NextResponse.redirect(new URL(path, url.origin));
  }

  if (!publicEnv.supabase) {
    return redirectTo("/login?error=unconfigured");
  }

  if (!code) {
    return redirectTo("/login?error=invalid_link");
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return redirectTo("/login?error=unconfigured");
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return redirectTo("/login?error=invalid_link");
  }

  await mergeGuestCartAfterAuth(data.user?.id ?? data.session?.user?.id);

  return redirectTo(next);
}
