import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import type { CartLine } from "../src/lib/cart/types.ts";
import {
  WHATSAPP_ORDER_MAX_QUANTITY,
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  openWhatsAppOrder,
} from "../src/lib/cart/whatsapp.ts";
import { STORE } from "../src/lib/constants.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

type LineOptions = {
  readonly name?: string;
  readonly price?: number;
  readonly inStock?: boolean;
  readonly variantLabel?: string;
  readonly priceDelta?: number;
  readonly quantity?: number;
  readonly maxQuantity?: number;
  readonly available?: boolean;
  readonly lineTotal?: number;
};

const BASE_PRODUCT: CartLine["product"] = {
  id: "demo-001",
  slug: "abaya-floral-applique",
  name: "عباية سوداء بتطريز زهري",
  subtitle: "عبايات سوداء",
  category: "abayas",
  price: 32_500,
  rating: 0,
  reviews: 0,
  inStock: true,
  art: "abaya",
  tone: "ink",
  imageUrl: "/images/abayas/product-floral-applique.webp",
};

function makeLine(options: LineOptions = {}): CartLine {
  const product: CartLine["product"] = {
    ...BASE_PRODUCT,
    ...(options.name !== undefined ? { name: options.name } : {}),
    ...(options.price !== undefined ? { price: options.price } : {}),
    ...(options.inStock !== undefined ? { inStock: options.inStock } : {}),
  };

  const variant =
    options.variantLabel !== undefined
      ? {
          id: "variant-001",
          label: options.variantLabel,
          priceDelta: options.priceDelta ?? 0,
        }
      : undefined;

  const quantity = options.quantity ?? 1;
  const unitPrice = product.price + (variant?.priceDelta ?? 0);

  return {
    product,
    ...(variant ? { variant } : {}),
    quantity,
    lineTotal: options.lineTotal ?? unitPrice * quantity,
    maxQuantity: options.maxQuantity ?? 99,
    available: options.available ?? true,
    stockAdjusted: false,
  };
}

test("رسالة واتساب: منتج واحد بلا خيار يعرض الاسم والكمية والسعر والإجمالي", () => {
  const result = buildWhatsAppOrderMessage([makeLine()]);

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.match(result.message, /عباية سوداء بتطريز زهري/);
  assert.match(result.message, /الكمية: 1/);
  assert.match(result.message, /سعر الوحدة: 32,500 ر\.ي/);
  assert.match(result.message, /إجمالي البند: 32,500 ر\.ي/);
  assert.match(result.message, /الإجمالي النهائي: 32,500 ر\.ي/);
  assert.match(result.message, /عدد القطع: 1/);
  assert.doesNotMatch(result.message, /اللون والمقاس/);
  assert.doesNotMatch(result.message, /undefined|null|demo-001/);
  assert.equal(result.total, 32_500);
  assert.equal(result.count, 1);
});

test("رسالة واتساب: عدة منتجات مع لون ومقاس وإجماليات صحيحة", () => {
  const lines = [
    makeLine({
      name: "عباية سوداء بتطريز زهري",
      variantLabel: "M · أسود",
      priceDelta: 1_500,
      quantity: 2,
    }),
    makeLine({
      name: "عباية سوداء بكسرات وأكمام واسعة",
      price: 29_500,
      quantity: 1,
    }),
  ];
  const result = buildWhatsAppOrderMessage(lines);

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.match(result.message, /1\) عباية سوداء بتطريز زهري/);
  assert.match(result.message, /اللون والمقاس: M · أسود/);
  assert.match(result.message, /الكمية: 2/);
  assert.match(result.message, /سعر الوحدة: 34,000 ر\.ي/);
  assert.match(result.message, /إجمالي البند: 68,000 ر\.ي/);
  assert.match(result.message, /2\) عباية سوداء بكسرات وأكمام واسعة/);
  assert.match(result.message, /الكمية: 1/);
  assert.match(result.message, /سعر الوحدة: 29,500 ر\.ي/);
  assert.match(result.message, /إجمالي البند: 29,500 ر\.ي/);
  assert.match(result.message, /الإجمالي النهائي: 97,500 ر\.ي/);
  assert.match(result.message, /عدد القطع: 3/);

  const firstIndex = result.message.indexOf("1)");
  const secondIndex = result.message.indexOf("2)");
  assert.ok(firstIndex >= 0 && secondIndex > firstIndex);
  assert.equal(result.total, 97_500);
  assert.equal(result.count, 3);
});

test("رسالة واتساب: الخيار الفارغ أو المسافات لا تترك حقولاً ناقصة", () => {
  const result = buildWhatsAppOrderMessage([makeLine({ variantLabel: "   ", priceDelta: 0 })]);

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.doesNotMatch(result.message, /اللون والمقاس/);
  assert.doesNotMatch(result.message, /undefined|null/);
  assert.doesNotMatch(result.message, /  \n/);
});

test("رابط واتساب: يستخدم الرقم المركزي ويرمّز العربية والرموز بالكامل", () => {
  const lines = [
    makeLine({
      name: 'عباية "سوداء" & تطريز 100% #جديد',
      variantLabel: "L · أسود",
      priceDelta: 500,
      quantity: 2,
    }),
  ];
  const result = buildWhatsAppOrderUrl(lines, STORE.whatsappUrl);

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.equal(STORE.whatsappUrl, "https://wa.me/967774598155");
  assert.ok(result.url.startsWith(`${STORE.whatsappUrl}?text=`));
  assert.equal(result.url, `${STORE.whatsappUrl}?text=${encodeURIComponent(result.message)}`);
  assert.match(result.url, /%D8%B9/);
  assert.match(result.url, /%26/);
  assert.match(result.url, /%23/);
  assert.match(result.url, /%25/);
  assert.doesNotMatch(result.url, /[\u0600-\u06FF]/);

  const parsed = new URL(result.url);
  assert.equal(parsed.origin + parsed.pathname, STORE.whatsappUrl);
  assert.equal(parsed.searchParams.get("text"), result.message);
});

