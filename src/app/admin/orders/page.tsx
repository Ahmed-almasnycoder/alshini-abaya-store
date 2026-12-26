import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Plus } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminOrdersSkeleton } from "@/components/admin/admin-skeletons";
import {
  OrderSourceBadge,
  OrderStatusBadge,
  PaymentMethodLabel,
  PaymentStatusBadge,
} from "@/components/admin/order-badges";
import { OrderFilters } from "@/components/admin/order-filters";
import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { listAdminOrders } from "@/lib/admin/orders";
import type { AdminOrderListItem } from "@/lib/admin/types";
import { parseAdminOrderFilters } from "@/lib/admin/validation";
import { formatDateTime, formatItemCount, formatNumber, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "إدارة الطلبات",
  description: "متابعة طلبات المتجر والطلبات اليدوية وإدارة حالاتها.",
  robots: { index: false, follow: false },
};

type AdminOrdersPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function OrderStatusMarkers({ order }: { readonly order: AdminOrderListItem }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <OrderStatusBadge status={order.status} />
      {order.stockRestoredAt ? (
        <span className="text-[10px] text-ink-400">أُعيد مخزونه</span>
      ) : null}
    </div>
  );
}

async function AdminOrdersContent({ searchParams }: AdminOrdersPageProps) {
  const params = await searchParams;
  const filters = parseAdminOrderFilters(params);
  const guard = await guardAdminPage("/admin/orders");

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const ordersResult = await listAdminOrders(filters);

  if (!ordersResult.ok) {
    return <FormAlert tone="error">{ordersResult.message}</FormAlert>;
  }

  const orders = ordersResult.items;
  const hasFilters = Boolean(
    filters.query || filters.status !== "all" || filters.orderSource !== "all",
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-700">
            <span className="h-px w-6 bg-gold-600/50" aria-hidden="true" />
            المبيعات
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink-950 sm:text-4xl">
            إدارة الطلبات
          </h1>
          <p className="mt-2 max-w-xl text-xs leading-6 text-ink-500">
            تابعي طلبات المتجر والطلبات اليدوية، وحدّثي حالاتها وفق المسار المعتمد.{" "}
            <span className="font-semibold text-ink-700">
              {formatNumber(orders.length)} {orders.length === 1 ? "طلب" : "طلبات"}
            </span>
          </p>
        </div>

        <Button asChild variant="gold" size="md" className="self-start sm:self-auto">
          <Link href="/admin/orders/new">
            <Plus className="size-4" aria-hidden="true" />
            إنشاء طلب يدوي
          </Link>
        </Button>
      </header>

      <OrderFilters filters={filters} />

      {orders.length === 0 ? (
        <section className="rounded-[1.6rem] border border-dashed border-ink-900/15 bg-white/65 px-6 py-14 text-center shadow-soft">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-gold-100 text-gold-700">
            <ClipboardList className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink-950">
            {hasFilters ? "لا توجد طلبات مطابقة" : "لم تُسجَّل أي طلبات بعد"}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-ink-500">
            {hasFilters
              ? "جرّبي تعديل كلمة البحث أو إزالة التصفية لعرض جميع الطلبات."
              : "ابدئي بإنشاء طلب يدوي بعد الاتفاق مع العميلة ليظهر هنا."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasFilters ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/orders">إزالة التصفية</Link>
              </Button>
            ) : null}
            <Button asChild variant="primary" size="sm">
              <Link href="/admin/orders/new">
                <Plus className="size-3.5" aria-hidden="true" />
                إنشاء طلب يدوي
              </Link>
            </Button>
          </div>
        </section>
      ) : (
        <>
          {/* جدول سطح المكتب */}
          <section className="hidden overflow-hidden rounded-[1.6rem] border border-ink-900/10 bg-white/80 shadow-soft md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] border-collapse text-right text-xs">
                <thead>
                  <tr className="bg-ivory-100/70 text-[11px] text-ink-500">
                    <th className="px-4 py-3.5 font-semibold">الطلب</th>
                    <th className="px-3 py-3.5 font-semibold">العميلة</th>
                    <th className="px-3 py-3.5 font-semibold">الحالة</th>
                    <th className="px-3 py-3.5 font-semibold">الدفع</th>
                    <th className="px-3 py-3.5 font-semibold">المصدر</th>
                    <th className="px-3 py-3.5 font-semibold">القطع</th>
                    <th className="px-3 py-3.5 font-semibold">الإجمالي</th>
                    <th className="px-3 py-3.5 font-semibold">التاريخ</th>
                    <th className="px-4 py-3.5 font-semibold">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-t border-ink-900/5 align-middle transition-colors hover:bg-ivory-50/70"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          dir="ltr"
                          className="inline-block font-mono text-[11px] font-semibold text-ink-900 transition-colors hover:text-gold-700"
                        >
                          {order.orderNumber}
                        </Link>
                        <p className="mt-1 text-[10px] text-ink-400">
                          {order.currency}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="max-w-44 truncate font-semibold text-ink-800">
                          {order.customerName}
                        </p>
                        <p dir="ltr" className="mt-0.5 text-right text-[10px] text-ink-400">
                          {order.customerPhone}
                        </p>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <OrderStatusMarkers order={order} />
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <PaymentStatusBadge status={order.paymentStatus} />
                          <span className="text-[10px] text-ink-400">
                            <PaymentMethodLabel method={order.paymentMethod} />
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <OrderSourceBadge source={order.orderSource} />
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-ink-600">
                        {formatItemCount(order.itemsCount)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap font-semibold text-ink-900">
                        {formatPrice(order.total)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-[11px] text-ink-500">
                        {formatDateTime(order.placedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Button asChild variant="outline" size="sm">
                          <Link href={`/admin/orders/${order.id}`}>التفاصيل</Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* بطاقات الجوال */}
          <ul className="grid gap-3 md:hidden">
            {orders.map((order) => (
              <li
                key={order.id}
                className="rounded-2xl border border-ink-900/10 bg-white/85 p-4 shadow-soft"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    dir="ltr"
                    className="font-mono text-xs font-bold text-ink-950"
                  >
                    {order.orderNumber}
                  </Link>
                  <OrderStatusBadge status={order.status} />
                </div>

                <div className="mt-2 space-y-1 text-[11px] text-ink-600">
                  <p className="font-semibold text-ink-800">{order.customerName}</p>
                  <p dir="ltr" className="text-right text-ink-400">
                    {order.customerPhone}
                  </p>
                  <p className="text-ink-400">{formatDateTime(order.placedAt)}</p>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <OrderSourceBadge source={order.orderSource} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                  <span className="text-[10px] text-ink-400">
                    <PaymentMethodLabel method={order.paymentMethod} />
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3 border-t border-ink-900/5 pt-3">
                  <div className="text-[11px] text-ink-500">
                    {formatItemCount(order.itemsCount)} ·{" "}
                    <span className="font-semibold text-ink-900">{formatPrice(order.total)}</span>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/admin/orders/${order.id}`}>التفاصيل</Link>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function AdminOrdersPage({ searchParams }: AdminOrdersPageProps) {
  return (
    <Suspense fallback={<AdminOrdersSkeleton />}>
      <AdminOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
