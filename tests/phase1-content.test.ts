import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { isStockAvailable } from "../src/lib/catalog/stock.ts";
import { STORE } from "../src/lib/constants.ts";
import { isDemoFallbackAllowed } from "../src/lib/data/demo-mode.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

function walk(dir: string, accept: (filePath: string) => boolean): string[] {
  const absoluteDir = join(ROOT, dir);
  const files: string[] = [];

  for (const entry of readdirSync(absoluteDir, { withFileTypes: true })) {
    const absolutePath = join(absoluteDir, entry.name);

    if (entry.isDirectory()) {
      files.push(...walk(relative(ROOT, absolutePath), accept));
    } else if (entry.isFile() && accept(absolutePath)) {
      files.push(relative(ROOT, absolutePath).replaceAll("\\", "/"));
    }
  }

  return files;
}

test("واتساب: الرقم المعتمد مركزياً وكل الروابط تستخدم المصدر نفسه", () => {
  assert.equal(STORE.whatsapp, "967774598155");
  assert.equal(STORE.whatsappUrl, "https://wa.me/967774598155");
  assert.equal("phone" in STORE, false);
  assert.equal("email" in STORE, false);

  const constants = read("src/lib/constants.ts");
  assert.equal((constants.match(/967774598155/g) ?? []).length, 1);

  for (const file of [
    "src/components/layout/site-footer.tsx",
    "src/components/layout/mobile-menu.tsx",
    "src/components/home/contact-cta.tsx",
  ]) {
    const content = read(file);
    assert.match(content, /href=\{STORE\.whatsappUrl\}/, `${file} يستخدم رابط واتساب المركزي`);
    assert.doesNotMatch(content, /wa\.me\//, `${file} لا يكرر رابط واتساب يدوياً`);
  }
});

test("الواجهة: لا رقم واتساب تجريبي ولا هاتف أو بريد وهميان", () => {
  const files = walk("src", (file) => /\.(ts|tsx)$/.test(file));

  for (const file of files) {
    const content = read(file);
    assert.doesNotMatch(content, /967777000000/, `${file} يحتوي رقم واتساب تجريبياً`);
    assert.doesNotMatch(content, /777\s*000\s*000/, `${file} يحتوي هاتفاً وهمياً`);
    assert.doesNotMatch(content, /hello@alsini\.store/, `${file} يحتوي بريداً وهمياً`);
    assert.doesNotMatch(content, /\b(?:tel|mailto):/, `${file} يعرض وسيلة تواصل غير مؤكدة`);
  }
});

test("النصوص: إزالة وعود الدفع والإيصال والاستبدال غير المعتمدة", () => {
  const files = [
    ...walk("src/components", (file) => /\.(ts|tsx)$/.test(file)),
    "src/lib/constants.ts",
  ];
  const forbidden = [
    /تحويل بنكي/,
    /التحويل البنكي/,
    /رفع الإيصال/,
    /صورة الإيصال/,
    /الدفع عند الاستلام/,
    /استبدال خلال/,
    /استبدال مجاني/,
    /خلال 3 أيام/,
    /شحن آمن/,
    /جميع المحافظات/,
    /استرداد قيمته/,
  ];

  for (const file of files) {
    const content = read(file);
    for (const pattern of forbidden) {
      assert.doesNotMatch(content, pattern, `${file} يحتوي نصاً غير معتمد: ${pattern}`);
    }
  }

  const footer = read("src/components/layout/site-footer.tsx");
  assert.match(footer, /قناتنا على واتساب/);
  assert.match(footer, /إنستجرام/);
  assert.match(footer, /رقم الإدارة/);

  const faq = read("src/components/home/faq.tsx");
  assert.match(faq, /أرسلي طلبك عبر واتساب/);
  assert.match(faq, /نتفق معك على طريقة الدفع والتوصيل/);

  const purchasePanel = read("src/components/product/product-purchase-panel.tsx");
  assert.match(purchasePanel, /أكّدي الطلب عبر واتساب للاتفاق على الدفع والتوصيل/);
});

test("Demo fallback: مسموح في التطوير والاختبار وممنوع في Production", () => {
  assert.equal(isDemoFallbackAllowed("production"), false);
  assert.equal(isDemoFallbackAllowed("development"), true);
  assert.equal(isDemoFallbackAllowed("test"), true);
  assert.equal(isDemoFallbackAllowed(undefined), true);

  const catalog = read("src/lib/data/catalog.ts");
  assert.match(catalog, /isDemoFallbackAllowed\(\) \? getDemoCatalog\(filters\) : \[\]/);
  assert.match(
    catalog,
    /isDemoFallbackAllowed\(\) \? getDemoCatalogCategories\(department\) : \[\]/,
  );
  assert.match(catalog, /isDemoFallbackAllowed\(\) \? getDemoProductDetail\(slug\) : null/);
  assert.match(catalog, /isDemoFallbackAllowed\(\) \? getDemoFeatured\(limit, department\) : \[\]/);
  assert.match(catalog, /isDemoFallbackAllowed\(\) \? getDemoNewArrivals\(limit, department\) : \[\]/);
  assert.match(
    catalog,
    /isDemoFallbackAllowed\(\) \? getDemoDepartmentCounts\(\) : \{ abayas: 0, daraa: 0 \}/,
  );
  assert.match(catalog, /isDemoFallbackAllowed\(\) \? getDemoProductSlugs\(\) : \[\]/);
  assert.doesNotMatch(catalog, /return\s+getDemo\w+\(/);

  assert.match(read("src/lib/data/demo-fallback.ts"), /DEMO_PRODUCTS/);
});

test("المخزون: التوفر مشتق من كمية موجبة ولا يُعتبر صفر مخزون متوفراً", () => {
  for (const quantity of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    assert.equal(isStockAvailable(quantity), false, `المخزون ${quantity} غير متوفر`);
  }

  assert.equal(isStockAvailable(1), true);
  assert.equal(isStockAvailable(5), true);

  const demo = read("src/lib/data/demo-fallback.ts");
  assert.doesNotMatch(demo, /inStock:\s*true/);
  assert.match(demo, /inStock:\s*isStockAvailable\(DEMO_STOCK_QUANTITY\)/);
  assert.match(demo, /stockQuantity:\s*DEMO_STOCK_QUANTITY/);

  const mapper = read("src/lib/catalog/mapper.ts");
  assert.doesNotMatch(mapper, /stock_quantity\s*>\s*0/);
  assert.match(mapper, /isStockAvailable\(variant\.stock_quantity\)/);
  assert.match(mapper, /isStockAvailable\(row\.stock_quantity\)/);

  const purchasePanel = read("src/components/product/product-purchase-panel.tsx");
  assert.match(purchasePanel, /product\.inStock === true && product\.stockQuantity > 0/);
});
