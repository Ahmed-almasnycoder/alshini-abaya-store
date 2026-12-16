import "server-only";

type SupabaseLikeError = {
  message?: string;
  code?: string;
  status?: number;
};

/** رسالة عربية آمنة لخطأ Supabase Auth، بلا كشف تفاصيل داخلية. */
export function getAuthErrorMessage(error: SupabaseLikeError | null | undefined): string {
  const code = error?.code ?? "";
  const message = error?.message ?? "";

  if (code === "invalid_credentials" || /invalid login credentials/i.test(message)) {
    return "البريد الإلكتروني أو كلمة المرور غير صحيحة.";
  }

  if (code === "email_not_confirmed") {
    return "لم يُؤكَّد بريدك بعد. افتحي رسالة التأكيد ثم حاولي مجدداً.";
  }

  if (code === "user_already_exists" || /already registered/i.test(message)) {
    return "هذا البريد مسجّل مسبقاً. جرّبي تسجيل الدخول أو استعادة كلمة المرور.";
  }

  if (code === "weak_password") {
    return "كلمة المرور ضعيفة. استخدمي 8 أحرف على الأقل.";
  }

  if (code === "same_password") {
    return "كلمة المرور الجديدة يجب أن تختلف عن الحالية.";
  }

  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") {
    return "محاولات كثيرة خلال وقت قصير. انتظري قليلاً ثم أعيدي المحاولة.";
  }

  if (code === "otp_expired" || code === "flow_state_expired") {
    return "انتهت صلاحية الرابط. اطلبي رابطاً جديداً.";
  }

  if (error?.status === 0 || /fetch failed|network/i.test(message)) {
    return "تعذّر الاتصال بخدمة الحسابات. تحققي من الشبكة ثم أعيدي المحاولة.";
  }

  return "تعذّر إتمام العملية. تحققي من البيانات وحاولي مجدداً.";
}

/** تسجيل خطأ خادمي دون كشف تفاصيله للمستخدم. */
export function logServerError(context: string, error: unknown) {
  if (process.env.NODE_ENV === "production") {
    console.error(`[${context}]`, error instanceof Error ? error.message : "unknown error");
    return;
  }

  console.error(`[${context}]`, error);
}
