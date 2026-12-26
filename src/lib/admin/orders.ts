import "server-only";

import { logServerError } from "@/lib/supabase/errors";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type {
  Json,
  OrderItemRow,
  OrderRow,
  OrderStatusDb,
  OrderStatusHistoryRow,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";

import { getAdminContext } from "./auth";
import { PRODUCT_IMAGE_BUCKET } from "./image-validation";
import {
  ORDER_STATUS_LABELS,
  isOrderStatusValue,
  isValidOrderStatusTransition,
} from "./order-status";
import type {
  AdminActionResult,
  AdminActionResultFailure,
  AdminManualOrderProductOption,
  AdminManualOrderVariantOption,
  AdminOrderDetail,
  AdminOrderFilters,
  AdminOrderHistoryEntry,
  AdminOrderItem,
  AdminOrderListItem,
  ManualOrderCreateResult,
} from "./types";
import {
  isDatabaseUuid,
  parseManualOrderInput,
  sanitizeOrderSearchQuery,
} from "./validation";

import type { AdminItemResult, AdminListResult } from "./service";

type OrderListRow = Pick<
  OrderRow,
  | "id"
  | "order_number"
  | "customer_name"
  | "customer_phone"
  | "status"
  | "payment_status"
  | "payment_method"
  | "order_source"
  | "stock_deducted"
  | "stock_restored_at"
  | "subtotal"
  | "shipping_fee"
  | "discount_total"
  | "total"
  | "currency"
  | "placed_at"
  | "created_at"
>;

function failure(
  code: string,
  message: string,
  fieldErrors?: Readonly<Record<string, string>>,
): AdminActionResultFailure {
  return fieldErrors ? { ok: false, code, message, fieldErrors } : { ok: false, code, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function buildOrderListItem(row: OrderListRow, itemsCount: number): AdminOrderListItem {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    status: row.status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    orderSource: row.order_source,
    stockDeducted: row.stock_deducted,
    stockRestoredAt: row.stock_restored_at,
    subtotal: row.subtotal,
    shippingFee: row.shipping_fee,
    discountTotal: row.discount_total,
    total: row.total,
    currency: row.currency,
    itemsCount,
    placedAt: row.placed_at,
    createdAt: row.created_at,
  };
}

function buildVariantLabel(
  variant: Pick<ProductVariantRow, "size" | "color_name">,
): string {
  const parts = [variant.size, variant.color_name].filter(
    (part): part is string => typeof part === "string" && part.trim().length > 0,
  );

  return parts.length > 0 ? parts.join(" · ") : "خيار";
}

function mapOrderCreateError(error: {
  code?: string | null;
  message?: string | null;
}): AdminActionResultFailure {
  const message = error.message ?? "";
  const code = error.code ?? "";

  if (code === "42501" || /حساب الإدارة فقط/.test(message)) {
    return failure("forbidden", "لا تملكين صلاحية تنفيذ هذه العملية.");
  }

  if (/أحد المنتجات غير متوفر|الخيار المحدد|يرجى تحديد المقاس|لم يعد موجوداً/.test(message)) {
    return failure("invalid_input", "تحققي من المنتجات والمقاسات المحددة في الطلب.", {
      items: "أحد المنتجات أو الخيارات المحددة غير متاحة للبيع حالياً.",
    });
  }

  if (/الكمية المطلوبة غير متوفرة/.test(message)) {
    return failure("insufficient_stock", "الكمية المطلوبة غير متوفرة في المخزون.", {
      items: "راجعي الكميات المتاحة في المخزون.",
    });
  }

  if (/سعر المنتج|قيمة الطلب/.test(message)) {
    return failure("invalid_input", "تعذّر احتساب سعر الطلب؛ راجعي المنتجات المحددة.");
  }

  if (
    /اسم العميل|رقم الهاتف|عنوان التوصيل|طريقة الدفع|عناصر الطلب|أحد عناصر الطلب|عدد عناصر الطلب|كمية أو معرّف/.test(
      message,
    )
  ) {
    return failure("invalid_input", "بيانات الطلب غير صالحة. راجعي الحقول المحددة.");
  }

  return failure("save_failed", "تعذّر إنشاء الطلب اليدوي. حاولي مجدداً بعد قليل.");
}

function mapOrderTransitionError(error: {
  code?: string | null;
  message?: string | null;
}): AdminActionResultFailure {
  const message = error.message ?? "";
  const code = error.code ?? "";

  if (code === "42501" || /حساب الإدارة فقط/.test(message)) {
    return failure("forbidden", "لا تملكين صلاحية تنفيذ هذه العملية.");
  }

  if (/الطلب المطلوب غير موجود/.test(message)) {
    return failure("not_found", "الطلب المطلوب غير موجود.");
  }

  if (/الكمية المطلوبة غير متوفرة/.test(message)) {
    return failure(
      "insufficient_stock",
      "تعذّر بدء التجهيز: الكمية المطلوبة غير متوفرة في المخزون. لم يُخصم أي مخزون.",
    );
  }

  if (/أحد منتجات الطلب|أحد خيارات الطلب|لا يمكن خصم المخزون|لا يمكن إرجاع المخزون/.test(message)) {
    return failure(
      "invalid_input",
      "تعذّر تحديث الطلب لأن أحد منتجاته أو خياراته لم يعد متوفراً. لم تتغير حالة الطلب.",
    );
  }

  if (/انتقال حالة الطلب|تغيير حالة الطلب|بيانات تغيير حالة الطلب/.test(message)) {
    return failure("invalid_input", "انتقال حالة الطلب المحدد غير مسموح.");
  }

  return failure("save_failed", "تعذّر تحديث حالة الطلب. حاولي مجدداً بعد قليل.");
}

export async function listAdminOrders(
  filters: AdminOrderFilters,
): Promise<AdminListResult<AdminOrderListItem>> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const { supabase } = auth.context;

  let query = supabase
    .from("orders")
    .select(
      "id, order_number, customer_name, customer_phone, status, payment_status, payment_method, order_source, stock_deducted, stock_restored_at, subtotal, shipping_fee, discount_total, total, currency, placed_at, created_at",
    )
    .order("placed_at", { ascending: false })
    .limit(200);

  if (filters.status !== "all") {
    query = query.eq("status", filters.status);
  }

  if (filters.orderSource !== "all") {
    query = query.eq("order_source", filters.orderSource);
  }

  const search = sanitizeOrderSearchQuery(filters.query);

  if (search) {
    const pattern = `%${search}%`;
    query = query.or(
      `order_number.ilike.${pattern},customer_name.ilike.${pattern},customer_phone.ilike.${pattern}`,
    );
  }

  const { data, error } = await query;

  if (error) {
    logServerError("admin:orders-list", error);
    return failure("unavailable", "تعذّر تحميل الطلبات حالياً. حاولي تحديث الصفحة.");
  }

  const rows = (data ?? []) as unknown as OrderListRow[];

  if (rows.length === 0) {
    return { ok: true, items: [] };
  }

  const orderIds = rows.map((row) => row.id);
  const { data: itemRows, error: itemsError } = await supabase
    .from("order_items")
    .select("order_id, quantity")
    .in("order_id", orderIds);

  if (itemsError) {
    logServerError("admin:orders-list-items", itemsError);
    return failure("unavailable", "تعذّر تحميل عناصر الطلبات حالياً.");
  }

  const quantityByOrder = new Map<string, number>();

  for (const item of (itemRows ?? []) as Pick<OrderItemRow, "order_id" | "quantity">[]) {
    quantityByOrder.set(
      item.order_id,
      (quantityByOrder.get(item.order_id) ?? 0) + item.quantity,
    );
  }

  const items = rows.map((row) => buildOrderListItem(row, quantityByOrder.get(row.id) ?? 0));

  return { ok: true, items };
}

export async function getAdminOrder(idRaw: string): Promise<AdminItemResult<AdminOrderDetail>> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const orderId = idRaw.trim().toLowerCase();

  if (!isDatabaseUuid(orderId)) {
    return failure("not_found", "الطلب المطلوب غير موجود.");
  }

  const { supabase } = auth.context;

  const { data: orderRow, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) {
    logServerError("admin:orders-detail", orderError);
    return failure("unavailable", "تعذّر تحميل بيانات الطلب حالياً. حاولي مجدداً بعد قليل.");
  }

  if (!orderRow) {
    return failure("not_found", "الطلب المطلوب غير موجود.");
  }

  const [itemsResult, historyResult] = await Promise.all([
    supabase
      .from("order_items")
      .select(
        "id, order_id, product_id, variant_id, product_name, product_slug, variant_label, image_path, unit_price, quantity, line_total, created_at",
      )
      .eq("order_id", orderId)
      .order("created_at", { ascending: true }),
    supabase
      .from("order_status_history")
      .select("id, order_id, status, payment_status, note, changed_by, created_at")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true }),
  ]);

  if (itemsResult.error) {
    logServerError("admin:orders-detail-items", itemsResult.error);
    return failure("unavailable", "تعذّر تحميل عناصر الطلب حالياً.");
  }

  if (historyResult.error) {
    logServerError("admin:orders-detail-history", historyResult.error);
    return failure("unavailable", "تعذّر تحميل سجل حالات الطلب حالياً.");
  }

  const row = orderRow as OrderRow;
  const itemRows = (itemsResult.data ?? []) as OrderItemRow[];
  const historyRows = (historyResult.data ?? []) as OrderStatusHistoryRow[];

  const items: AdminOrderItem[] = itemRows.map((item) => ({
    id: item.id,
    productId: item.product_id,
    variantId: item.variant_id,
    productName: item.product_name,
    productSlug: item.product_slug,
    variantLabel: item.variant_label,
    imageUrl: item.image_path
      ? getPublicStorageUrl(PRODUCT_IMAGE_BUCKET, item.image_path)
      : null,
    unitPrice: item.unit_price,
    quantity: item.quantity,
    lineTotal: item.line_total,
  }));

  const history: AdminOrderHistoryEntry[] = historyRows.map((entry) => ({
    id: entry.id,
    status: entry.status,
    paymentStatus: entry.payment_status,
    note: entry.note,
    changedBy: entry.changed_by,
    createdAt: entry.created_at,
  }));

  const itemsCount = itemRows.reduce((total, item) => total + item.quantity, 0);

  return {
    ok: true,
    item: {
      ...buildOrderListItem(row, itemsCount),
      userId: row.user_id,
      customerEmail: row.customer_email,
      shippingAddress: row.shipping_address,
      city: row.city,
      notes: row.notes,
      updatedAt: row.updated_at,
      items,
      history,
    },
  };
}

