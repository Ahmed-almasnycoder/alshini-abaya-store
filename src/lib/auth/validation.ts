/** تحقق بسيط ومشترك من مدخلات الحساب — بلا مكتبات إضافية. */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{6,20}$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

export function isValidPassword(value: string): boolean {
  return value.length >= 8;
}

export type FieldErrors = Record<string, string>;

export function validateFullNameField(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return "أدخلي الاسم الكامل.";
  }

  if (trimmed.length < 2) {
    return "الاسم قصير جداً.";
  }

  if (trimmed.length > 120) {
    return "الاسم يجب ألا يتجاوز 120 حرفاً.";
  }

  return null;
}

export function validatePhoneField(value: string): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  if (!PHONE_PATTERN.test(trimmed)) {
    return "أدخلي رقم هاتف صالحاً (أرقام ورمز + فقط، حتى 20 خانة).";
  }

  return null;
}

export function validateEmailField(value: string): string | null {
  if (!value.trim()) {
    return "أدخلي البريد الإلكتروني.";
  }

  if (!isValidEmail(value)) {
    return "صيغة البريد الإلكتروني غير صحيحة.";
  }

  return null;
}

export function validatePasswordField(value: string): string | null {
  if (!value) {
    return "أدخلي كلمة المرور.";
  }

  if (!isValidPassword(value)) {
    return "كلمة المرور يجب أن تكون 8 أحرف على الأقل.";
  }

  return null;
}

export function validateConfirmPasswordField(password: string, confirm: string): string | null {
  if (!confirm) {
    return "أعيدي كتابة كلمة المرور.";
  }

  if (password !== confirm) {
    return "كلمتا المرور غير متطابقتين.";
  }

  return null;
}

/*
 * يمنع إعادة التوجيه المفتوح: مسار داخلي فقط وبلا أحرف تحكم.
 * يرفض `//evil.com` و`https://evil.com` و`/\t/evil.com` (Tab يُحذف من محلل URL
 * فيتحول إلى `//evil.com`) و`\\` وكل U+0000–U+001F وU+007F.
 */
const REDIRECT_CHECK_ORIGIN = "https://internal.invalid";
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;

export function safeRedirectPath(value: string | null | undefined, fallback = "/account"): string {
  if (!value) {
    return fallback;
  }

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    CONTROL_CHAR_PATTERN.test(value)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(value, REDIRECT_CHECK_ORIGIN);

    if (parsed.origin !== REDIRECT_CHECK_ORIGIN) {
      return fallback;
    }

    const safePath = `${parsed.pathname}${parsed.search}${parsed.hash}`;

    if (!safePath.startsWith("/") || safePath.startsWith("//")) {
      return fallback;
    }

    return safePath.slice(0, 200);
  } catch {
    return fallback;
  }
}
