import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  ALLOWED_ORDER_TRANSITIONS,
  ORDER_SOURCE_VALUES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_VALUES,
  getNextOrderStatuses,
  isOrderSourceValue,
  isOrderStatusValue,
  isValidOrderStatusTransition,
} from "../src/lib/admin/order-status.ts";
import {
  MANUAL_ORDER_LIMITS,
  parseAdminOrderFilters,
  parseManualOrderInput,
  sanitizeOrderSearchQuery,
} from "../src/lib/admin/validation.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

const PRODUCT_ID = "AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA";
const VARIANT_ID = "BBBBBBBB-BBBB-4BBB-8BBB-BBBBBBBBBBBB";

const VALID_MANUAL_ORDER = {
  customerName: "  عميلة تجريبية  ",
  customerPhone: "  777000111  ",
  customerEmail: "  customer@example.com ",
  shippingAddress: "  صنعاء - شارع الزبيري  ",
  city: "  صنعاء ",
  notes: "  اتصال قبل التوصيل ",
  paymentMethod: "bank_transfer",
  items: [
    { productId: PRODUCT_ID, variantId: VARIANT_ID, quantity: "2", unitPrice: 1, price: 1 },
    { productId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab", variantId: null, quantity: 1 },
  ],
  total: 1,
  subtotal: 1,
};

test("حالات الطلب: المصفوفة المعتمدة بدون إلغاء بعد الشحن وبدون إعادة تفعيل", () => {
  assert.deepEqual(ORDER_STATUS_VALUES, [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
  ]);
  assert.deepEqual(ORDER_SOURCE_VALUES, ["online", "manual"]);
  assert.deepEqual(ALLOWED_ORDER_TRANSITIONS, {
    pending: ["confirmed", "cancelled"],
    confirmed: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: ["returned"],
    cancelled: [],
    returned: [],
  });

  for (const status of ORDER_STATUS_VALUES) {
    assert.ok(ORDER_STATUS_LABELS[status].length > 0);
  }

  assert.deepEqual(getNextOrderStatuses("pending"), ["confirmed", "cancelled"]);
  assert.deepEqual(getNextOrderStatuses("shipped"), ["delivered"]);
  assert.deepEqual(getNextOrderStatuses("cancelled"), []);
  assert.deepEqual(getNextOrderStatuses("returned"), []);

  assert.equal(isValidOrderStatusTransition("pending", "confirmed"), true);
  assert.equal(isValidOrderStatusTransition("processing", "shipped"), true);
  assert.equal(isValidOrderStatusTransition("delivered", "returned"), true);

  const rejectedPairs: Array<[Parameters<typeof isValidOrderStatusTransition>[0], Parameters<typeof isValidOrderStatusTransition>[1]]> = [
    ["pending", "processing"],
    ["pending", "delivered"],
    ["confirmed", "shipped"],
    ["processing", "delivered"],
    ["shipped", "cancelled"],
    ["delivered", "cancelled"],
    ["cancelled", "pending"],
    ["cancelled", "confirmed"],
    ["returned", "delivered"],
    ["returned", "pending"],
    ["returned", "cancelled"],
  ];

  for (const [from, to] of rejectedPairs) {
    assert.equal(
      isValidOrderStatusTransition(from, to),
      false,
      `الانتقال ${from} -> ${to} يجب أن يكون مرفوضاً`,
    );
  }

  assert.equal(isOrderStatusValue("processing"), true);
  assert.equal(isOrderStatusValue("unknown"), false);
  assert.equal(isOrderStatusValue(null), false);
  assert.equal(isOrderSourceValue("manual"), true);
  assert.equal(isOrderSourceValue("store"), false);
});

test("بحث وتصفية الطلبات: تنظيف مدخلات PostgREST وقيم التصفية غير الصالحة", () => {
  const cleaned = sanitizeOrderSearchQuery("  AW-123, (test):*%_\"'\\  ");
  assert.doesNotMatch(cleaned, /[%_,()"'\\*.:]/);
  assert.equal(cleaned.length <= 60, true);
  assert.equal(sanitizeOrderSearchQuery(undefined), "");

  assert.deepEqual(
    parseAdminOrderFilters({
      q: "  عميلة  ",
      status: "processing",
      source: "manual",
    }),
    { query: "عميلة", status: "processing", orderSource: "manual" },
  );

  assert.deepEqual(
    parseAdminOrderFilters({
      q: ["  AW-1,2  ", "ignored"],
      status: ["shipped", "delivered"],
      source: ["online", "manual"],
    }),
    { query: "AW-1 2", status: "shipped", orderSource: "online" },
  );

  assert.deepEqual(
    parseAdminOrderFilters({
      status: "not-a-status",
      source: "not-a-source",
      q: "x".repeat(80),
    }),
    { query: "x".repeat(60), status: "all", orderSource: "all" },
  );
});

test("الطلب اليدوي: تطبيع الحقول وتجاهل الأسعار والإجماليات المرسلة من العميل", () => {
  const parsed = parseManualOrderInput(VALID_MANUAL_ORDER);

  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  assert.deepEqual(parsed.data, {
    customerName: "عميلة تجريبية",
    customerPhone: "777000111",
    customerEmail: "customer@example.com",
    shippingAddress: "صنعاء - شارع الزبيري",
    city: "صنعاء",
    notes: "اتصال قبل التوصيل",
    paymentMethod: "bank_transfer",
    items: [
      {
        productId: PRODUCT_ID.toLowerCase(),
        variantId: VARIANT_ID.toLowerCase(),
        quantity: 2,
      },
      {
        productId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaab",
        variantId: null,
        quantity: 1,
      },
    ],
  });

  const serialized = JSON.stringify(parsed.data);
  assert.equal(serialized.includes("unitPrice"), false);
  assert.equal(serialized.includes("price"), false);
  assert.equal(serialized.includes("total"), false);
  assert.equal(serialized.includes("subtotal"), false);

  const minimal = parseManualOrderInput({
    customerName: "عميلة",
    customerPhone: "777",
    customerEmail: "   ",
    shippingAddress: "عدن",
    city: "   ",
    notes: "",
    paymentMethod: "cod",
    items: [{ productId: PRODUCT_ID, variantId: "   ", quantity: 1 }],
  });

  assert.equal(minimal.ok, true);
  if (minimal.ok) {
    assert.equal(minimal.data.customerEmail, null);
    assert.equal(minimal.data.city, null);
    assert.equal(minimal.data.notes, null);
    assert.equal(minimal.data.items[0].variantId, null);
  }
});

test("الطلب اليدوي: رفض الحقول والبنود غير الصالحة برسائل مرتبطة بالحقول", () => {
  const notObject = parseManualOrderInput(null);
  assert.equal(notObject.ok, false);
  if (!notObject.ok) {
    assert.ok(notObject.fieldErrors._form);
  }

  const empty = parseManualOrderInput({});
  assert.equal(empty.ok, false);
  if (!empty.ok) {
    for (const key of [
      "customerName",
      "customerPhone",
      "shippingAddress",
      "paymentMethod",
      "items",
    ]) {
      assert.ok(empty.fieldErrors[key], `يجب إظهار خطأ للحقل ${key}`);
    }
  }

  const invalid = parseManualOrderInput({
    customerName: "أ".repeat(MANUAL_ORDER_LIMITS.customerName + 1),
    customerPhone: "1".repeat(MANUAL_ORDER_LIMITS.customerPhone + 1),
    customerEmail: "not-an-email",
    shippingAddress: "ع".repeat(MANUAL_ORDER_LIMITS.shippingAddress + 1),
    city: "م".repeat(MANUAL_ORDER_LIMITS.city + 1),
    notes: "ن".repeat(MANUAL_ORDER_LIMITS.notes + 1),
    paymentMethod: "cash",
    items: [
      { productId: "bad-id", variantId: "bad-variant", quantity: "0" },
      { productId: PRODUCT_ID, quantity: "100" },
      { productId: PRODUCT_ID, quantity: 1.5 },
      { productId: PRODUCT_ID, quantity: "abc" },
    ],
  });

  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    for (const key of [
      "customerName",
      "customerPhone",
      "customerEmail",
      "shippingAddress",
      "city",
      "notes",
      "paymentMethod",
      "items.0.productId",
      "items.0.variantId",
      "items.0.quantity",
      "items.1.quantity",
      "items.2.quantity",
      "items.3.quantity",
    ]) {
      assert.ok(invalid.fieldErrors[key], `يجب إظهار خطأ للحقل ${key}`);
    }
  }

  const tooMany = parseManualOrderInput({
    ...VALID_MANUAL_ORDER,
    items: Array.from({ length: MANUAL_ORDER_LIMITS.itemsMax + 1 }, () => ({
      productId: PRODUCT_ID,
      quantity: 1,
    })),
  });
  assert.equal(tooMany.ok, false);
  if (!tooMany.ok) {
    assert.ok(tooMany.fieldErrors.items);
  }
});

test("خدمة الطلبات والواجهات: server-only وصلاحيات الأدمن وعدم كشف الأسرار", () => {
  const ordersService = read("src/lib/admin/orders.ts");
  assert.match(ordersService, /^\s*import\s+["']server-only["']/m);

  const exportedBlocks = [...ordersService.matchAll(/export\s+async\s+function\s+(\w+)\s*\(/g)].map(
    (match, index, all) => {
      const start = match.index ?? 0;
      const end = index + 1 < all.length ? (all[index + 1].index ?? ordersService.length) : ordersService.length;
      return { name: match[1], block: ordersService.slice(start, end) };
    },
  );

  assert.deepEqual(
    exportedBlocks.map((block) => block.name),
    [
      "listAdminOrders",
      "getAdminOrder",
      "listManualOrderProductOptions",
      "createAdminManualOrder",
      "transitionAdminOrderStatus",
    ],
  );

  for (const block of exportedBlocks) {
    assert.match(block.block, /getAdminContext\(\)/, `${block.name} لا تتحقق من صلاحية الأدمن`);
    assert.match(block.block, /if \(!auth\.ok\)/, `${block.name} لا تتعامل مع فشل الصلاحية`);
  }

  assert.match(ordersService, /\.from\("orders"\)/);
  assert.match(ordersService, /\.from\("order_items"\)/);
  assert.match(ordersService, /\.from\("order_status_history"\)/);
  assert.match(ordersService, /rpc\("create_manual_order_atomic"/);
  assert.match(ordersService, /rpc\("transition_order_status_atomic"/);
  assert.match(ordersService, /parseManualOrderInput\(rawInput\)/);
  assert.match(ordersService, /isValidOrderStatusTransition\(/);
  assert.doesNotMatch(
    ordersService,
    /getSupabaseAdminClient|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|service_role|console\./,
  );

  // لا تُرسل أي أسعار أو إجماليات محسوبة من العميل إلى قاعدة البيانات.
  assert.doesNotMatch(ordersService, /p_items[\s\S]{0,300}unit_price/);
  assert.doesNotMatch(ordersService, /itemsPayload[\s\S]{0,120}price\s*:/);

  const actions = read("src/lib/admin/actions.ts");
  assert.match(actions, /export async function createManualOrderAction\(/);
  assert.match(actions, /export async function transitionOrderStatusAction\(/);
  assert.match(actions, /createAdminManualOrder\(/);
  assert.match(actions, /transitionAdminOrderStatus\(/);

  const manualForm = read("src/components/admin/manual-order-form.tsx");
  assert.match(manualForm, /"use client"/);
  assert.match(manualForm, /parseManualOrderInput\(/);
  assert.match(manualForm, /createManualOrderAction\(/);
  assert.match(manualForm, /fieldErrors/);
  assert.doesNotMatch(manualForm, /@\/lib\/admin\/service|@\/lib\/admin\/auth|@\/lib\/supabase\//);

  const filters = read("src/components/admin/order-filters.tsx");
  assert.match(filters, /"use client"/);
  assert.match(filters, /ORDER_STATUS_LABELS/);
  assert.match(filters, /ORDER_SOURCE_LABELS/);

  const statusActions = read("src/components/admin/order-status-actions.tsx");
  assert.match(statusActions, /"use client"/);
  assert.match(statusActions, /getNextOrderStatuses\(/);
  assert.match(statusActions, /transitionOrderStatusAction\(/);
  assert.match(statusActions, /DialogTitle/);

  for (const page of [
    "src/app/admin/orders/page.tsx",
    "src/app/admin/orders/new/page.tsx",
    "src/app/admin/orders/[id]/page.tsx",
  ]) {
    const content = read(page);
    assert.match(content, /guardAdminPage\(/, `${page} لا يستدعي بوابة الأدمن`);
    assert.match(content, /AdminAccessDenied/, `${page} لا يعرض رفض الوصول`);
  }

  const listPage = read("src/app/admin/orders/page.tsx");
  assert.match(listPage, /OrderFilters/);
  assert.match(listPage, /listAdminOrders\(/);
  assert.match(listPage, /href="\/admin\/orders\/new"/);

  const newPage = read("src/app/admin/orders/new/page.tsx");
  assert.match(newPage, /ManualOrderForm/);
  assert.match(newPage, /listManualOrderProductOptions\(/);

  const detailPage = read("src/app/admin/orders/[id]/page.tsx");
  assert.match(detailPage, /getAdminOrder\(/);
  assert.match(detailPage, /OrderStatusActions/);

  const layout = read("src/app/admin/layout.tsx");
  assert.match(layout, /<AdminNavLinks \/>/);

  const navLinks = read("src/components/admin/admin-nav-links.tsx");
  assert.match(navLinks, /href:\s*"\/admin\/orders"/);
  assert.match(navLinks, /الطلبات/);
});

test("migration الطلبات: خصائص غير مدمرة، إجراءات ذرية محمية، وحارس كتابة", () => {
  const sql = read("supabase/migrations/20261226120000_admin_orders.sql");

  assert.match(sql, /add column if not exists order_source text not null default 'online'/);
  assert.match(sql, /add column if not exists stock_deducted boolean not null default false/);
  assert.match(sql, /add column if not exists stock_restored_at timestamptz/);
  assert.match(sql, /order_source in \('online', 'manual'\)/);
  assert.match(sql, /stock_restored_at is null or stock_deducted = false/);
  assert.match(sql, /create or replace function public\.create_manual_order_atomic\(/);
  assert.match(sql, /create or replace function public\.transition_order_status_atomic\(/);
  assert.match(sql, /create or replace function public\.guard_order_writes\(/);
  assert.match(sql, /create trigger orders_guard_writes/);

  assert.match(sql, /if auth\.uid\(\) is null or not public\.is_admin\(\)/);
  assert.equal((sql.match(/not public\.is_admin\(\)/g) ?? []).length >= 2, true);
  assert.match(sql, /revoke all on function public\.create_manual_order_atomic\([\s\S]*?from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.create_manual_order_atomic\([\s\S]*?to authenticated;/);
  assert.match(sql, /revoke all on function public\.transition_order_status_atomic\([\s\S]*?from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.transition_order_status_atomic\([\s\S]*?to authenticated;/);

  assert.match(sql, /if p_new_status = 'processing' and not v_stock_deducted then/);
  assert.match(sql, /elsif p_new_status = 'cancelled'[\s\S]*?and v_stock_deducted[\s\S]*?and v_stock_restored_at is null then/);
  assert.match(sql, /set_config\('app\.order_transition_rpc', 'on', true\)/);
  assert.match(sql, /وmigration جاهزة محلياً ولم تُطبَّق على Supabase Production|لم تُطبَّق على Supabase Production/);
  assert.doesNotMatch(sql, /drop table|drop column|truncate/i);
});
