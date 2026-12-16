import assert from "node:assert/strict";
import { test } from "node:test";

import {
  isValidEmail,
  isValidPassword,
  safeRedirectPath,
  validateConfirmPasswordField,
  validateEmailField,
  validateFullNameField,
  validatePasswordField,
  validatePhoneField,
} from "../src/lib/auth/validation.ts";

test("تحقق البريد الإلكتروني وكلمة المرور", () => {
  assert.equal(isValidEmail("customer@example.com"), true);
  assert.equal(isValidEmail("  customer@example.com  "), true);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.equal(isValidEmail("a@b"), false);
  assert.equal(isValidPassword("12345678"), true);
  assert.equal(isValidPassword("1234567"), false);
});

test("رسائل حقول التسجيل تعيد خطأً واضحاً للحالات غير الصالحة", () => {
  assert.equal(validateEmailField(""), "أدخلي البريد الإلكتروني.");
  assert.ok(validateEmailField("bad"));
  assert.equal(validateEmailField("ok@example.com"), null);

  assert.equal(validatePasswordField(""), "أدخلي كلمة المرور.");
  assert.ok(validatePasswordField("short"));
  assert.equal(validatePasswordField("12345678"), null);

  assert.equal(validateFullNameField("  "), "أدخلي الاسم الكامل.");
  assert.ok(validateFullNameField("أ"));
  assert.equal(validateFullNameField("أمل عبدالله"), null);
  assert.ok(validateFullNameField("ا".repeat(121)));

  assert.equal(validatePhoneField(""), null);
  assert.equal(validatePhoneField("+967 777 000 000"), null);
  assert.ok(validatePhoneField("phone"));
  assert.ok(validatePhoneField("12345"));

  assert.equal(validateConfirmPasswordField("12345678", "12345678"), null);
  assert.ok(validateConfirmPasswordField("12345678", "87654321"));
});

test("safeRedirectPath يمنع إعادة التوجيه المفتوح", () => {
  assert.equal(safeRedirectPath("/account"), "/account");
  assert.equal(safeRedirectPath("/account?tab=orders#latest"), "/account?tab=orders#latest");
  assert.equal(safeRedirectPath("//evil.example"), "/account");
  assert.equal(safeRedirectPath("https://evil.example"), "/account");
  assert.equal(safeRedirectPath("/\\evil.example"), "/account");
  assert.equal(safeRedirectPath("/account\r\nLocation: https://evil.example"), "/account");
  assert.equal(safeRedirectPath(undefined), "/account");
  assert.equal(safeRedirectPath(""), "/account");
  assert.equal(safeRedirectPath("", "/login"), "/login");

  const longPath = `/${"a".repeat(500)}`;
  assert.equal(safeRedirectPath(longPath).length, 200);
});
