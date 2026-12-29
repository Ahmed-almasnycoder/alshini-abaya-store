import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

import { mergeGuestCartAfterAuth } from "@/lib/cart/merge";
import { safeRedirectPath } from "@/lib/auth/validation";
import { publicEnv } from "@/lib/env";
import { logServerError } from "@/lib/supabase/errors";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function isAllowedOtpType(value: string | null): value is EmailOtpType {
  return value !== null && ALLOWED_OTP_TYPES.has(value as EmailOtpType);
}

/**
 * يعالج روابط البريد من Supabase (تأكيد الحساب / استعادة كلمة المرور):
 * - يدعم تدفق `token_hash` + `type` عبر `verifyOtp` (يعمل عبر أي متصفح أو جهاز).
 * - يدعم تدفق PKCE عبر `code` و`exchangeCodeForSession`.
 * ثم يوجّه إلى مسار داخلي آمن فقط.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const rawType = url.searchParams.get("type");
  const defaultNext = rawType === "recovery" ? "/reset-password" : "/account";
  const next = safeRedirectPath(url.searchParams.get("next"), defaultNext);

  function redirectTo(path: string) {
    return NextResponse.redirect(new URL(path, url.origin));
  }

  if (!publicEnv.supabase) {
    return redirectTo("/login?error=unconfigured");
  }

  const supabase = await getSupabaseServerClient();

  if (!supabase) {
    return redirectTo("/login?error=unconfigured");
  }

  if (tokenHash && isAllowedOtpType(rawType)) {
    const { data, error } = await supabase.auth.verifyOtp({
      type: rawType,
      token_hash: tokenHash,
    });

    if (error) {
      logServerError("auth:callback-otp", error);
      return redirectTo("/login?error=invalid_link");
    }

    await mergeGuestCartAfterAuth(data.user?.id ?? data.session?.user?.id);
    return redirectTo(next);
  }

  if (!code) {
    return redirectTo("/login?error=invalid_link");
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    logServerError("auth:callback-pkce", error);
    const message = error.message ?? "";
    const isPkceMismatch = /code verifier|pkce/i.test(message);
    return redirectTo(isPkceMismatch ? "/login?error=pkce_mismatch" : "/login?error=invalid_link");
  }

  await mergeGuestCartAfterAuth(data.user?.id ?? data.session?.user?.id);

  return redirectTo(next);
}
