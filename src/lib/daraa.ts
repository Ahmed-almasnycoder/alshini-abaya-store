import { STORE } from "@/lib/constants";

/** معرّف قسم المنتجات في صفحة الدروع — تُضاف إليه روابط التشكيلات لتنتقل مباشرةً للنتائج. */
export const DARAA_COLLECTION_ANCHOR = "daraa-collection";

/** أوصاف احتياطية للتشكيلات عند غياب الوصف من قاعدة البيانات (مطابقة لبذور الترحيلة). */
export const DARAA_CATEGORY_DESCRIPTIONS: Readonly<Record<string, string>> = {
  "adani-daraa": "دروع عدنية منسدلة بأقمشة ناعمة ولمسات راقية.",
  "sanaani-daraa": "دروع صنعانية أصيلة بتطريز الصدرية والأكمام.",
  "occasion-daraa": "دروع سهرة ومناسبات بتفاصيل لؤلؤية وحريرية.",
  "daily-daraa": "دروع يومية مريحة بخامات خفيفة وهادئة.",
  "embroidered-daraa": "دروع فاخرة بتطريز بارز وتفاصيل دقيقة.",
  "shawl-sets": "أطقم درع مع شال متناسق لإطلالة متكاملة.",
};

/** يضيف مرساة قسم المنتجات لروابط صفحة الدروع الداخلية فقط دون المساس بالروابط المخصصة. */
export function withCollectionAnchor(href: string): string {
  if (!href.startsWith("/daraa") || href.includes("#")) {
    return href;
  }

  return `${href}#${DARAA_COLLECTION_ANCHOR}`;
}

/** رابط واتساب برسالة افتتاحية جاهزة لاستشارات الدروع. */
export function daraaWhatsappUrl(message: string): string {
  return `${STORE.whatsappUrl}?text=${encodeURIComponent(message)}`;
}
