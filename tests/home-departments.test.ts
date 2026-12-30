import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { resolveHomeCategories, type HomeCategoryItem } from "../src/lib/home-categories.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

const DEMO_FALLBACK: readonly HomeCategoryItem[] = [
  {
    slug: "black-abayas",
    name: "عبايات سوداء",
    href: "/abayas?category=black-abayas",
    imageUrl: "/images/abayas/product-floral-applique.webp",
    imageAlt: "عباية سوداء",
    art: "abaya",
    tone: "ink",
  },
];

test("أقسام الرئيسية: تعرض المنشورة فقط وتستبعد الجذر abayas والأقسام المخفية", () => {
  const result = resolveHomeCategories(
    [
      { slug: "abayas", name: "العبايات", department: "abayas", isActive: true },
      {
        slug: "black-abayas",
        name: "عبايات سوداء",
        department: "abayas",
        imageUrl: "https://example.supabase.co/storage/v1/object/public/category-images/a/1.webp",
        isActive: true,
      },
      { slug: "hidden-cat", name: "قسم مخفي", department: "abayas", isActive: false },
      { slug: "cosmetics", name: "تجميل", department: "cosmetics", isActive: true },
      { slug: "colored-abayas", name: "عبايات ملونة", department: "abayas" },
    ],
    { useDemoFallback: false, demoCategories: DEMO_FALLBACK },
  );

  assert.equal(result.length, 2);
  assert.deepEqual(
    result.map((c) => c.slug),
    ["black-abayas", "colored-abayas"],
  );
  assert.equal(result[0]?.href, "/abayas?category=black-abayas");
  assert.equal(
    result[0]?.imageUrl,
    "https://example.supabase.co/storage/v1/object/public/category-images/a/1.webp",
  );
  assert.equal(result[0]?.imageAlt, "عبايات سوداء");
  // عند غياب الصورة تبقى undefined ليُعرض ProductArt كبديل
  assert.equal(result[1]?.imageUrl, undefined);
  assert.equal(result[1]?.art, "abaya");
  assert.equal(result[1]?.tone, "rose");
});

test("أقسام الرئيسية: تعيد قائمة فارغة بدون Demo في الإنتاج أو عند تفعيل Supabase", () => {
  const result = resolveHomeCategories([], {
    useDemoFallback: false,
    demoCategories: DEMO_FALLBACK,
  });

  assert.deepEqual(result, []);
});

test("أقسام الرئيسية: تعيد HOME_CATEGORIES فقط عند تفعيل بديل المعاينة المحلي", () => {
  const result = resolveHomeCategories([], {
    useDemoFallback: true,
    demoCategories: DEMO_FALLBACK,
  });

  assert.equal(result.length, 1);
  assert.equal(result[0]?.slug, "black-abayas");
  assert.equal(result[0]?.imageUrl, "/images/abayas/product-floral-applique.webp");
});

test("مكوّن Departments: يقرأ getCatalogCategories مع حماية Demo ويعرض ProductArt عند غياب الصورة", () => {
  const departments = read("src/components/home/departments.tsx");
  assert.match(departments, /export async function Departments\(/);
  assert.match(departments, /getCatalogCategories\("abayas"\)/);
  assert.match(departments, /getCatalogCategories\("daraa"\)/);
  assert.match(departments, /!publicEnv\.supabase && isDemoFallbackAllowed\(\)/);
  assert.match(departments, /<ProductArt art=\{category\.art\} tone=\{category\.tone\} \/>/);
  assert.match(departments, /لا توجد أقسام معروضة حالياً/);

  const catalog = read("src/lib/data/catalog.ts");
  assert.match(catalog, /"use cache";/);
  assert.match(catalog, /cacheLife\("hours"\);/);
  assert.match(catalog, /cacheTag\("catalog", "categories"\);/);
  assert.match(catalog, /\.eq\("is_active", true\)/);
  assert.match(catalog, /\.neq\("slug", department\)/);
  assert.match(catalog, /getPublicStorageUrl\("category-images", category\.image_path\)/);
});
