import type { CartLine } from "@/lib/cart/types";

/**
 * تجهيز طلب واتساب من عناصر السلة.
 * دوال نقية لا تتصل بالشبكة ولا تعدّل السلة ولا تنشئ طلباً مؤكداً ولا تغيّر المخزون.
 */

export const WHATSAPP_ORDER_MAX_QUANTITY = 99;

export type WhatsAppOrderFailureReason = "empty" | "unavailable" | "invalid";

export type WhatsAppOrderFailure = {
  readonly ok: false;
  readonly reason: WhatsAppOrderFailureReason;
  readonly error: string;
};

export type WhatsAppOrderMessageResult =
  | {
      readonly ok: true;
      readonly message: string;
      readonly total: number;
      readonly count: number;
    }
  | WhatsAppOrderFailure;

export type WhatsAppOrderLinkResult =
  | {
      readonly ok: true;
      readonly url: string;
      readonly message: string;
      readonly total: number;
      readonly count: number;
    }
  | WhatsAppOrderFailure;

export type OpenWhatsAppOrderOptions = {
  /** يجب تمرير الرابط المركزي `STORE.whatsappUrl` من مصدر الإعدادات. */
  readonly whatsappUrl: string;
  readonly openUrl: (url: string) => void;
};

const amountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

function formatNumber(value: number): string {
  return amountFormatter.format(value);
}

function formatAmount(value: number): string {
  return `${formatNumber(value)} ر.ي`;
}

function failure(reason: WhatsAppOrderFailureReason, error: string): WhatsAppOrderFailure {
  return { ok: false, reason, error };
}

type OrderMessageItem = {
  readonly name: string;
  readonly variantLabel: string | null;
  readonly quantity: number;
  readonly unitPrice: number;
  readonly lineTotal: number;
};

/**
 * يبني رسالة الطلب العربية من عناصر السلة بعد التحقق من صحتها.
 * يرفض السلة الفارغة والمنتجات غير المتاحة والكميات أو الأسعار أو الإجماليات غير الصالحة.
 */
export function buildWhatsAppOrderMessage(lines: readonly CartLine[]): WhatsAppOrderMessageResult {
  if (lines.length === 0) {
    return failure("empty", "سلتك فارغة؛ أضيفي منتجاً قبل متابعة الطلب عبر واتساب.");
  }

  const items: OrderMessageItem[] = [];
  let total = 0;
  let count = 0;

  for (const line of lines) {
    const name = line.product.name.trim();

    if (!name) {
      return failure("invalid", "تعذّر تجهيز الطلب: اسم أحد المنتجات غير متوفر.");
    }

    if (!line.available || line.product.inStock === false) {
      return failure(
        "unavailable",
        `المنتج «${name}» غير متاح حالياً؛ أزيليه من السلة قبل متابعة الطلب عبر واتساب.`,
      );
    }

    const { quantity, maxQuantity } = line;

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > WHATSAPP_ORDER_MAX_QUANTITY) {
      return failure(
        "invalid",
        `كمية المنتج «${name}» غير صالحة؛ يجب أن تكون عدداً صحيحاً بين 1 و${WHATSAPP_ORDER_MAX_QUANTITY}.`,
      );
    }

    if (!Number.isFinite(maxQuantity) || maxQuantity < 1 || quantity > maxQuantity) {
      return failure(
        "invalid",
        `كمية المنتج «${name}» تتجاوز المتاح في السلة؛ عدّلي الكمية قبل متابعة الطلب.`,
      );
    }

    const priceDelta = line.variant?.priceDelta ?? 0;
    const unitPrice = line.product.price + priceDelta;

    if (
      !Number.isFinite(line.product.price) ||
      !Number.isFinite(priceDelta) ||
      !Number.isFinite(unitPrice) ||
      !Number.isInteger(unitPrice) ||
      unitPrice < 0
    ) {
      return failure("invalid", `سعر المنتج «${name}» غير صالح؛ تعذّر تجهيز الطلب.`);
    }

    const expectedLineTotal = unitPrice * quantity;

    if (
      !Number.isFinite(line.lineTotal) ||
      !Number.isInteger(line.lineTotal) ||
      line.lineTotal !== expectedLineTotal
    ) {
      return failure(
        "invalid",
        `إجمالي المنتج «${name}» غير مطابق للسعر والكمية؛ حدّثي السلة وحاولي مجدداً.`,
      );
    }

    const variantLabel = line.variant?.label.trim() ?? "";

    items.push({
      name,
      variantLabel: variantLabel || null,
      quantity,
      unitPrice,
      lineTotal: line.lineTotal,
    });

    total += line.lineTotal;
    count += quantity;
  }

  const itemBlocks = items.map((item, index) => {
    const rows = [
      `${index + 1}) ${item.name}`,
      ...(item.variantLabel ? [`   اللون والمقاس: ${item.variantLabel}`] : []),
      `   الكمية: ${formatNumber(item.quantity)}`,
      `   سعر الوحدة: ${formatAmount(item.unitPrice)}`,
      `   إجمالي البند: ${formatAmount(item.lineTotal)}`,
    ];

    return rows.join("\n");
  });

  const message = [
    "مرحباً، أود تأكيد طلبي من الصيني للعبايات:",
    "",
    itemBlocks.join("\n\n"),
    "",
    `الإجمالي النهائي: ${formatAmount(total)}`,
    `عدد القطع: ${formatNumber(count)}`,
    "",
    "يرجى تأكيد الطلب والاتفاق معي على الدفع والتوصيل.",
  ].join("\n");

  return { ok: true, message, total, count };
}

/**
 * يبني رابط واتساب النهائي برسالة مرمّزة عبر `encodeURIComponent`.
 * يجب تمرير `STORE.whatsappUrl` من المصدر المركزي حتى لا يُكرر الرقم في المكونات.
 */
export function buildWhatsAppOrderUrl(
  lines: readonly CartLine[],
  whatsappUrl: string,
): WhatsAppOrderLinkResult {
  const result = buildWhatsAppOrderMessage(lines);

  if (!result.ok) {
    return result;
  }

  const baseUrl = whatsappUrl.trim().replace(/\/+$/, "");

  if (!/^https:\/\/wa\.me\/\d+$/.test(baseUrl)) {
    return failure("invalid", "رابط واتساب غير صالح؛ تعذّر تجهيز الطلب.");
  }

  return {
    ok: true,
    url: `${baseUrl}?text=${encodeURIComponent(result.message)}`,
    message: result.message,
    total: result.total,
    count: result.count,
  };
}

/**
 * يتحقق من السلة ويفتح رابط واتساب عند نجاح التحقق فقط.
 * لا يمسح السلة ولا يسجّل طلباً؛ فتح الرابط لا يعني إرساله أو تأكيده.
 */
export function openWhatsAppOrder(
  lines: readonly CartLine[],
  options: OpenWhatsAppOrderOptions,
): WhatsAppOrderLinkResult {
  const result = buildWhatsAppOrderUrl(lines, options.whatsappUrl);

  if (result.ok) {
    options.openUrl(result.url);
  }

  return result;
}
