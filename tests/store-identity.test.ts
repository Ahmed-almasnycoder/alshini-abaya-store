import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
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

test("هوية المتجر: الاسم «الصيني للعبايات والدروع» والأقسام مقصورة على العبايات والدروع", () => {
  const constants = read("src/lib/constants.ts");

  assert.match(constants, /name:\s*"الصيني للعبايات والدروع"/);
  assert.match(constants, /fullName:\s*"الصيني للعبايات والدروع"/);
  assert.match(constants, /export const DEPARTMENTS[\s\S]*?slug:\s*"abayas"/);
  assert.match(constants, /export const DEPARTMENTS[\s\S]*?slug:\s*"daraa"/);
  assert.doesNotMatch(constants, /slug:\s*"cosmetics"/);
  assert.doesNotMatch(constants, /slug:\s*"accessories"/);
  assert.doesNotMatch(constants, /href:\s*"\/cosmetics"/);
  assert.doesNotMatch(constants, /href:\s*"\/accessories"/);

  const domain = read("src/types/domain.ts");
  assert.match(domain, /export type DepartmentSlug\s*=\s*"abayas"\s*\|\s*"daraa";/);
  assert.match(domain, /export type ProductArtKey\s*=\s*"abaya"\s*\|\s*"dress"\s*\|\s*"daraa";/);
});

test("المسارات المحذوفة: لا وجود لصفحتي التجميل والإكسسوارات ولا روابط لهما", () => {
  assert.equal(existsSync(join(ROOT, "src/app/cosmetics")), false);
  assert.equal(existsSync(join(ROOT, "src/app/accessories")), false);

  const textFiles = [...walk("src", (file) => /\.(ts|tsx)$/.test(file)), "README.md"];

  for (const file of textFiles) {
    const content = read(file);
    assert.doesNotMatch(content, /["'`]\/cosmetics/, `${file} يحتوي رابط /cosmetics`);
    assert.doesNotMatch(content, /["'`]\/accessories/, `${file} يحتوي رابط /accessories`);
    assert.doesNotMatch(content, /الأوائل/, `${file} يحتوي الاسم القديم`);
    assert.doesNotMatch(
      content,
      /\b(lipstick|serum|perfume|foundation|jewelry|scarf|belt)\b/,
      `${file} يحتوي رمز رسم أو منتج لقسم محذوف`,
    );
  }

  const sitemap = read("src/app/sitemap.ts");
  assert.doesNotMatch(sitemap, /cosmetics|accessories/);
  assert.match(sitemap, /\/abayas/);
});

test("الكتالوج والإدارة: استعلامات العبايات والدروع والبيانات التجريبية بلا أقسام قديمة", () => {
  const catalog = read("src/lib/data/catalog.ts");
  assert.match(catalog, /const ACTIVE_DEPARTMENTS: readonly DepartmentSlug\[\] = \["abayas", "daraa"\]/);
  assert.match(catalog, /\.in\("categories\.department", \[\.\.\.ACTIVE_DEPARTMENTS\]\)/);
  assert.doesNotMatch(catalog, /cosmetics|accessories/);

  const adminService = read("src/lib/admin/service.ts");
  assert.match(adminService, /const ACTIVE_DEPARTMENTS = \["abayas", "daraa"\] as const/);
  assert.match(adminService, /\.in\("department", \[\.\.\.ACTIVE_DEPARTMENTS\]\)/);

  const demo = read("src/data/demo/products.ts");
  const demoCount = [...demo.matchAll(/id:\s*"demo-\d+"/g)].length;
  assert.ok(demoCount >= 4);
  const activeCategoryMatches = [...demo.matchAll(/category:\s*"(?:abayas|daraa)"/g)].length;
  assert.equal(activeCategoryMatches, demoCount);
  assert.doesNotMatch(demo, /cosmetics|accessories/);

  assert.equal(existsSync(join(ROOT, "src/data/demo/products.ts")), true);
  assert.match(read("src/app/admin/products/page.tsx"), /صفحات العبايات والدروع/);
});