test("السلة الفارغة: لا رسالة ولا رابط ولا فتح لواتساب", () => {
  const message = buildWhatsAppOrderMessage([]);
  assert.equal(message.ok, false);
  if (!message.ok) {
    assert.equal(message.reason, "empty");
    assert.match(message.error, /سلتك فارغة/);
  }

  const url = buildWhatsAppOrderUrl([], STORE.whatsappUrl);
  assert.equal(url.ok, false);
  if (!url.ok) {
    assert.equal(url.reason, "empty");
    assert.equal("url" in url, false);
  }

  let opened: string | null = null;
  const openedResult = openWhatsAppOrder([], {
    whatsappUrl: STORE.whatsappUrl,
    openUrl: (value) => {
      opened = value;
    },
  });
  assert.equal(openedResult.ok, false);
  assert.equal(opened, null);
});

test("المنتج غير المتاح: يمنع الإتمام برسالة واضحة", () => {
  const unavailableCases = [makeLine({ available: false }), makeLine({ inStock: false })];

  for (const line of unavailableCases) {
    const result = buildWhatsAppOrderMessage([line]);
    assert.equal(result.ok, false);
    if (!result.ok) {
      assert.equal(result.reason, "unavailable");
      assert.match(result.error, /عباية سوداء بتطريز زهري/);
      assert.match(result.error, /غير متاح/);
    }

    let opened = false;
    const openedResult = openWhatsAppOrder([line], {
      whatsappUrl: STORE.whatsappUrl,
      openUrl: () => {
        opened = true;
      },
    });
    assert.equal(openedResult.ok, false);
    assert.equal(opened, false);
  }
});

test("الكميات والأسعار والإجماليات غير الصالحة تمنع الإتمام", () => {
  const invalidQuantities = [
    0,
    -1,
    1.5,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    WHATSAPP_ORDER_MAX_QUANTITY + 1,
  ];

  for (const quantity of invalidQuantities) {
    const result = buildWhatsAppOrderMessage([makeLine({ quantity })]);
    assert.equal(result.ok, false, `كمية غير صالحة: ${String(quantity)}`);
    if (!result.ok) assert.equal(result.reason, "invalid");
  }

  const exceedsMax = buildWhatsAppOrderMessage([makeLine({ quantity: 3, maxQuantity: 2 })]);
  assert.equal(exceedsMax.ok, false);
  if (!exceedsMax.ok) assert.equal(exceedsMax.reason, "invalid");

  const badPrice = buildWhatsAppOrderMessage([makeLine({ price: Number.NaN })]);
  assert.equal(badPrice.ok, false);
  if (!badPrice.ok) assert.equal(badPrice.reason, "invalid");

  const negativeUnit = buildWhatsAppOrderMessage([
    makeLine({ price: 1_000, variantLabel: "M", priceDelta: -2_000 }),
  ]);
  assert.equal(negativeUnit.ok, false);
  if (!negativeUnit.ok) assert.equal(negativeUnit.reason, "invalid");

  const mismatchedTotal = buildWhatsAppOrderMessage([makeLine({ quantity: 2, lineTotal: 32_500 })]);
  assert.equal(mismatchedTotal.ok, false);
  if (!mismatchedTotal.ok) {
    assert.equal(mismatchedTotal.reason, "invalid");
    assert.match(mismatchedTotal.error, /غير مطابق/);
  }

  const emptyName = buildWhatsAppOrderMessage([makeLine({ name: "   " })]);
  assert.equal(emptyName.ok, false);
  if (!emptyName.ok) assert.equal(emptyName.reason, "invalid");

  const badBaseUrl = buildWhatsAppOrderUrl([makeLine()], "https://example.com/not-whatsapp");
  assert.equal(badBaseUrl.ok, false);
  if (!badBaseUrl.ok) assert.equal(badBaseUrl.reason, "invalid");
});

test("فتح واتساب لا يعدّل السلة ولا يمسحها ولا يؤكد الطلب", () => {
  const lines = Object.freeze([
    Object.freeze(makeLine({ variantLabel: "M · أسود", priceDelta: 1_500 })),
  ]);
  const before = JSON.stringify(lines);
  const openedUrls: string[] = [];

  const result = openWhatsAppOrder(lines, {
    whatsappUrl: STORE.whatsappUrl,
    openUrl: (url) => {
      openedUrls.push(url);
    },
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;

  assert.deepEqual(openedUrls, [result.url]);
  assert.equal(JSON.stringify(lines), before);
  assert.equal(result.url.startsWith(`${STORE.whatsappUrl}?text=`), true);

  const sheet = readFileSync(join(ROOT, "src/components/layout/cart-sheet.tsx"), "utf8");
  assert.match(sheet, /openWhatsAppOrder\(/);
  assert.match(sheet, /whatsappUrl:\s*STORE\.whatsappUrl/);
  assert.doesNotMatch(sheet, /clearCart|clearCartAction/);
  assert.doesNotMatch(sheet, /toast\.success\(/);
  assert.doesNotMatch(sheet, /تم إرسال الطلب|تم تأكيد الطلب|قيد التفعيل/);
  assert.doesNotMatch(sheet, /wa\.me\/\d+/);
});