export async function listManualOrderProductOptions(): Promise<
  AdminListResult<AdminManualOrderProductOption>
> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const { supabase } = auth.context;

  const { data, error } = await supabase
    .from("products")
    .select("id, name, slug, price, stock_quantity, is_published, is_active")
    .eq("is_published", true)
    .eq("is_active", true)
    .order("name", { ascending: true })
    .limit(500);

  if (error) {
    logServerError("admin:orders-manual-products", error);
    return failure("unavailable", "تعذّر تحميل المنتجات المتاحة للطلب اليدوي حالياً.");
  }

  const rows = (data ?? []) as Pick<
    ProductRow,
    "id" | "name" | "slug" | "price" | "stock_quantity" | "is_published" | "is_active"
  >[];

  if (rows.length === 0) {
    return { ok: true, items: [] };
  }

  const productIds = rows.map((row) => row.id);

  const [imagesResult, variantsResult] = await Promise.all([
    supabase
      .from("product_images")
      .select("id, product_id, storage_path, is_primary, sort_order")
      .in("product_id", productIds)
      .order("is_primary", { ascending: false })
      .order("sort_order", { ascending: true }),
    supabase
      .from("product_variants")
      .select("id, product_id, size, color_name, price_delta, stock_quantity, is_active")
      .in("product_id", productIds)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
  ]);

  if (imagesResult.error) {
    logServerError("admin:orders-manual-products-images", imagesResult.error);
    return failure("unavailable", "تعذّر تحميل صور المنتجات حالياً.");
  }

  if (variantsResult.error) {
    logServerError("admin:orders-manual-products-variants", variantsResult.error);
    return failure("unavailable", "تعذّر تحميل خيارات المنتجات حالياً.");
  }

  const primaryImageByProduct = new Map<string, string>();

  for (const image of (imagesResult.data ?? []) as Pick<
    ProductImageRow,
    "product_id" | "storage_path" | "is_primary" | "sort_order"
  >[]) {
    if (image.is_primary || !primaryImageByProduct.has(image.product_id)) {
      primaryImageByProduct.set(image.product_id, image.storage_path);
    }
  }

  const variantsByProduct = new Map<string, AdminManualOrderVariantOption[]>();

  for (const variant of (variantsResult.data ?? []) as Pick<
    ProductVariantRow,
    "id" | "product_id" | "size" | "color_name" | "price_delta" | "stock_quantity" | "is_active"
  >[]) {
    if (!variant.is_active) {
      continue;
    }

    const list = variantsByProduct.get(variant.product_id) ?? [];
    list.push({
      id: variant.id,
      label: buildVariantLabel(variant),
      priceDelta: variant.price_delta,
      stockQuantity: variant.stock_quantity,
    });
    variantsByProduct.set(variant.product_id, list);
  }

  const items: AdminManualOrderProductOption[] = rows.map((row) => {
    const imagePath = primaryImageByProduct.get(row.id) ?? null;

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      price: row.price,
      stockQuantity: row.stock_quantity,
      imageUrl: imagePath ? getPublicStorageUrl(PRODUCT_IMAGE_BUCKET, imagePath) : null,
      variants: variantsByProduct.get(row.id) ?? [],
    };
  });

  return { ok: true, items };
}

