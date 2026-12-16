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

/**
 * يمنع إعادة التوجيه المفتوح: يسمح بمسار داخلي فقط.
 * `//evil.com` و`https://evil.com` يُرفضان.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = "/account"): string {
  if (!value) {
    return fallback;
  }

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\r\n]/.test(value)
  ) {
    return fallback;
  }

  return value.slice(0, 200);
}
