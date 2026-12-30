import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("الصفحة الرئيسية: ترتيب الأقسام وتوحيد الدعوات دون أقسام تجريبية", () => {
  const page = read("src/app/page.tsx");
  const order = [
    "<Departments />",
    "<NewArrivals />",
    "<FeaturedProducts />",
    "<Faq />",
    "<ContactCta />",
  ];

  let previous = -1;
  for (const marker of order) {
    const position = page.indexOf(marker);
    assert.ok(position > previous, `ترتيب الصفحة الرئيسية يجب أن يتضمن ${marker} بالترتيب`);
    previous = position;
  }

  assert.doesNotMatch(page, /PromoDuo|NewsletterCta|Testimonials/);
  assert.match(read("src/components/home/contact-cta.tsx"), /href=\{STORE\.whatsappUrl\}/);
  assert.doesNotMatch(read("src/components/home/contact-cta.tsx"), /NewsletterForm/);
});

test("الصفحة الرئيسية: إطارات 2:3 تعرض الصور كاملة دون قص", () => {
  const heroArt = read("src/components/home/hero-art.tsx");
  assert.match(heroArt, /aspect-\[2\/3\]/);
  assert.match(heroArt, /className="object-contain"/);
  assert.match(heroArt, /preload/);
  assert.match(heroArt, /fetchPriority="high"/);

  for (const file of [
    "src/components/home/departments.tsx",
    "src/components/home/brand-story.tsx",
  ]) {
    const source = read(file);
    assert.match(source, /aspect-\[2\/3\]/, `${file} يستخدم إطار 2:3`);
    assert.match(source, /object-contain/, `${file} يعرض الصورة كاملة`);
  }

  const card = read("src/components/product/product-card.tsx");
  assert.match(card, /"2\/3": "aspect-\[2\/3\]"/);
  assert.match(card, /mediaAspect = "4\/5"/);
  assert.match(read("src/components/home/new-arrivals.tsx"), /mediaAspect="2\/3"/);
  assert.match(read("src/components/home/featured-products.tsx"), /mediaAspect="2\/3"/);
});

test("الصفحة الرئيسية: الأقسام المعتمدة وصور محلية موجودة في public", () => {
  const content = read("src/lib/home-content.ts");
  assert.match(content, /HOME_CATEGORIES:\s*readonly HomeCategoryItem\[\]\s*=\s*ABAYAS_SUBCATEGORIES\.map/);
  assert.match(content, /HOME_DARAA_CATEGORIES:\s*readonly HomeCategoryItem\[\]\s*=\s*DARAA_SUBCATEGORIES\.map/);

  for (const slug of ["black-abayas", "colored-abayas", "girls-abayas", "khimars", "niqabs"]) {
    assert.match(content, new RegExp(`"?${slug}"?: \\{`));
  }

  assert.doesNotMatch(content, /(?<![\w-])"?abayas"?: \{/);

  const sources = [
    content,
    read("src/data/demo/products.ts"),
  ].join("\n");
  const images = new Set(sources.match(/\/images\/abayas\/[\w.-]+/g) ?? []);
  assert.ok(images.size >= 15, `يجب ربط الصور المحلية (وجد ${images.size})`);

  for (const image of images) {
    const file = join(ROOT, "public", image);
    assert.ok(existsSync(file), `الصورة المحلية مفقودة: public${image}`);
  }

  assert.doesNotMatch(sources, /imageUrl:\s*"https?:\/\//);
});

test("الصفحة الرئيسية: الهوية العنابية وتفاصيل المنتج التجريبي تستخدم الصور المحلية", () => {
  for (const file of [
    "src/components/home/hero.tsx",
    "src/components/home/hero-art.tsx",
    "src/components/home/trust-strip.tsx",
    "src/components/home/departments.tsx",
    "src/components/home/new-arrivals.tsx",
    "src/components/home/featured-products.tsx",
    "src/components/home/brand-story.tsx",
    "src/components/home/faq.tsx",
    "src/components/home/contact-cta.tsx",
  ]) {
    const source = read(file);
    assert.doesNotMatch(source, /text-gold-|bg-gold-|border-gold-|gold-gradient/, `${file} لا يستخدم الذهبي`);
  }

  const demoFallback = read("src/lib/data/demo-fallback.ts");
  assert.match(demoFallback, /images: card\.imageUrl \? \[\{ url: card\.imageUrl, alt: product\.name \}\] : \[\]/);
  assert.match(demoFallback, /"demo-012": "khimars"/);
  assert.match(demoFallback, /"demo-013": "niqabs"/);
});
