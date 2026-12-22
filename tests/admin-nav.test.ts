import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("رابط لوحة الإدارة: يظهر للأدمن فقط من الخادم عبر getAdminContext", () => {
  const adminNav = read("src/components/layout/admin-nav.tsx");

  assert.match(adminNav, /^\s*import\s+["']server-only["']/m);
  assert.doesNotMatch(adminNav, /^\s*["']use client["']/);
  assert.match(adminNav, /import\s*\{\s*getAdminContext\s*\}\s*from\s*["']@\/lib\/admin\/auth["']/);

  const headerStart = adminNav.indexOf("export async function AdminHeaderLink");
  const mobileStart = adminNav.indexOf("export async function AdminMobileMenuItem");
  assert.notEqual(headerStart, -1);
  assert.notEqual(mobileStart, -1);

  for (const [name, start, end] of [
    ["AdminHeaderLink", headerStart, mobileStart],
    ["AdminMobileMenuItem", mobileStart, adminNav.length],
  ] as const) {
    const block = adminNav.slice(start, end);
    assert.match(block, /getAdminContext\(\)/, `${name} يجب أن يتحقق من الصلاحية خادمياً`);
    assert.match(
      block,
      /if \(!auth\.ok\) \{\s*return null;\s*\}/,
      `${name} يجب ألا يعرض شيئاً لغير الأدمن`,
    );
    assert.match(block, /href="\/admin\/products"/, `${name} يجب أن يشير إلى /admin/products`);
    assert.match(block, /إدارة المتجر/, `${name} يجب أن يحمل عنوان إدارة المتجر`);
  }
});

test("رابط لوحة الإدارة: يُمرَّر كفتحة خادمية إلى الهيدر وقائمة الجوال دون كشف الدور للعميل", () => {
  const layout = read("src/app/layout.tsx");
  const header = read("src/components/layout/site-header.tsx");
  const mobileMenu = read("src/components/layout/mobile-menu.tsx");

  assert.match(layout, /<Suspense fallback=\{null\}>\s*<AdminHeaderLink \/>\s*<\/Suspense>/);
  assert.match(layout, /<Suspense fallback=\{null\}>\s*<AdminMobileMenuItem \/>\s*<\/Suspense>/);
  assert.match(layout, /adminLink=\{/);
  assert.match(layout, /adminMobileItem=\{/);

  assert.match(header, /^\s*["']use client["']/);
  assert.match(header, /adminLink\?: React\.ReactNode/);
  assert.match(header, /adminMobileItem\?: React\.ReactNode/);
  assert.match(header, /\{adminLink\}/);
  assert.match(header, /<MobileMenu[^>]*adminItem=\{adminMobileItem\}/);
  assert.doesNotMatch(header, /getAdminContext|profiles|role\s*===/);

  assert.match(mobileMenu, /^\s*["']use client["']/);
  assert.match(mobileMenu, /adminItem\?: React\.ReactNode/);
  assert.match(mobileMenu, /\{adminItem\}/);
  assert.doesNotMatch(mobileMenu, /getAdminContext|profiles|role\s*===/);
});

test("صفحة الحساب: تعرض بطاقة إدارة المتجر للأدمن فقط وتبقي الحماية الخادمية", () => {
  const accountPage = read("src/app/account/page.tsx");

  assert.match(accountPage, /const role = profile\?\.role \?\? "customer"/);
  assert.match(
    accountPage,
    /\{role === "admin" \? \([\s\S]*?href="\/admin\/products"[\s\S]*?\) : null\}/,
  );

  for (const page of [
    "src/app/admin/products/page.tsx",
    "src/app/admin/products/new/page.tsx",
    "src/app/admin/products/[id]/edit/page.tsx",
  ]) {
    assert.match(read(page), /guardAdminPage\(/);
  }
});
