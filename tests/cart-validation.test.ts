import assert from "node:assert/strict";
import { test } from "node:test";

import {
  GUEST_CART_COOKIE,
  GUEST_CART_COOKIE_MAX_AGE_SECONDS,
  MAX_CART_QUANTITY,
  buildVariantLabel,
  clampCartQuantity,
  generateGuestCartToken,
  guestCartCookieOptions,
  hashGuestCartToken,
  isValidGuestCartToken,
  isValidGuestTokenHash,
  isValidUuid,
  parseCartItemRef,
  parseCartQuantity,
} from "../src/lib/cart/validation.ts";

const PRODUCT_ID = "11111111-1111-4111-8111-111111111111";
const VARIANT_ID = "22222222-2222-4222-8222-222222222222";

test("رمز سلة الزائر عشوائي بصيغة base64url وبصمة SHA-256 ثابتة", () => {
  const tokens = new Set<string>();

  for (let index = 0; index < 50; index += 1) {
    const token = generateGuestCartToken();
    assert.equal(isValidGuestCartToken(token), true);
    assert.equal(token.length, 43);
    tokens.add(token);
  }

  assert.equal(tokens.size, 50, "لا يجب تكرار رموز الزائر");

  const token = generateGuestCartToken();
  const hash = hashGuestCartToken(token);
  assert.equal(hash.length, 64);
  assert.match(hash, /^[0-9a-f]{64}$/);
  assert.equal(isValidGuestTokenHash(hash), true);
  assert.equal(hashGuestCartToken(token), hash, "البصمة يجب أن تكون حتمية");
  assert.notEqual(hashGuestCartToken(generateGuestCartToken()), hash);
  assert.throws(() => hashGuestCartToken("short"));
  assert.throws(() => hashGuestCartToken(`${token}!`));
  assert.equal(isValidGuestCartToken(""), false);
  assert.equal(isValidGuestCartToken("a".repeat(43)), true);
  assert.equal(isValidGuestCartToken("a".repeat(42)), false);
  assert.equal(isValidGuestCartToken(`${"a".repeat(42)}!`), false);
});

test("التحقق من UUID يرفض القيم غير الصالحة", () => {
  assert.equal(isValidUuid(PRODUCT_ID), true);
  assert.equal(isValidUuid(PRODUCT_ID.toUpperCase()), true);
  assert.equal(isValidUuid(VARIANT_ID), true);
  assert.equal(isValidUuid(""), false);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.equal(isValidUuid(`${PRODUCT_ID}x`), false);
  assert.equal(isValidUuid(PRODUCT_ID.replaceAll("-", "")), false);
  assert.equal(isValidUuid(null), false);
  assert.equal(isValidUuid(123), false);
});

test("الكميات: أعداد صحيحة بين 1 و99 فقط", () => {
  assert.equal(MAX_CART_QUANTITY, 99);
  assert.equal(parseCartQuantity(1), 1);
  assert.equal(parseCartQuantity(99), 99);
  assert.equal(parseCartQuantity(" 42 "), 42);
  assert.equal(parseCartQuantity("7"), 7);

  for (const invalid of [
    0,
    -1,
    100,
    1.5,
    "0",
    "100",
    "01x",
    "1e2",
    "",
    " ",
    null,
    undefined,
    true,
    NaN,
    Number.POSITIVE_INFINITY,
    {},
  ]) {
    assert.equal(parseCartQuantity(invalid), null, `قيمة غير صالحة: ${String(invalid)}`);
  }
});

test("مرجع بند السلة: منتج UUID وخيار اختياري UUID", () => {
  assert.deepEqual(parseCartItemRef({ productId: PRODUCT_ID }), {
    ok: true,
    productId: PRODUCT_ID,
    variantId: null,
  });
  assert.deepEqual(parseCartItemRef({ productId: PRODUCT_ID, variantId: null }), {
    ok: true,
    productId: PRODUCT_ID,
    variantId: null,
  });
  assert.deepEqual(parseCartItemRef({ productId: PRODUCT_ID, variantId: VARIANT_ID }), {
    ok: true,
    productId: PRODUCT_ID,
    variantId: VARIANT_ID,
  });

  for (const badProduct of [undefined, null, "", "abc", 123]) {
    const result = parseCartItemRef({ productId: badProduct });
    assert.equal(result.ok, false);
  }

  for (const badVariant of ["", "abc", 123, true]) {
    const result = parseCartItemRef({ productId: PRODUCT_ID, variantId: badVariant });
    assert.equal(result.ok, false);
  }
});

test("حصر الكمية حسب المخزون وسقف السلة", () => {
  assert.equal(clampCartQuantity(5, 3), 3);
  assert.equal(clampCartQuantity(5, 10), 5);
  assert.equal(clampCartQuantity(100, 500), 99);
  assert.equal(clampCartQuantity(100, 50), 50);
  assert.equal(clampCartQuantity(1, 0), 0);
  assert.equal(clampCartQuantity(1, -5), 0);
  assert.equal(clampCartQuantity(5, 2.9), 2);
  assert.equal(clampCartQuantity(5.9, 10), 5);
  assert.equal(clampCartQuantity(Number.NaN, 10), 0);
  assert.equal(clampCartQuantity(5, Number.POSITIVE_INFINITY), 0);
});

test("وسم المتغير يُبنى من المقاس واللون بلا فراغات زائدة", () => {
  assert.equal(buildVariantLabel("M", "أسود"), "M · أسود");
  assert.equal(buildVariantLabel(" L ", null), "L");
  assert.equal(buildVariantLabel(null, "وردي"), "وردي");
  assert.equal(buildVariantLabel(null, undefined), "");
  assert.equal(buildVariantLabel("", "  "), "");
});

test("إعدادات Cookie سلة الزائر HttpOnly وآمنة", () => {
  const production = guestCartCookieOptions(true);
  assert.equal(GUEST_CART_COOKIE, "awael_guest_cart");
  assert.deepEqual(production, {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: GUEST_CART_COOKIE_MAX_AGE_SECONDS,
  });
  assert.equal(guestCartCookieOptions(false).secure, false);
  assert.equal(production.maxAge, 60 * 60 * 24 * 30);
});