/**
 * إنشاء طلب يدوي للإدارة:
 * - يتحقق من الدور خادمياً ثم يتحقق من الحقول ويطبّعها.
 * - الأسعار والإجماليات تُحسب داخل دالة قاعدة البيانات الذرية من المنتجات والخيارات.
 * - لا يُخصم المخزون عند الإنشاء؛ الخصم عند الانتقال إلى «قيد التجهيز».
 */
export async function createAdminManualOrder(rawInput: unknown): Promise<ManualOrderCreateResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const parsed = parseManualOrderInput(rawInput);

  if (!parsed.ok) {
    return failure("invalid_input", "راجعي الحقول المحددة ثم أعيدي المحاولة.", parsed.fieldErrors);
  }

  const data = parsed.data;
  const itemsPayload: Json = data.items.map((item) => ({
    product_id: item.productId,
    variant_id: item.variantId,
    quantity: item.quantity,
  }));

  const { data: rpcData, error } = await auth.context.supabase.rpc("create_manual_order_atomic", {
    p_customer_name: data.customerName,
    p_customer_phone: data.customerPhone,
    p_customer_email: data.customerEmail,
    p_shipping_address: data.shippingAddress,
    p_city: data.city,
    p_notes: data.notes,
    p_payment_method: data.paymentMethod,
    p_items: itemsPayload,
  });

  if (error) {
    logServerError("admin:orders-create", error);
    return mapOrderCreateError(error);
  }

  const result = isRecord(rpcData) ? rpcData : null;
  const orderId = result && typeof result.order_id === "string" ? result.order_id : null;
  const orderNumber =
    result && typeof result.order_number === "string" ? result.order_number : null;

  if (!orderId || !orderNumber) {
    logServerError(
      "admin:orders-create-result",
      new Error("create_manual_order_atomic returned an unexpected payload"),
    );
    return failure("save_failed", "أُنشئ الطلب لكن تعذّر قراءة رقمه. راجعي قائمة الطلبات.");
  }

  return {
    ok: true,
    orderId,
    orderNumber,
    message: `تم إنشاء الطلب ${orderNumber} بنجاح.`,
  };
}

