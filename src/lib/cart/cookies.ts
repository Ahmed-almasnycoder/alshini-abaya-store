import "server-only";

import { cookies } from "next/headers";

import {
  GUEST_CART_COOKIE,
  guestCartCookieOptions,
  hashGuestCartToken,
  isValidGuestCartToken,
} from "./validation";

/** قراءة رمز سلة الزائر من Cookie HttpOnly والتحقق من صيغته. */
export async function readGuestCartToken(): Promise<string | null> {
  const cookieStore = await cookies();
  const value = cookieStore.get(GUEST_CART_COOKIE)?.value;

  return isValidGuestCartToken(value) ? value : null;
}

/** بصمة SHA-256 للرمز فقط — لا يُخزَّن الرمز الخام في القاعدة. */
export async function readGuestCartTokenHash(): Promise<string | null> {
  const token = await readGuestCartToken();

  return token ? hashGuestCartToken(token) : null;
}

/** إصدار Cookie الزائر (HttpOnly، SameSite=Lax، Secure في الإنتاج). */
export async function setGuestCartCookie(token: string): Promise<void> {
  if (!isValidGuestCartToken(token)) {
    throw new Error("[cart] Invalid guest cart token");
  }

  const cookieStore = await cookies();
  cookieStore.set(GUEST_CART_COOKIE, token, guestCartCookieOptions());
}

/** حذف Cookie الزائر بعد الدمج أو عند إبطالها. */
export async function clearGuestCartCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(GUEST_CART_COOKIE);
}
