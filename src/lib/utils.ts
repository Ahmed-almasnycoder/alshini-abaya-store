import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** دمج أصناف Tailwind بأمان مع حل التعارضات. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const amountFormatter = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export const CURRENCY_LABEL = "ر.ي";

/**
 * تنسيق مبلغ بالريال اليمني.
 * المبالغ أعداد صحيحة بوحدة 1 ريال، ولا تُعرض كسور عشرية.
 */
export function formatPrice(amount: number): string {
  return `${amountFormatter.format(amount)} ${CURRENCY_LABEL}`;
}

/** تنسيق رقم عربي بفواصل آلاف لاتينية. */
export function formatNumber(value: number): string {
  return amountFormatter.format(value);
}

/**
 * صياغة عدد القطع بالعربية الفصحى المبسّطة.
 * 1: قطعة واحدة · 2: قطعتان · 3–10: قطع · 11 فأكثر: قطعة.
 */
export function formatItemCount(count: number): string {
  if (count === 1) return "قطعة واحدة";
  if (count === 2) return "قطعتان";
  if (count >= 3 && count <= 10) return `${formatNumber(count)} قطع`;
  return `${formatNumber(count)} قطعة`;
}

const dateTimeFormatter = new Intl.DateTimeFormat("ar-YE-u-nu-latn", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Aden",
});

/** تنسيق تاريخ ووقت الطلبات بتوقيت اليمن مع أرقام لاتينية. */
export function formatDateTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return dateTimeFormatter.format(date);
}

/** تحويل نص إلى slug لاتيني آمن (للروابط لاحقًا). */
export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^\p{L}\p{N}-]+/gu, "")
    .replace(/-+/g, "-");
}
