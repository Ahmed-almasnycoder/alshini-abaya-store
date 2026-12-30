/**
 * التحقق من وجهات روابط الأقسام — وحدة نقية آمنة للاستخدام على العميل والخادم.
 * تسمح بالمسارات الداخلية فقط (تبدأ بـ `/`) وترفض الروابط الخارجية و`javascript:` وأي صيغة غير آمنة.
 */

export const CATEGORY_LINK_URL_MAX_LENGTH = 200;

const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;
const UNSAFE_PREFIX_PATTERN = /^\/(?:https?:|javascript:|data:|vbscript:)/i;
const SAFE_ORIGIN = "https://store.local";

export function isSafeCategoryLinkUrl(value: string): boolean {
  if (
    !value ||
    value.length > CATEGORY_LINK_URL_MAX_LENGTH ||
    value !== value.trim() ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    CONTROL_CHAR_PATTERN.test(value) ||
    UNSAFE_PREFIX_PATTERN.test(value)
  ) {
    return false;
  }

  try {
    const parsed = new URL(value, SAFE_ORIGIN);

    return (
      parsed.origin === SAFE_ORIGIN &&
      parsed.pathname.startsWith("/") &&
      !parsed.pathname.startsWith("//")
    );
  } catch {
    return false;
  }
}

export function normalizeCategoryLinkUrl(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed || !isSafeCategoryLinkUrl(trimmed)) {
    return null;
  }

  return trimmed;
}

export function defaultCategoryHref(slug: string, department: string = "abayas"): string {
  const basePath = department === "daraa" ? "/daraa" : "/abayas";
  return `${basePath}?category=${encodeURIComponent(slug)}`;
}

export function resolveCategoryHref(
  slug: string,
  linkUrl?: string | null,
  department: string = "abayas",
): string {
  return normalizeCategoryLinkUrl(linkUrl) ?? defaultCategoryHref(slug, department);
}
