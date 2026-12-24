import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("واجهة الكتالوج: إزالة العبارات التسويقية المطوّلة من النصوص والعناوين", () => {
  const files = [
    "src/lib/constants.ts",
    "src/components/catalog/category-hero.tsx",
    "src/components/catalog/category-page.tsx",
    "src/components/catalog/catalog-results.tsx",
    "src/components/catalog/catalog-filters.tsx",
    "src/components/catalog/catalog-empty.tsx",
    "src/components/catalog/search-dialog.tsx",
    "src/app/abayas/page.tsx",
    "src/app/search/page.tsx",
  ];

  const forbidden = [
    "أناقة محتشمة",
    "تُنساب برقيّ",
    "يحكي حكاية",
    "كتالوج المتجر",
    "كتالوج الصيني",
    "من كتالوج",
    "تُعرض المنتجات المنشورة",
    "الأسعار والمخزون يُحدَّثان",
  ];

  for (const file of files) {
    const source = read(file);
    for (const phrase of forbidden) {
      assert.ok(!source.includes(phrase), `${file} يجب ألا يحتوي العبارة: ${phrase}`);
    }
  }
});

test("واجهة الكتالوج: زرّا التصفية والترتيب مع لوحة جانبية وقائمة منسدلة ورقائق قابلة للإزالة", () => {
  const filters = read("src/components/catalog/catalog-filters.tsx");

  assert.match(filters, /<Sheet open=\{filtersOpen\}/);
  assert.match(filters, /<SheetContent side="end">/);
  assert.match(filters, /aria-haspopup="dialog"/);
  assert.match(filters, /aria-haspopup="menu"/);
  assert.match(filters, /role="menu"/);
  assert.match(filters, /role="menuitem"/);
  assert.match(filters, /التصفية/);
  assert.match(filters, /CATALOG_SORT_LABELS\[values\.sort\]/);
  assert.match(filters, /activeFilters\.map/);
  assert.match(filters, /<X className="size-3" aria-hidden="true" \/>/);

  // الرابط يحافظ على بقية المعايير عند إزالة فلتر واحد.
  assert.match(filters, /buildHref\(basePath, values, \{ minPrice: undefined \}\)/);
  assert.match(filters, /buildHref\(basePath, values, \{ maxPrice: undefined \}\)/);
  assert.match(filters, /buildHref\(basePath, values, \{ inStockOnly: false \}\)/);
  assert.match(filters, /buildHref\(basePath, values, \{ categorySlug: undefined \}\)/);

  // لوحة التصفية تحافظ على البحث والترتيب عند الإرسال.
  assert.match(filters, /<input type="hidden" name="q" value=\{values\.search\} \/>/);
  assert.match(filters, /<input type="hidden" name="sort" value=\{values\.sort\} \/>/);
});

test("بطاقات المنتجات: نسبة 4:5 وخلفية عاجية وcontain بلا تقييمات أو مبيعات وهمية", () => {
  const card = read("src/components/product/product-card.tsx");
  assert.match(card, /aspect-\[4\/5\]/);
  assert.doesNotMatch(card, /Rating/);
  assert.doesNotMatch(card, /product\.rating|product\.reviews/);
  assert.match(card, /product\.badge !== "الأكثر مبيعاً"/);
  assert.match(card, /hover:text-burgundy-700/);

  const image = read("src/components/product/product-image.tsx");
  assert.match(image, /media-frame/);
  assert.match(image, /className="object-contain"/);
  assert.doesNotMatch(image, /data-fit="cover"/);

  const css = read("src/app/globals.css");
  assert.match(css, /@utility media-frame[\s\S]*?object-fit: contain;/);
  assert.match(css, /--color-media: #f4efe6;/);

  const panel = read("src/components/product/product-purchase-panel.tsx");
  assert.doesNotMatch(panel, /Rating|product\.rating|product\.reviews/);
  assert.match(panel, /product\.badge !== "الأكثر مبيعاً"/);
  assert.match(panel, /buttonVariant="burgundy"/);
  assert.doesNotMatch(panel, /text-gold-|border-gold-/);

  const page = read("src/app/page.tsx");
  assert.doesNotMatch(page, /Testimonials/);
});

test("الأقسام في الواجهة: روابط /abayas?category=<slug> للأقسام النشطة فقط دون الجذر", () => {
  const nav = read("src/components/catalog/category-nav.tsx");
  assert.match(nav, /href=\{`\$\{basePath\}\?category=\$\{encodeURIComponent\(category\.slug\)\}`\}/);

  const page = read("src/components/catalog/category-page.tsx");
  assert.match(page, /basePath=\{`\/\$\{category\}`\}/);

  const results = read("src/components/catalog/catalog-results.tsx");
  assert.match(results, /categorySlug: values\.categorySlug/);
  assert.match(results, /getCatalogCategories\(fixedCategory\)/);
  assert.match(results, /<CategoryNav/);

  const catalog = read("src/lib/data/catalog.ts");
  const categoriesFn = catalog.slice(
    catalog.indexOf("export async function getCatalogCategories"),
    catalog.indexOf("async function fetchProductDetailRow"),
  );
  assert.match(categoriesFn, /\.eq\("is_active", true\)/);
  assert.match(categoriesFn, /\.neq\("slug", departmentSlug\)/);

  const filters = catalog.slice(
    catalog.indexOf("function buildCatalogQuery"),
    catalog.indexOf("async function queryCatalog"),
  );
  assert.match(filters, /filters\.categorySlug && filters\.categorySlug !== "abayas"/);
  assert.match(filters, /\.eq\("categories\.is_active", true\)/);

  const demo = read("src/lib/data/demo-fallback.ts");
  assert.match(demo, /DEMO_PRODUCT_SUBCATEGORY\[product\.id\] !== filters\.categorySlug/);
});

test("إدارة الأقسام: حماية الجذر تشمل النموذج والإجراءات ولا يوجد حذف للتصنيفات", () => {
  const form = read("src/components/admin/category-form.tsx");
  assert.match(form, /const isRoot = category\?\.slug === "abayas"/);
  assert.match(form, /disabled=\{busy \|\| isRoot\}/);
  assert.match(form, /disabled=\{busy \|\| isRoot\}/);

  const actions = read("src/lib/admin/actions.ts");
  assert.doesNotMatch(actions, /deleteCategoryAction/);

  const service = read("src/lib/admin/service.ts");
  assert.doesNotMatch(service, /export async function deleteAdminCategory\s*\(/);

  const page = read("src/app/admin/categories/page.tsx");
  assert.match(page, /c\.slug !== "abayas"/);
  assert.doesNotMatch(page, /حذف القسم/);
});
