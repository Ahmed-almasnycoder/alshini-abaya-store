import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("نظام التصميم: العنابي لون التفاعل والتركيز مع سلم ألوان مكتمل", () => {
  const css = read("src/app/globals.css");

  assert.match(css, /--color-burgundy-400:/);
  assert.match(css, /::selection\s*\{\s*@apply bg-burgundy-200 text-ink-950;/);
  assert.match(css, /:focus-visible\s*\{\s*outline: 2px solid var\(--color-burgundy-500\);/);
  assert.match(css, /--text-2xs:/);
  assert.match(css, /@utility hairline-burgundy/);

  const layout = read("src/app/layout.tsx");
  assert.match(layout, /Tajawal\(/);
  assert.match(layout, /Cairo\(/);

  for (const [file, pattern] of [
    ["src/components/ui/input.tsx", /focus-visible:border-burgundy-500/],
    ["src/components/ui/dialog.tsx", /focus-visible:ring-burgundy-500/],
    ["src/components/ui/sheet.tsx", /focus-visible:ring-burgundy-500/],
    ["src/components/ui/accordion.tsx", /focus-visible:ring-burgundy-500/],
    ["src/components/ui/button.tsx", /focus-visible:ring-burgundy-500/],
  ] as const) {
    const source = read(file);
    assert.match(source, pattern, `${file} يجب أن يستخدم تركيز العنابي`);
    assert.doesNotMatch(source, /focus-visible:(ring|border)-gold/, `${file} لا يستخدم تركيزاً ذهبياً`);
  }
});

test("الشعار والهيدر: تباين النسخة الداكنة وأهداف لمس 44px واكتشاف الروابط النشطة", () => {
  const logo = read("src/components/layout/logo.tsx");
  assert.match(logo, /text-gold-200/);
  assert.match(logo, /text-gold-600/);
  assert.match(logo, /min-h-11/);

  const header = read("src/components/layout/site-header.tsx");
  assert.match(header, /aria-current=\{isActive \? "page" : undefined\}/);
  assert.match(header, /aria-current=\{isAccountActive \? "page" : undefined\}/);
  assert.match(header, /hashchange/);
  assert.match(header, /link\.href\.startsWith\("\/#"\)/);
  assert.match(header, /after:bg-ink-950/);
  assert.doesNotMatch(header, /after:bg-gold/);
  assert.match(header, /onClick=\{\(\) => setMenuOpen\(true\)\}[\s\S]*?className="grid size-11/);
  assert.match(header, /onClick=\{\(\) => setSearchOpen\(true\)\}[\s\S]*?className="grid size-11/);
  assert.match(header, /<WishlistHeaderButton className="size-11"/);
  assert.match(header, /<CartButton className="size-11"/);

  for (const file of ["src/components/ui/dialog.tsx", "src/components/ui/sheet.tsx"]) {
    const source = read(file);
    assert.match(source, /DialogPrimitive\.Close[^>]*size-11/, `${file} زر الإغلاق 44px`);
    assert.match(source, /focus-visible:ring-burgundy-500/);
    assert.doesNotMatch(source, /focus-visible:ring-gold/);
  }
});

test("قائمة الجوال: الأقسام الفرعية الخمسة دون الجذر مع تمييز الروابط النشطة", () => {
  const constants = read("src/lib/constants.ts");
  assert.match(
    constants,
    /export const ABAYAS_SUBCATEGORIES = \[([\s\S]*?)\] as const;/,
  );
  const subcategories = constants.match(
    /export const ABAYAS_SUBCATEGORIES = \[([\s\S]*?)\] as const;/,
  )?.[1];

  assert.ok(subcategories, "ABAYAS_SUBCATEGORIES يجب أن تكون معرّفة");
  assert.doesNotMatch(subcategories, /slug:\s*"abayas"/);

  for (const slug of ["black-abayas", "colored-abayas", "girls-abayas", "khimars", "niqabs"]) {
    assert.match(subcategories, new RegExp(`slug: "${slug}"`));
    assert.match(subcategories, new RegExp(`href: "/abayas\\?category=${slug}"`));
  }

  const menu = read("src/components/layout/mobile-menu.tsx");
  assert.match(menu, /ABAYAS_SUBCATEGORIES/);
  assert.match(menu, /href=\{category\.href\}/);
  assert.match(menu, /aria-current=\{active \? "page" : undefined\}/);
  assert.match(menu, /min-h-11/);
  assert.match(menu, /label: "حسابي", href: "\/account"/);
  assert.doesNotMatch(menu, /variant:\s*"gold"|variant="gold"/);
  assert.match(menu, /variant:\s*"burgundy"/);
  assert.match(menu, /href=\{STORE\.whatsappUrl\}/);
  assert.doesNotMatch(menu, /tel:|mailto:|STORE\.phone|STORE\.email/);
});

test("الشريط السفلي: عناصر ثابتة تشمل العبايات والدروع بلا حساب مع إبراز العنابي وaria-current", () => {
  const nav = read("src/components/layout/mobile-bottom-nav.tsx");

  assert.match(nav, /grid-cols-5/);
  assert.match(nav, /href="\/"/);
  assert.match(nav, /href="\/abayas"/);
  assert.match(nav, /href="\/daraa"/);
  assert.doesNotMatch(nav, /href="\/account"/);
  assert.doesNotMatch(nav, /<Link[^>]*href="\/search"/);

  assert.match(nav, /aria-current=\{isHome \? "page" : undefined\}/);
  assert.match(nav, /aria-current=\{isAbayas \? "page" : undefined\}/);
  assert.match(nav, /aria-current=\{isDaraa \? "page" : undefined\}/);
  assert.match(nav, /text-burgundy-700/);
  assert.doesNotMatch(nav, /text-gold-|bg-gold-|bg-rose-/);
});

test("الفوتر: إزالة تكرار التواصل وروابط مساعدة بوجهات موجودة وتسلسل عناوين صحيح", () => {
  const footer = read("src/components/layout/site-footer.tsx");
  const constants = read("src/lib/constants.ts");

  assert.equal((footer.match(/href=\{STORE\.whatsappUrl\}/g) ?? []).length, 1);
  assert.doesNotMatch(footer, /mailto:|tel:|https:\/\/wa\.me\/|STORE\.phone|STORE\.email/);
  assert.match(footer, /<h2/);
  assert.match(footer, /border-t border-ink-200 bg-ivory-200/);
  assert.match(footer, /focus-visible:outline-ink-900/);
  assert.doesNotMatch(footer, /text-gold-|bg-gold-|hover:text-gold-/);

  const helpBlock = constants.match(/help:\s*\[([\s\S]*?)\],\s*\} as const;/)?.[1] ?? "";
  assert.equal((helpBlock.match(/\/#faq/g) ?? []).length, 1);
  assert.match(helpBlock, /href: "\/account"/);
  assert.equal((helpBlock.match(/href:/g) ?? []).length, 2);

  for (const file of [
    "src/components/layout/cart-sheet.tsx",
    "src/components/layout/wishlist-sheet.tsx",
    "src/components/layout/newsletter-form.tsx",
    "src/app/not-found.tsx",
    "src/app/account/page.tsx",
  ]) {
    const source = read(file);
    assert.doesNotMatch(source, /variant: "gold"|variant="gold"/, `${file} لا يستخدم زراً ذهبياً`);
  }
  assert.equal((read("src/components/layout/cart-sheet.tsx").match(/text-\[11px\]/g) ?? []).length, 0);
  assert.equal((read("src/components/layout/wishlist-sheet.tsx").match(/text-\[11px\]/g) ?? []).length, 0);
});
