import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  defaultCategoryHref,
  isSafeCategoryLinkUrl,
  normalizeCategoryLinkUrl,
  resolveCategoryHref,
} from "../src/lib/catalog/category-link.ts";
import { parseCategoryWriteInput } from "../src/lib/admin/validation.ts";
import { resolveHomeCategories } from "../src/lib/home-categories.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("روابط الأقسام: تقبل المسارات الداخلية الصحيحة فقط", () => {
  for (const valid of [
    "/abayas",
    "/abayas?category=black-abayas",
    "/search?q=silk",
    "/products/abaya-half-moon",
    "/abayas#departments",
    "/abayas?category=black-abayas&sort=price-asc",
  ]) {
    assert.equal(isSafeCategoryLinkUrl(valid), true, `يجب قبول المسار: ${valid}`);
    assert.equal(normalizeCategoryLinkUrl(valid), valid);
  }
});

test("روابط الأقسام: ترفض الروابط الخارجية وjavascript والبروتوكولات الخطرة", () => {
  for (const invalid of [
    "",
    "   ",
    "abayas",
    "//evil.com",
    "//evil.com/path",
    "https://evil.com",
    "http://evil.com/abayas",
    "javascript:alert(1)",
    "JAVASCRIPT:void(0)",
    "/javascript:alert(1)",
    "/https://evil.com",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "/\\evil.com",
    "/abayas\nSet-Cookie:x=1",
    "/abayas\tfoo",
    `/${"a".repeat(200)}`,
  ]) {
    assert.equal(isSafeCategoryLinkUrl(invalid), false, `يجب رفض الرابط: ${JSON.stringify(invalid)}`);
    assert.equal(resolveCategoryHref("black-abayas", invalid), defaultCategoryHref("black-abayas"));
  }

  assert.equal(isSafeCategoryLinkUrl(" /abayas"), false);
  assert.equal(isSafeCategoryLinkUrl("/abayas "), false);
  assert.equal(normalizeCategoryLinkUrl(" /abayas "), "/abayas");
});

test("تحقق القسم الإداري: يطبّع linkUrl الفارغ ويقبل الداخلي ويرفض غير الآمن", () => {
  const empty = parseCategoryWriteInput({
    name: "عبايات سوداء",
    slug: "black-abayas",
    description: "وصف قصير",
    linkUrl: "   ",
    sortOrder: 10,
    isActive: true,
  });
  assert.equal(empty.ok, true);
  if (empty.ok) {
    assert.equal(empty.data.linkUrl, null);
  }

  const valid = parseCategoryWriteInput({
    name: "عبايات سوداء",
    slug: "black-abayas",
    linkUrl: "/abayas?category=black-abayas&sort=newest",
    sortOrder: 10,
    isActive: true,
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.linkUrl, "/abayas?category=black-abayas&sort=newest");
  }

  const unsafe = parseCategoryWriteInput({
    name: "عبايات سوداء",
    slug: "black-abayas",
    linkUrl: "javascript:alert(1)",
    sortOrder: 10,
    isActive: true,
  });
  assert.equal(unsafe.ok, false);
  if (!unsafe.ok) {
    assert.ok(unsafe.fieldErrors.linkUrl);
  }

  const external = parseCategoryWriteInput({
    name: "عبايات سوداء",
    slug: "black-abayas",
    linkUrl: "https://example.com",
    sortOrder: 10,
    isActive: true,
  });
  assert.equal(external.ok, false);
  if (!external.ok) {
    assert.ok(external.fieldErrors.linkUrl);
  }
});

test("أقسام الرئيسية: تستخدم linkUrl الآمن وتعود للافتراضي عند غيابه أو عدم أمانه", () => {
  const result = resolveHomeCategories(
    [
      {
        slug: "black-abayas",
        name: "عبايات سوداء",
        department: "abayas",
        description: "تشكيلة يومية",
        linkUrl: "/search?q=black",
        isActive: true,
      },
      {
        slug: "colored-abayas",
        name: "عبايات ملونة",
        department: "abayas",
        linkUrl: "https://evil.com",
        isActive: true,
      },
    ],
    { useDemoFallback: false, demoCategories: [] },
  );

  assert.equal(result.length, 2);
  assert.equal(result[0]?.href, "/search?q=black");
  assert.equal(result[0]?.description, "تشكيلة يومية");
  assert.equal(result[1]?.href, "/abayas?category=colored-abayas");
});

test("نموذج القسم والخدمة وmigration: معاينة فورية وصلاحيات الأدمن وإبطال الكاش", () => {
  const form = read("src/components/admin/category-form.tsx");
  assert.match(form, /id="category-link-url"/);
  assert.match(form, /معاينة البطاقة قبل الحفظ/);
  assert.match(form, /previewHref/);
  assert.match(form, /previewName/);
  assert.match(form, /previewDescription/);
  assert.match(form, /<ProductArt art=\{state\.department === "daraa" \? "daraa" : "abaya"\} tone="ink" \/>/);

  const service = read("src/lib/admin/service.ts");
  assert.match(service, /link_url: data\.linkUrl/);
  assert.match(service, /revalidateCatalogCache\(\)/);
  assert.match(service, /const auth = await getAdminContext\(\)/);

  const migration = read("supabase/migrations/20261226210000_category_link_url.sql");
  assert.match(migration, /add column if not exists link_url text/);
  assert.match(migration, /categories_link_url_valid/);
  assert.match(migration, /link_url like '\/%'/);
  assert.match(migration, /link_url not like '\/\/%'/);
});
