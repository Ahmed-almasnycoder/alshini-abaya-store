import { createHash, randomBytes } from "node:crypto";

/**
 * تحقق ودوال نقية خاصة بالسلة المستمرة.
 * لا تتصل بقاعدة البيانات ولا تقرأ cookies — تُستدعى من طبقة الخادم فقط.
 */

export const GUEST_CART_COOKIE = "awael_guest_cart";
export const GUEST_CART_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
export const MAX_CART_QUANTITY = 99;

const GUEST_TOKEN_BYTES = 32;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** base64url لـ32 بايت بلا حشو = 43 محرفاً. */
const GUEST_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const GUEST_HASH_PATTERN = /^[0-9a-f]{64}$/;

export type GuestCartCookieOptions = {
  readonly httpOnly: true;
  readonly sameSite: "lax";
  readonly secure: boolean;
  readonly path: "/";
  readonly maxAge: number;
};

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

export function generateGuestCartToken(): string {
  return randomBytes(GUEST_TOKEN_BYTES).toString("base64url");
}

export function isValidGuestCartToken(value: unknown): value is string {
  return typeof value === "string" && GUEST_TOKEN_PATTERN.test(value);
}

export function isValidGuestTokenHash(value: unknown): value is string {
  return typeof value === "string" && GUEST_HASH_PATTERN.test(value);
}

export function hashGuestCartToken(token: string): string {
  if (!isValidGuestCartToken(token)) {
    throw new Error("[cart] Invalid guest cart token");
  }

  return createHash("sha256").update(token, "utf8").digest("hex");
}

/**
 * كمية صحيحة بين 1 و99 فقط. تقبل رقماً أو نصاً رقمياً قصيراً، وترفض الكسور والسالب.
 */
export function parseCartQuantity(value: unknown): number | null {
  let numeric: number;

  if (typeof value === "number") {
    numeric = value;
  } else if (typeof value === "string" && /^[0-9]{1,2}$/.test(value.trim())) {
    numeric = Number(value.trim());
  } else {
    return null;
  }

  if (!Number.isInteger(numeric) || numeric < 1 || numeric > MAX_CART_QUANTITY) {
    return null;
  }

  return numeric;
}

export type ParsedCartItemRef =
  | { readonly ok: true; readonly productId: string; readonly variantId: string | null }
  | { readonly ok: false; readonly error: string };

export function parseCartItemRef(input: {
  productId?: unknown;
  variantId?: unknown;
}): ParsedCartItemRef {
  if (!isValidUuid(input.productId)) {
    return { ok: false, error: "معرّف المنتج غير صالح." };
  }

  let variantId: string | null = null;

  if (input.variantId !== undefined && input.variantId !== null) {
    if (!isValidUuid(input.variantId)) {
      return { ok: false, error: "خيار المنتج غير صالح." };
    }

    variantId = input.variantId;
  }

  return { ok: true, productId: input.productId, variantId };
}

/** يحصر الكمية المطلوبة في المخزون المتاح وسقف السلة (99)، ويعيد 0 عند النفاد. */
export function clampCartQuantity(requested: number, available: number): number {
  if (!Number.isFinite(requested) || !Number.isFinite(available) || available <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(Math.floor(requested), Math.floor(available), MAX_CART_QUANTITY));
}

export function buildVariantLabel(
  size: string | null | undefined,
  colorName: string | null | undefined,
): string {
  return [size, colorName]
    .map((part) => part?.trim() ?? "")
    .filter(Boolean)
    .join(" · ");
}

export function guestCartCookieOptions(
  secure = process.env.NODE_ENV === "production",
): GuestCartCookieOptions {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: GUEST_CART_COOKIE_MAX_AGE_SECONDS,
  };
}