/**
 * الانتقال الذري لحالة الطلب وفق المصفوفة المعتمدة:
 * - الخصم فقط عند الانتقال إلى «قيد التجهيز» ومرة واحدة.
 * - إعادة المخزون فقط عند إلغاء طلب سبق خصمه ومرة واحدة.
 */
export async function transitionAdminOrderStatus(
  orderIdRaw: string,
  newStatusRaw: unknown,
): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return auth;
  }

  const orderId = orderIdRaw.trim().toLowerCase();

  if (!isDatabaseUuid(orderId)) {
    return failure("not_found", "الطلب المطلوب غير موجود.");
  }

  if (!isOrderStatusValue(newStatusRaw)) {
    return failure("invalid_input", "حالة الطلب المحددة غير صالحة.");
  }

  const newStatus: OrderStatusDb = newStatusRaw;
  const { supabase } = auth.context;

  const { data: current, error: currentError } = await supabase
    .from("orders")
    .select("id, status")
    .eq("id", orderId)
    .maybeSingle();

  if (currentError) {
    logServerError("admin:orders-transition-load", currentError);
    return failure("unavailable", "تعذّر تحميل حالة الطلب الحالية. حاولي مجدداً.");
  }

  if (!current) {
    return failure("not_found", "الطلب المطلوب غير موجود.");
  }

  if (!isValidOrderStatusTransition(current.status as OrderStatusDb, newStatus)) {
    return failure(
      "invalid_input",
      `انتقال حالة الطلب من «${ORDER_STATUS_LABELS[current.status as OrderStatusDb]}» إلى «${ORDER_STATUS_LABELS[newStatus]}» غير مسموح.`,
    );
  }

  const { error } = await supabase.rpc("transition_order_status_atomic", {
    p_order_id: orderId,
    p_new_status: newStatus,
  });

  if (error) {
    logServerError("admin:orders-transition", error);
    return mapOrderTransitionError(error);
  }

  return {
    ok: true,
    message: `تم تحديث حالة الطلب إلى «${ORDER_STATUS_LABELS[newStatus]}».`,
  };
}
