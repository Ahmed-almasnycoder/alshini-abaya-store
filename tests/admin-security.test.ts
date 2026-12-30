import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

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

function exportedFunctionBlocks(source: string): Array<{ name: string; block: string }> {
  const matches = [...source.matchAll(/export\s+async\s+function\s+(\w+)\s*\(/g)];
  return matches.map((match, index) => {
    const start = match.index ?? 0;
    const end =
      index + 1 < matches.length ? (matches[index + 1].index ?? source.length) : source.length;
    return { name: match[1], block: source.slice(start, end) };
  });
}

test("لوحة الإدارة: الطبقة الخادمية server-only والعملاء لا يستوردون الخدمات أو الأسرار", () => {
  for (const file of [
    "src/lib/admin/auth.ts",
    "src/lib/admin/cache.ts",
    "src/lib/admin/page-guard.ts",
    "src/lib/admin/service.ts",
    "src/lib/admin/orders.ts",
    "src/app/api/admin/products/[id]/images/route.ts",
  ]) {
    assert.match(
      read(file),
      /^\s*import\s+["']server-only["']/m,
      `${file} يجب أن يبدأ بـ server-only`,
    );
  }

  const adminSourceFiles = walk("src", (file) => /\.(ts|tsx)$/.test(file)).filter(
    (file) =>
      file.startsWith("src/lib/admin/") ||
      file.startsWith("src/components/admin/") ||
      file.startsWith("src/app/admin/") ||
      file.startsWith("src/app/api/admin/"),
  );
  assert.ok(adminSourceFiles.length >= 15, "يجب العثور على ملفات لوحة الإدارة للفحص");

  const clientFiles = adminSourceFiles.filter((file) => /^\s*["']use client["']/.test(read(file)));
  assert.ok(clientFiles.length >= 5, "يجب العثور على مكوّنات عميل الإدارة");

  const forbiddenInAdminClient = [
    "@/lib/admin/service",
    "@/lib/admin/orders",
    "@/lib/admin/auth",
    "@/lib/admin/cache",
    "@/lib/admin/page-guard",
    "@/lib/supabase/admin",
    "@/lib/supabase/server",
    "@/lib/env.server",
    "@/lib/storage/payment-proof-url",
    "@/lib/storage/payment-proof-upload",
    "SUPABASE_SECRET_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "getSupabaseAdminClient",
    "getSupabaseServerClient",
    '"server-only"',
    "'server-only'",
  ];

  for (const file of clientFiles) {
    const content = read(file);
    for (const token of forbiddenInAdminClient) {
      assert.equal(
        content.includes(token),
        false,
        `${file}: رمز سيرفري غير مسموح في مكوّن عميل (${token})`,
      );
    }
  }

  const clientUpload = read("src/lib/admin/client-upload.ts");
  assert.match(clientUpload, /^\s*["']use client["']/);
  for (const token of forbiddenInAdminClient) {
    assert.equal(clientUpload.includes(token), false, `client-upload.ts يحتوي ${token}`);
  }
  assert.doesNotMatch(clientUpload, /console\./);
  assert.match(clientUpload, /export function validateSelectedImageFile/);
  assert.match(clientUpload, /export async function optimizeImageForUpload/);
  assert.match(clientUpload, /export function uploadProductImageWithProgress/);
  assert.match(clientUpload, /XMLHttpRequest/);
  assert.match(clientUpload, /\/api\/admin\/products\//);
  assert.match(clientUpload, /FORM|FormData/);
  assert.match(clientUpload, /PRODUCT_IMAGE_MAX_BYTES/);

  const productForm = read("src/components/admin/product-form.tsx");
  assert.match(productForm, /"use client"/);
  assert.match(productForm, /parseProductWriteInput\(/);
  assert.match(productForm, /validateSelectedImageFile\(/);
  assert.match(productForm, /optimizeImageForUpload\(/);
  assert.match(productForm, /uploadProductImageWithProgress\(/);
  assert.match(productForm, /saveProductAction\(/);
  assert.match(productForm, /await saveProductAction\(input\)/);
  assert.match(productForm, /fieldErrors/);
  assert.match(productForm, /required/);
  assert.match(productForm, /disabled=\{controlsBusy\}/);

  const imageManager = read("src/components/admin/product-image-manager.tsx");
  assert.match(imageManager, /"use client"/);
  assert.match(imageManager, /MAX_PRODUCT_IMAGES/);
  assert.match(imageManager, /PRODUCT_IMAGE_ACCEPT/);
  assert.match(imageManager, /onDrop/);
  assert.match(imageManager, /onSetExistingPrimary/);
  assert.match(imageManager, /onMoveExisting/);
  assert.match(imageManager, /onDeleteExisting/);
  assert.match(imageManager, /onReplaceExisting/);
  assert.match(imageManager, /DialogTitle/);
  assert.match(imageManager, /object-contain|media-frame/);
});

test("لوحة الإدارة: كل عملية خادمية تتحقق من دور الأدمن عبر getAdminContext", () => {
  const service = read("src/lib/admin/service.ts");
  const blocks = exportedFunctionBlocks(service);

  for (const name of [
    "getAdminProduct",
    "getAdminCategory",
    "listAdminCategories",
    "listAdminProducts",
    "quickUpdateAdminProduct",
    "saveAdminCategory",
    "saveAdminProduct",
    "setAdminCategoryActive",
    "setAdminProductPublished",
    "deleteAdminCategoryImage",
    "deleteAdminProduct",
    "deleteAdminProductImage",
    "setPrimaryAdminProductImage",
    "reorderAdminProductImages",
    "updateAdminProductImageColor",
    "uploadAdminCategoryImage",
    "uploadProductImageForAdmin",
  ]) {
    const entry = blocks.find((block) => block.name === name);
    assert.ok(entry, `الدالة الخادمية ${name} مفقودة`);
    assert.match(entry.block, /getAdminContext\(\)/, `${name} لا تتحقق من صلاحية الأدمن`);
    assert.match(entry.block, /if \(!auth\.ok\)/, `${name} لا تتعامل مع فشل الصلاحية`);
  }

  assert.equal(blocks.length, 17, "يجب فحص جميع الدوال الخادمية المصدّرة");
  assert.doesNotMatch(service, /SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|service_role/);
  assert.doesNotMatch(service, /getSupabaseAdminClient|getSupabaseBrowserClient|console\./);

  const auth = read("src/lib/admin/auth.ts");
  assert.match(auth, /getCurrentUser\(\)/);
  assert.match(auth, /getSupabaseServerClient\(\)/);
  assert.match(auth, /from\("profiles"\)/);
  assert.match(auth, /select\("role"\)/);
  assert.match(auth, /eq\("id", user\.id\)/);
  assert.match(auth, /data\.role !== "admin"/);
  assert.match(auth, /code: "unauthenticated"/);
  assert.match(auth, /code: "forbidden"/);
  assert.doesNotMatch(auth, /getSupabaseAdminClient|SUPABASE_SECRET_KEY|console\./);

  const actions = read("src/lib/admin/actions.ts");
  assert.match(actions, /^\s*["']use server["']/);
  for (const match of actions.matchAll(/^export\s+(?!async\s+function\b)(.+)$/gm)) {
    assert.fail(`تصدير غير مسموح في Server Actions: ${match[0]}`);
  }
  for (const name of [
    "saveProductAction",
    "setProductPublishedAction",
    "deleteProductAction",
    "deleteProductImageAction",
    "setPrimaryProductImageAction",
    "reorderProductImagesAction",
    "saveCategoryAction",
    "setCategoryActiveAction",
    "deleteCategoryImageAction",
    "uploadCategoryImageAction",
    "createManualOrderAction",
    "transitionOrderStatusAction",
  ]) {
    assert.match(actions, new RegExp(`export async function ${name}\\(`));
  }
  assert.match(actions, /saveAdminProduct\(/);
  assert.doesNotMatch(actions, /getSupabaseAdminClient|SUPABASE_SECRET_KEY|console\./);

  const pageGuard = read("src/lib/admin/page-guard.ts");
  assert.match(pageGuard, /redirect\(`\/login\?next=\$\{encodeURIComponent\(nextPath\)\}`\)/);
  assert.match(pageGuard, /if \(auth\.ok\)/);

  const proxy = read("src/proxy.ts");
  assert.match(proxy, /pathname === "\/admin" \|\| pathname\.startsWith\("\/admin\/"\)/);
  assert.match(proxy, /if \(!user && isProtected\)/);
  assert.match(proxy, /loginUrl\.pathname = "\/login"/);

  for (const page of [
    "src/app/admin/products/page.tsx",
    "src/app/admin/products/new/page.tsx",
    "src/app/admin/products/[id]/edit/page.tsx",
    "src/app/admin/categories/page.tsx",
    "src/app/admin/categories/new/page.tsx",
    "src/app/admin/categories/[id]/edit/page.tsx",
    "src/app/admin/orders/page.tsx",
    "src/app/admin/orders/new/page.tsx",
    "src/app/admin/orders/[id]/page.tsx",
  ]) {
    const content = read(page);
    assert.match(content, /guardAdminPage\(/, `${page} لا يستدعي بوابة الأدمن`);
    assert.match(content, /AdminAccessDenied/, `${page} لا يعرض رفض الوصول`);
  }
});

test("لوحة الإدارة: رفع الصور عبر Route Handler محمي ويُتحقق من الملف قبل التخزين", () => {
  const route = read("src/app/api/admin/products/[id]/images/route.ts");

  assert.match(route, /export async function POST\(/);
  assert.doesNotMatch(
    route,
    /export async function (GET|PUT|PATCH|DELETE|HEAD|OPTIONS)\(/,
    "مسارات غير مصرح بها في رافع الصور",
  );
  assert.match(route, /await connection\(\)/);
  assert.match(route, /"Cache-Control": "private, no-store"/);

  const authIndex = route.indexOf("getAdminContext()");
  const formDataIndex = route.indexOf("request.formData()");
  assert.ok(authIndex > -1 && formDataIndex > -1);
  assert.ok(authIndex < formDataIndex, "يجب التحقق من الأدمن قبل قراءة الملف المرفوع");
  assert.match(route, /if \(!auth\.ok\)/);

  assert.match(route, /PRODUCT_IMAGE_MAX_BYTES/);
  assert.match(route, /PRODUCT_IMAGE_MIME_TYPES/);
  assert.match(route, /file\.size === 0/);
  assert.match(route, /file\.size > PRODUCT_IMAGE_MAX_BYTES/);
  assert.match(route, /uploadProductImageForAdmin\(id, \{/);
  assert.match(route, /bytes,/);
  assert.match(route, /fileName: file\.name/);
  assert.match(route, /declaredMimeType: file\.type \|\| undefined/);
  assert.match(route, /isPrimary: formData\.get\("isPrimary"\) === "true"/);
  assert.doesNotMatch(route, /getSupabaseAdminClient|SUPABASE_SECRET_KEY|console\./);

  const service = read("src/lib/admin/service.ts");
  assert.match(service, /validateProductImageFile\(\{/);
  assert.match(service, /buildProductImageStoragePath\(productId, validation\.extension, fileId\)/);
  assert.match(service, /from\(PRODUCT_IMAGE_BUCKET\)\s*\.upload\(storagePath, input\.bytes/);
  assert.match(service, /upsert:\s*false/);
  assert.match(service, /MAX_PRODUCT_IMAGES/);
  assert.match(service, /\.remove\(\[storagePath\]\)/);
});

test("لوحة الإدارة: التحقق من الملكية ومنع حذف المنتجات المرتبطة بطلبات", () => {
  const service = read("src/lib/admin/service.ts");

  const deleteProduct = exportedFunctionBlocks(service).find(
    (block) => block.name === "deleteAdminProduct",
  );
  assert.ok(deleteProduct);
  assert.match(deleteProduct.block, /from\("order_items"\)/);
  assert.match(deleteProduct.block, /\.eq\("product_id", productId\)/);
  assert.match(deleteProduct.block, /"has_orders"/);
  assert.match(deleteProduct.block, /isOwnedProductImagePath\(productId, path\)/);
  assert.doesNotMatch(deleteProduct.block, /getSupabaseAdminClient|SUPABASE_SECRET_KEY/);

  const orderCheckIndex = deleteProduct.block.indexOf('from("order_items")');
  const deleteIndex = deleteProduct.block.indexOf('.from("products")\n    .delete()');
  assert.ok(orderCheckIndex > -1);
  assert.ok(deleteIndex > orderCheckIndex, "فحص الطلبات يجب أن يسبق حذف المنتج");

  const deleteImage = exportedFunctionBlocks(service).find(
    (block) => block.name === "deleteAdminProductImage",
  );
  assert.ok(deleteImage);
  assert.match(deleteImage.block, /isOwnedProductImagePath\(productId, image\.storage_path\)/);
  assert.match(deleteImage.block, /\.remove\(\[image\.storage_path\]\)/);
  const ownershipIndex = deleteImage.block.indexOf("isOwnedProductImagePath");
  const imageDeleteIndex = deleteImage.block.indexOf('.from("product_images")\n    .delete()');
  assert.ok(ownershipIndex > -1 && imageDeleteIndex > ownershipIndex);

  const saveProduct = exportedFunctionBlocks(service).find(
    (block) => block.name === "saveAdminProduct",
  );
  assert.ok(saveProduct);
  assert.match(saveProduct.block, /parseProductWriteInput\(rawInput\)/);
  assert.match(saveProduct.block, /const data = parsed\.data/);
  assert.match(saveProduct.block, /price: data\.price/);
  assert.match(saveProduct.block, /stock_quantity: data\.stockQuantity/);
  assert.match(saveProduct.block, /from\("categories"\)/);

  const validation = read("src/lib/admin/validation.ts");
  assert.match(validation, /ما يرسله العميل من حقول إضافية/);
  assert.match(validation, /rating|reviews/);
  assert.match(
    validation,
    /isPublished:\s*z\.unknown\(\)\.optional\(\)\.transform\(\(value\) => value === true\)/,
  );
  assert.match(validation, /const nameField = z\.preprocess\(/);
  assert.match(validation, /trimmedString\(value\)/);
});

test("لوحة الإدارة: migration ترتيب الظهور جاهزة وغير مطبقة تلقائياً", () => {
  const sql = read("supabase/migrations/20261220120000_admin_product_sort_order.sql");
  assert.match(sql, /add column if not exists sort_order integer not null default 0/);
  assert.match(sql, /constraint products_sort_order_non_negative check \(sort_order >= 0\)/);
  assert.match(
    sql,
    /create index if not exists products_sort_order_idx\s+on public\.products \(sort_order asc, created_at desc\)/,
  );
  assert.match(sql, /لم تُطبَّق على Supabase Production/);
  assert.doesNotMatch(sql, /drop table|drop column|truncate/i);

  const databaseTypes = read("src/types/database.ts");
  assert.match(databaseTypes, /sort_order: number;/);
});

test("إدارة الأقسام: حماية المسار الجذري ورفع صور الأقسام داخل category-images", () => {
  const service = read("src/lib/admin/service.ts");

  const saveCategory = exportedFunctionBlocks(service).find(
    (block) => block.name === "saveAdminCategory",
  );
  assert.ok(saveCategory);
  assert.match(saveCategory.block, /parseCategoryWriteInput\(rawInput\)/);
  assert.match(saveCategory.block, /التصنيف الجذري/);
  assert.match(saveCategory.block, /department:\s*targetDepartment/);

  const setActive = exportedFunctionBlocks(service).find(
    (block) => block.name === "setAdminCategoryActive",
  );
  assert.ok(setActive);
  assert.match(setActive.block, /لا يمكن إخفاء التصنيف الجذري/);

  const upload = exportedFunctionBlocks(service).find(
    (block) => block.name === "uploadAdminCategoryImage",
  );
  assert.ok(upload);
  assert.match(upload.block, /validateProductImageFile\(input\)/);
  assert.match(upload.block, /buildCategoryImageStoragePath\(/);
  assert.match(upload.block, /from\(CATEGORY_IMAGE_BUCKET\)/);
  assert.match(upload.block, /\.remove\(\[storagePath\]\)/);
  assert.match(upload.block, /التصنيف الجذري/);
  assert.match(upload.block, /isOwnedCategoryImagePath\(categoryId, oldPath\)/);

  const deleteImage = exportedFunctionBlocks(service).find(
    (block) => block.name === "deleteAdminCategoryImage",
  );
  assert.ok(deleteImage);
  assert.match(deleteImage.block, /isOwnedCategoryImagePath\(categoryId, row\.image_path\)/);
  assert.match(deleteImage.block, /image_path:\s*null/);
  assert.match(deleteImage.block, /التصنيف الجذري/);

  const form = read("src/components/admin/category-form.tsx");
  assert.match(form, /saveCategoryAction/);
  assert.match(form, /uploadCategoryImageAction/);
  assert.match(form, /deleteCategoryImageAction/);
  assert.match(form, /CATEGORY_IMAGE_MAX_BYTES/);
});
