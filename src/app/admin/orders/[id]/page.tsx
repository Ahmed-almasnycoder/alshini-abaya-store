import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, ImageOff, PackageX, UserRound } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminOrderDetailSkeleton } from "@/components/admin/admin-skeletons";
import {
  OrderSourceBadge,
  OrderStatusBadge,
  PaymentMethodLabel,
  PaymentStatusBadge,
} from "@/components/admin/order-badges";
import { OrderStatusActions } from "@/components/admin/order-status-actions";
import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { getAdminOrder } from "@/lib/admin/orders";
import { ORDER_STATUS_LABELS } from "@/lib/admin/order-status";
import type { AdminOrderItem } from "@/lib/admin/types";
import { formatDateTime, formatItemCount, formatPrice } from "@/lib/utils";

// صفحة الإدارة ديناميكية بالكامل (تعتمد على جلسة الأدمن وبيانات الطلب من القاعدة).
export const instant = false;

export const metadata: Metadata = {
  title: "تفاصيل الطلب",
  description: "عرض تفاصيل الطلب وتحديث حالته من لوحة إدارة الصيني للعبايات.",
  robots: { index: false, follow: false },
};

type OrderDetailPageProps = {
  params: Promise<{ id: string }>;
};

function OrderItemThumb({ item }: { readonly item: AdminOrderItem }) {
  return (
    <div className="relative aspect-[4/5] w-16 shrink-0 overflow-hidden rounded-xl border border-ink-900/10 bg-ivory-100 media-frame">
      {item.imageUrl ? (
        <Image
          src={item.imageUrl}
          alt={item.productName}
          fill
          sizes="64px"
          className="object-contain"
        />
      ) : (
        <span className="grid h-full place-items-center text-ink-300">
          <ImageOff className="size-5" aria-hidden="true" />
        </span>
      )}
    </div>
  );
}

