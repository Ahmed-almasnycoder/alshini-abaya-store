import { Badge } from "@/components/ui/badge";
import {
  ORDER_SOURCE_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from "@/lib/admin/order-status";
import type {
  OrderSourceDb,
  OrderStatusDb,
  PaymentMethodDb,
  PaymentStatusDb,
} from "@/types/database";

type BadgeVariant = "gold" | "rose" | "ink" | "outline" | "soft" | "light" | "burgundy";

const STATUS_VARIANTS: Record<OrderStatusDb, BadgeVariant> = {
  pending: "soft",
  confirmed: "gold",
  processing: "burgundy",
  shipped: "ink",
  delivered: "gold",
  cancelled: "rose",
  returned: "outline",
};

export function OrderStatusBadge({ status }: { readonly status: OrderStatusDb }) {
  return <Badge variant={STATUS_VARIANTS[status]}>{ORDER_STATUS_LABELS[status]}</Badge>;
}

export function OrderSourceBadge({ source }: { readonly source: OrderSourceDb }) {
  return (
    <Badge variant={source === "manual" ? "gold" : "outline"}>
      {ORDER_SOURCE_LABELS[source]}
    </Badge>
  );
}

export function PaymentMethodLabel({ method }: { readonly method: PaymentMethodDb }) {
  return <>{PAYMENT_METHOD_LABELS[method]}</>;
}

export function PaymentStatusBadge({ status }: { readonly status: PaymentStatusDb }) {
  const variant: BadgeVariant =
    status === "paid"
      ? "gold"
      : status === "rejected"
        ? "rose"
        : status === "unpaid"
          ? "outline"
          : status === "refunded"
            ? "soft"
            : "ink";

  return <Badge variant={variant}>{PAYMENT_STATUS_LABELS[status]}</Badge>;
}
