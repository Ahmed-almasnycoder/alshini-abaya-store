import type {
  OrderSourceDb,
  OrderStatusDb,
  PaymentMethodDb,
  PaymentStatusDb,
} from "@/types/database";

/**
 * منطق حالات الطلب النقي — مشترك بين مكوّنات لوحة الإدارة والتحقق والاختبارات.
 * مصفوفة الانتقالات المعتمدة: «بدون إلغاء بعد الشحن» و«بدون إعادة مخزون للمرتجع».
 */

export const ORDER_STATUS_VALUES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const satisfies readonly OrderStatusDb[];

export const ORDER_SOURCE_VALUES = ["online", "manual"] as const satisfies readonly OrderSourceDb[];

export const ORDER_STATUS_LABELS: Record<OrderStatusDb, string> = {
  pending: "بانتظار التأكيد",
  confirmed: "مؤكد",
  processing: "قيد التجهيز",
  shipped: "تم الشحن",
  delivered: "تم التسليم",
  cancelled: "ملغي",
  returned: "مرتجع",
};

export const ORDER_SOURCE_LABELS: Record<OrderSourceDb, string> = {
  online: "طلب المتجر",
  manual: "طلب يدوي",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodDb, string> = {
  cod: "الدفع عند الاستلام",
  bank_transfer: "تحويل بنكي",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatusDb, string> = {
  unpaid: "غير مدفوع",
  awaiting_review: "بانتظار مراجعة الدفع",
  paid: "مدفوع",
  rejected: "مرفوض",
  refunded: "مسترد",
};

export const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatusDb, readonly OrderStatusDb[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

export function isOrderStatusValue(value: unknown): value is OrderStatusDb {
  return typeof value === "string" && (ORDER_STATUS_VALUES as readonly string[]).includes(value);
}

export function isOrderSourceValue(value: unknown): value is OrderSourceDb {
  return typeof value === "string" && (ORDER_SOURCE_VALUES as readonly string[]).includes(value);
}

export function getNextOrderStatuses(status: OrderStatusDb): readonly OrderStatusDb[] {
  return ALLOWED_ORDER_TRANSITIONS[status] ?? [];
}

export function isValidOrderStatusTransition(
  from: OrderStatusDb,
  to: OrderStatusDb,
): boolean {
  return getNextOrderStatuses(from).includes(to);
}