async function OrderDetailContent({ params }: OrderDetailPageProps) {
  const { id } = await params;
  const guard = await guardAdminPage(`/admin/orders/${encodeURIComponent(id)}`);

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const orderResult = await getAdminOrder(id);

  if (!orderResult.ok) {
    if (orderResult.code === "not_found") {
      return (
        <section className="mx-auto max-w-lg rounded-[1.6rem] border border-ink-900/10 bg-white/85 px-6 py-12 text-center shadow-soft">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-ivory-200 text-ink-500">
            <PackageX className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink-950">الطلب غير موجود</h1>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-ink-500">
            ربما الرابط غير صحيح. عودي إلى قائمة الطلبات لمتابعة الإدارة.
          </p>
          <div className="mt-5">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/orders">العودة إلى قائمة الطلبات</Link>
            </Button>
          </div>
        </section>
      );
    }

    return <FormAlert tone="error">{orderResult.message}</FormAlert>;
  }

  const order = orderResult.item;
  const isTerminal = order.status === "cancelled" || order.status === "returned";

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 text-[11px] text-ink-500 transition-colors hover:text-gold-700"
          >
            <ArrowRight className="size-3.5" aria-hidden="true" />
            الطلبات
          </Link>
          <h1 className="mt-3 flex flex-wrap items-center gap-3 font-display text-2xl font-bold text-ink-950 sm:text-3xl">
            <span dir="ltr" className="font-mono text-xl sm:text-2xl">
              {order.orderNumber}
            </span>
            <OrderStatusBadge status={order.status} />
          </h1>
          <p className="mt-2 text-[11px] leading-6 text-ink-500">
            سُجّل الطلب في {formatDateTime(order.placedAt)} ·{" "}
            {formatItemCount(order.itemsCount)} · {formatPrice(order.total)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <OrderSourceBadge source={order.orderSource} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div className="space-y-6">
          <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink-950">بنود الطلب</h2>
            <p className="mt-1 text-[11px] leading-5 text-ink-500">
              الأسماء والأسعار والحالات محفوظة كما كانت وقت إنشاء الطلب.
            </p>

            <ul className="mt-4 divide-y divide-ink-900/5">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-4 py-4 first:pt-2 last:pb-1">
                  <OrderItemThumb item={item} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink-900">{item.productName}</p>
                    {item.variantLabel ? (
                      <p className="mt-1 text-[11px] text-ink-500">{item.variantLabel}</p>
                    ) : null}
                    <p className="mt-2 text-[11px] text-ink-500">
                      {formatPrice(item.unitPrice)} × {item.quantity}
                    </p>
                  </div>
                  <div className="shrink-0 text-sm font-bold whitespace-nowrap text-ink-900">
                    {formatPrice(item.lineTotal)}
                  </div>
                </li>
              ))}
            </ul>

            <dl className="mt-3 space-y-2.5 border-t border-ink-900/8 pt-4 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">مجموع البنود</dt>
                <dd className="font-semibold text-ink-800">{formatPrice(order.subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">الشحن</dt>
                <dd className="font-semibold text-ink-800">{formatPrice(order.shippingFee)}</dd>
              </div>
              {order.discountTotal > 0 ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-500">الخصم</dt>
                  <dd className="font-semibold text-rose-600">
                    − {formatPrice(order.discountTotal)}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3 border-t border-ink-900/8 pt-3 text-sm">
                <dt className="font-semibold text-ink-800">الإجمالي</dt>
                <dd className="font-bold text-ink-950">{formatPrice(order.total)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink-950">سجل حالة الطلب</h2>
            {order.history.length === 0 ? (
              <p className="mt-3 text-[11px] leading-6 text-ink-500">لا يوجد سجل حالات لهذا الطلب.</p>
            ) : (
              <ol className="mt-4 space-y-3">
                {order.history.map((entry, index) => (
                  <li key={entry.id} className="flex gap-3">
                    <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-ivory-100 text-gold-700">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1 rounded-2xl border border-ink-900/8 bg-ivory-50/60 px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-ink-800">
                          {ORDER_STATUS_LABELS[entry.status]}
                        </p>
                        <time className="text-[10px] text-ink-400">
                          {formatDateTime(entry.createdAt)}
                        </time>
                      </div>
                      {entry.note ? (
                        <p className="mt-1 text-[11px] leading-5 text-ink-500">{entry.note}</p>
                      ) : null}
                      {index === 0 && entry.paymentStatus ? (
                        <p className="mt-1 text-[10px] text-ink-400">
                          حالة الدفع عند الإنشاء:{" "}
                          <PaymentStatusBadge status={entry.paymentStatus} />
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-ink-950">
              <UserRound className="size-4 text-gold-700" aria-hidden="true" />
              بيانات العميلة والتوصيل
            </h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div>
                <dt className="text-[10px] text-ink-400">الاسم</dt>
                <dd className="mt-0.5 font-semibold text-ink-800">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-[10px] text-ink-400">رقم الهاتف</dt>
                <dd dir="ltr" className="mt-0.5 text-right font-semibold text-ink-800">
                  {order.customerPhone}
                </dd>
              </div>
              {order.customerEmail ? (
                <div>
                  <dt className="text-[10px] text-ink-400">البريد الإلكتروني</dt>
                  <dd dir="ltr" className="mt-0.5 text-right text-ink-700">
                    {order.customerEmail}
                  </dd>
                </div>
              ) : null}
              <div>
                <dt className="text-[10px] text-ink-400">عنوان التوصيل</dt>
                <dd className="mt-0.5 leading-6 text-ink-700">
                  {order.shippingAddress}
                  {order.city ? ` · ${order.city}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] text-ink-400">طريقة الدفع</dt>
                <dd className="mt-0.5 text-ink-700">
                  <PaymentMethodLabel method={order.paymentMethod} />
                </dd>
              </div>
              {order.notes ? (
                <div>
                  <dt className="text-[10px] text-ink-400">ملاحظات الطلب</dt>
                  <dd className="mt-0.5 leading-6 text-ink-700">{order.notes}</dd>
                </div>
              ) : null}
            </dl>
          </section>

          <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
            <h2 className="font-display text-lg font-bold text-ink-950">حالة المخزون</h2>
            <dl className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-ink-500">خصم المخزون</dt>
                <dd
                  className={
                    order.stockDeducted
                      ? "font-semibold text-ink-800"
                      : "font-semibold text-ink-400"
                  }
                >
                  {order.stockDeducted ? "مخصوم من المخزون" : "لم يُخصم بعد"}
                </dd>
              </div>
              {order.stockRestoredAt ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-500">إعادة المخزون</dt>
                  <dd className="font-semibold text-ink-800">
                    {formatDateTime(order.stockRestoredAt)}
                  </dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-3 rounded-xl border border-dashed border-ink-900/12 bg-ivory-50/60 px-4 py-3 text-[10px] leading-5 text-ink-500">
              {order.orderSource === "manual"
                ? "الطلب اليدوي لا يُخصم مخزونه عند الإنشاء، بل مرة واحدة عند الانتقال إلى «قيد التجهيز»، ويُعاد مرة واحدة عند الإلغاء إن كان قد خُصم."
                : "طلب المتجر يُخصم مخزونه عند الإنشاء. الإلغاء قبل الشحن يعيد المخزون مرة واحدة، بينما الإرجاع بعد التسليم لا يعيد المخزون في هذه المرحلة."}
            </p>
            {isTerminal ? (
              <p className="mt-2 text-[10px] leading-5 text-ink-400">
                حالة الطلب الحالية نهائية ولا توجد انتقالات متاحة بعدها.
              </p>
            ) : null}
          </section>

          <OrderStatusActions
            key={`${order.id}-${order.status}-${order.stockDeducted}-${order.stockRestoredAt ?? "none"}`}
            orderId={order.id}
            orderNumber={order.orderNumber}
            status={order.status}
            stockDeducted={order.stockDeducted}
            stockRestoredAt={order.stockRestoredAt}
          />
        </aside>
      </div>
    </div>
  );
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  return (
    <Suspense fallback={<AdminOrderDetailSkeleton />}>
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
