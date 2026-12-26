"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CircleX, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { transitionOrderStatusAction } from "@/lib/admin/actions";
import { getNextOrderStatuses } from "@/lib/admin/order-status";
import type { OrderStatusDb } from "@/types/database";

const ACTION_LABELS: Record<OrderStatusDb, string> = {
  pending: "إعادة إلى بانتظار التأكيد",
  confirmed: "تأكيد الطلب",
  processing: "بدء التجهيز",
  shipped: "تسجيل الشحن",
  delivered: "تأكيد التسليم",
  returned: "تسجيل كمرتجع",
  cancelled: "إلغاء الطلب",
};

type OrderStatusActionsProps = {
  readonly orderId: string;
  readonly orderNumber: string;
  readonly status: OrderStatusDb;
  readonly stockDeducted: boolean;
  readonly stockRestoredAt: string | null;
};

export function OrderStatusActions({
  orderId,
  orderNumber,
  status,
  stockDeducted,
  stockRestoredAt,
}: OrderStatusActionsProps) {
  const router = useRouter();
  const [pendingTarget, setPendingTarget] = useState<OrderStatusDb | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [, startTransition] = useTransition();

  const nextStatuses = getNextOrderStatuses(status).filter((next) => next !== "cancelled");
  const canCancel = getNextOrderStatuses(status).includes("cancelled");
  const willRestoreStock = stockDeducted && stockRestoredAt === null;
  const busy = pendingTarget !== null;

  const runTransition = (nextStatus: OrderStatusDb) => {
    if (busy) {
      return;
    }

    setPendingTarget(nextStatus);

    startTransition(async () => {
      try {
        const result = await transitionOrderStatusAction(orderId, nextStatus);

        if (result.ok) {
          toast.success(result.message);
          setCancelOpen(false);
          router.refresh();
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("تعذّر تحديث حالة الطلب. حاولي مجدداً.");
      } finally {
        setPendingTarget(null);
      }
    });
  };

  return (
    <section className="rounded-[1.5rem] border border-ink-900/10 bg-white/85 p-5 shadow-soft sm:p-6">
      <h2 className="font-display text-lg font-bold text-ink-950">إجراءات الطلب</h2>
      <p className="mt-1 text-[11px] leading-5 text-ink-500">
        تنتقل الطلبات وفق المسار المعتمد فقط، ولا يمكن إلغاء الطلب بعد شحنه أو تسليمه.
      </p>

      {nextStatuses.length === 0 && !canCancel ? (
        <p className="mt-4 rounded-xl border border-dashed border-ink-900/12 bg-ivory-50/70 px-4 py-3 text-[11px] leading-6 text-ink-500">
          لا توجد إجراءات متاحة لهذا الطلب لأن حالته الحالية نهائية.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {nextStatuses.map((nextStatus) => {
            const pending = pendingTarget === nextStatus;
            const needsStockDeduction = nextStatus === "processing" && !stockDeducted;

            return (
              <div key={nextStatus}>
                <Button
                  type="button"
                  variant={nextStatus === "returned" ? "outline" : "primary"}
                  size="sm"
                  className="w-full gap-2"
                  onClick={() => runTransition(nextStatus)}
                  disabled={busy}
                  aria-busy={pending}
                >
                  {pending ? (
                    <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  )}
                  {pending ? "جارٍ التحديث..." : ACTION_LABELS[nextStatus]}
                </Button>
                {needsStockDeduction ? (
                  <p className="mt-1.5 px-1 text-[10px] leading-5 text-gold-700">
                    سيُخصم مخزون بنود الطلب تلقائياً مرة واحدة عند بدء التجهيز، وإن لم يتوفر المخزون
                    فسيُرفض التحديث كاملاً.
                  </p>
                ) : null}
              </div>
            );
          })}

          {canCancel ? (
            <Button
              type="button"
              variant="rose"
              size="sm"
              className="w-full gap-2"
              onClick={() => setCancelOpen(true)}
              disabled={busy}
            >
              <CircleX className="size-3.5" aria-hidden="true" />
              إلغاء الطلب
            </Button>
          ) : null}
        </div>
      )}

      <Dialog
        open={cancelOpen}
        onOpenChange={(next) => (!busy ? setCancelOpen(next) : undefined)}
      >
        <DialogContent>
          <div className="p-6 sm:p-7">
            <DialogTitle className="font-display text-lg font-bold text-ink-950">
              إلغاء الطلب {orderNumber}؟
            </DialogTitle>
            <DialogDescription className="mt-2.5 text-xs leading-6 text-ink-500">
              {willRestoreStock
                ? "سيُعاد مخزون بنود هذا الطلب تلقائياً مرة واحدة فقط عند تأكيد الإلغاء."
                : "لن يتأثر المخزون عند إلغاء هذا الطلب لأنه لم يُخصم منه شيء بعد."}{" "}
              لا يمكن التراجع عن الإلغاء أو إعادة تفعيل الطلب بعد تنفيذه.
            </DialogDescription>
            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline" size="sm" disabled={busy}>
                  التراجع
                </Button>
              </DialogClose>
              <Button
                type="button"
                variant="rose"
                size="sm"
                onClick={() => runTransition("cancelled")}
                disabled={busy}
                aria-busy={pendingTarget === "cancelled"}
              >
                {pendingTarget === "cancelled" ? (
                  <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <CircleX className="size-3.5" aria-hidden="true" />
                )}
                {pendingTarget === "cancelled" ? "جارٍ الإلغاء..." : "تأكيد الإلغاء"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
