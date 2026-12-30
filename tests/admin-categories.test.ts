import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  EMPTY_PRODUCT_SPECS,
  PRODUCT_SPEC_COLUMNS,
  isMissingColumnError,
  pickProductSpecs,
} from "../src/lib/catalog/specs.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

function exportedFunctionBlocks(source: string): Array<{ name: string; block: string }> {
  const matches = [...source.matchAll(/export\s+async\s+function\s+(\w+)\s*\(/g)];
  return matches.map((match, index) => {
    const start = match.index ?? 0;
    const end =
      index + 1 < matches.length ? (matches[index + 1].index ?? source.length) : source.length;
    return { name: match[1], block: source.slice(start, end) };
  });
}

test("إدارة الأقسام: CRUD خادمي محمي يربط القسم بالعبايات أو الدروع ويبطل الكاش", () => {
  const service = read("src/lib/admin/service.ts");
  const blocks = exportedFunctionBlocks(service);

  const list = blocks.find((block) => block.name === "listAdminCategories");
  assert.ok(list);
  assert.match(list.block, /getAdminContext\(\)/);
  assert.match(list.block, /\.in\("department", \[\.\.\.ACTIVE_DEPARTMENTS\]\)/);
  assert.match(list.block, /image_path/);
  assert.match(list.block, /order\("sort_order"/);

  const getOne = blocks.find((block) => block.name === "getAdminCategory");
  assert.ok(getOne);
  assert.match(getOne.block, /getAdminContext\(\)/);
  assert.match(getOne.block, /isDatabaseUuid\(/);
  assert.match(getOne.block, /\.in\("department", \[\.\.\.ACTIVE_DEPARTMENTS\]\)/);
  assert.match(getOne.block, /CATEGORY_IMAGE_BUCKET/);

  const save = blocks.find((block) => block.name === "saveAdminCategory");
  assert.ok(save);
  assert.match(save.block, /getAdminContext\(\)/);
  assert.match(save.block, /parseCategoryWriteInput\(rawInput\)/);
  assert.match(save.block, /department:\s*targetDepartment/);
  for (const field of ["slug: data.slug", "name: data.name", "sort_order: data.sortOrder", "is_active: data.isActive"]) {
    assert.ok(save.block.includes(field), `حفظ القسم يجب أن يكتب ${field}`);
  }
  assert.match(save.block, /\.neq\("id", id\)/);
  assert.match(save.block, /revalidateCatalogCache\(\)/);

  const actions = read("src/lib/admin/actions.ts");
  assert.match(actions, /^\s*["']use server["']/);
  assert.match(actions, /export async function saveCategoryAction\(/);
  assert.match(actions, /export async function setCategoryActiveAction\(/);
  assert.match(actions, /await saveAdminCategory\(input\)/);

  const form = read("src/components/admin/category-form.tsx");
  assert.match(form, /parseCategoryWriteInput\(/);
  for (const field of ["name", "slug", "description", "sortOrder", "isActive"]) {
    assert.match(form, new RegExp(`setField\\("${field}"`));
  }
});

test("إدارة الأقسام: الإخفاء والإظهار لا يحذف المنتجات ويحمي التصنيفات الجذرية", () => {
  const service = read("src/lib/admin/service.ts");
  const blocks = exportedFunctionBlocks(service);

  const setActive = blocks.find((block) => block.name === "setAdminCategoryActive");
  assert.ok(setActive);
  assert.match(setActive.block, /getAdminContext\(\)/);
  assert.match(setActive.block, /\.update\(\{ is_active: isActive \}\)/);
  assert.match(setActive.block, /if \(isRootCategorySlug\(row\.slug\) && !isActive\)/);
  assert.match(setActive.block, /لا يمكن إخفاء التصنيف الجذري/);
  assert.match(setActive.block, /revalidateCatalogCache\(\)/);
  assert.doesNotMatch(setActive.block, /\.delete\(/);

  const save = blocks.find((block) => block.name === "saveAdminCategory");
  assert.ok(save);
  assert.match(save.block, /isRootCategorySlug\(row\.slug\)/);

  for (const name of ["uploadAdminCategoryImage", "deleteAdminCategoryImage"]) {
    const block = blocks.find((entry) => entry.name === name);
    assert.ok(block, `الدالة ${name} مفقودة`);
    assert.match(block.block, /isRootCategorySlug\(/);
    assert.match(block.block, /التصنيف الجذري/);
  }

  const rowActions = read("src/components/admin/category-row-actions.tsx");
  assert.match(rowActions, /setCategoryActiveAction\(categoryId, !isActive\)/);
  assert.match(rowActions, /إظهار/);
  assert.match(rowActions, /إخفاء/);

  const page = read("src/app/admin/categories/page.tsx");
  assert.match(page, /!ROOT_SLUGS\.has\(c\.slug\)/);
  assert.match(page, /CategoryRowActions/);
  assert.match(page, /guardAdminPage\("\/admin\/categories"\)/);
});

test("الكتالوج: الأقسام المخفية تُستبعد من المرشحات والجذر مستبعد من قائمة الأقسام", () => {
  const catalog = read("src/lib/data/catalog.ts");

  const categoriesFn = catalog.slice(
    catalog.indexOf("export async function getCatalogCategories"),
    catalog.indexOf("async function fetchProductDetailRow"),
  );
  assert.match(categoriesFn, /\.eq\("is_active", true\)/);
  assert.match(categoriesFn, /\.eq\("department", department\)\.neq\("slug", department\)/);
  assert.match(categoriesFn, /category\.slug !== category\.department/);

  const queryFn = catalog.slice(
    catalog.indexOf("function buildCatalogQuery"),
    catalog.indexOf("async function queryCatalog"),
  );
  assert.match(queryFn, /filters\.categorySlug &&\s*\n?\s*filters\.categorySlug !== "abayas"/);
  assert.match(queryFn, /\.eq\("categories\.slug", filters\.categorySlug\)/);
  assert.match(queryFn, /\.eq\("categories\.is_active", true\)/);
  assert.match(queryFn, /query\.eq\("categories\.department", filters\.category\)/);

  const demoFallback = read("src/lib/data/demo-fallback.ts");
  const demoCategories = demoFallback.slice(
    demoFallback.indexOf("const DEMO_SUBCATEGORIES"),
    demoFallback.indexOf("export function getDemoProductDetail"),
  );
  for (const slug of ["black-abayas", "colored-abayas", "girls-abayas", "khimars", "niqabs"]) {
    assert.match(demoCategories, new RegExp(`slug: "${slug}"`));
  }
  assert.doesNotMatch(demoCategories, /slug: "abayas"/);

  const rowActions = read("src/app/admin/categories/page.tsx");
  assert.match(rowActions, /listAdminCategories\(\)/);
});

test("المنتج الحالي «عباية نصف القمر» محفوظ: الترحيلة غير مدمرة ولا تحذف أو تنقل المنتجات", () => {
  const migration = read("supabase/migrations/20261222100000_catalog_redesign_phase1.sql");

  assert.match(migration, /add column if not exists model_number text/);
  assert.match(migration, /add column if not exists fabric text/);
  assert.match(migration, /add column if not exists cut text/);
  assert.match(migration, /add column if not exists sleeve text/);
  assert.match(migration, /add column if not exists tarha text/);
  assert.match(migration, /add column if not exists image_path text/);

  assert.doesNotMatch(migration, /delete\s+from\s+public\.products/i);
  assert.doesNotMatch(migration, /truncate\s+(table\s+)?public\.products/i);
  assert.doesNotMatch(migration, /update\s+public\.products\s+set/i);
  assert.doesNotMatch(migration, /insert\s+into\s+public\.products/i);
  assert.doesNotMatch(migration, /update\s+public\.categories\s+set/i);
  assert.doesNotMatch(migration, /delete\s+from\s+public\.categories/i);
  assert.match(migration, /on conflict \(department, slug\) do nothing/);
  assert.match(migration, /لا يحذف أو يعدّل أي منتج/);
});

test("توافق ما قبل/بعد المرحلة الأولى: المواصفات الاختيارية تُقرأ بأمان وتُكتشف الأعمدة المفقودة", () => {
  assert.deepEqual(pickProductSpecs({}), EMPTY_PRODUCT_SPECS);
  assert.deepEqual(
    pickProductSpecs({
      model_number: "  SN-204 ",
      fabric: "  كريب ياباني ",
      cut: "   ",
      sleeve: null,
      tarha: undefined,
    }),
    {
      modelNumber: "SN-204",
      fabric: "كريب ياباني",
      cut: null,
      sleeve: null,
      tarha: null,
    },
  );

  assert.equal(
    isMissingColumnError(
      { code: "42703", message: 'column products.model_number does not exist' },
      PRODUCT_SPEC_COLUMNS,
    ),
    true,
  );
  assert.equal(
    isMissingColumnError(
      { code: "PGRST204", message: "Could not find the 'fabric' column of 'products' in the schema cache" },
      PRODUCT_SPEC_COLUMNS,
    ),
    true,
  );
  assert.equal(
    isMissingColumnError({ code: "42703", message: "column products.unrelated does not exist" }),
    false,
  );
  assert.equal(isMissingColumnError({ code: "57014", message: "column model_number missing" }), false);
  assert.equal(isMissingColumnError(null), false);

  const catalog = read("src/lib/data/catalog.ts");
  assert.match(catalog, /isMissingColumnError\(result\.error, PRODUCT_SPEC_COLUMNS\)/);
  assert.match(catalog, /buildCatalogQuery\(client, filters, \{ searchSpecs: false \}\)/);
  assert.match(catalog, /isMissingColumnError\(full\.error, PRODUCT_SPEC_COLUMNS\)/);
  assert.match(catalog, /PRODUCT_DETAIL_SELECT/);
  assert.match(catalog, /return buildQuery\(PRODUCT_SELECT\)/);

  const service = read("src/lib/admin/service.ts");
  assert.match(service, /isMissingColumnError\(full\.error, PRODUCT_SPEC_COLUMNS\)/);
  assert.match(service, /isMissingColumnError\(error, \["model_number"\]\)/);
  assert.match(service, /pickProductSpecs\(row\)/);

  const mapper = read("src/lib/catalog/mapper.ts");
  assert.match(mapper, /pickProductSpecs\(row\)/);

  const identityTypes = read("src/types/database.ts");
  for (const column of PRODUCT_SPEC_COLUMNS) {
    assert.match(identityTypes, new RegExp(`${column}: string \\| null;`));
  }
  assert.match(identityTypes, /image_path: string \| null;/);
});
