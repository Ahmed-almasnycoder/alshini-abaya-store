"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ORDER_SOURCE_LABELS,
  ORDER_SOURCE_VALUES,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_VALUES,
} from "@/lib/admin/order-status";
import type { AdminOrderFilters } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

const selectClassName =
  "h-10 rounded-full border border-ink-900/15 bg-white/85 px-4 text-xs text-ink-800 transition-colors focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none";

type OrderFiltersProps = {
  readonly filters: AdminOrderFilters;
};

export function OrderFilters({ filters }: OrderFiltersProps) {
  const router = useRouter();
  const [query, setQuery] = useState(filters.query);
  const [status, setStatus] = useState<AdminOrderFilters["status"]>(filters.status);
  const [orderSource, setOrderSource] = useState<AdminOrderFilters["orderSource"]>(
    filters.orderSource,
  );

  const applyFilters = (next?: Partial<AdminOrderFilters>) => {
    const params = new URLSearchParams();
    const nextQuery = (next?.query ?? query).trim();
    const nextStatus = next?.status ?? status;
    const nextSource = next?.orderSource ?? orderSource;

    if (nextQuery) params.set("q", nextQuery);
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (nextSource !== "all") params.set("source", nextSource);

    const search = params.toString();
    router.push(search ? `/admin/orders?${search}` : "/admin/orders");
  };

  const hasActiveFilters = Boolean(
    filters.query || filters.status !== "all" || filters.orderSource !== "all",
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        applyFilters();
      }}
      className="flex flex-col gap-3 rounded-2xl border border-ink-900/10 bg-white/75 p-4 shadow-soft sm:flex-row sm:flex-wrap sm:items-center"
    >
      <div className="relative min-w-0 flex-1 sm:min-w-52">
        <Search
          className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-ink-400"
          aria-hidden="true"
        />
        <input
          type="search"
          name="q"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          maxLength={60}
          placeholder="ابحثي برقم الطلب أو اسم العميلة أو الهاتف..."
          aria-label="بحث في الطلبات"
          className="h-10 w-full rounded-full border border-ink-900/15 bg-white/85 ps-10 pe-4 text-xs text-ink-900 transition-colors placeholder:text-ink-400 hover:border-ink-900/25 focus-visible:border-gold-500 focus-visible:ring-2 focus-visible:ring-gold-500/30 focus-visible:outline-none"
        />
      </div>

      <select
        aria-label="التصفية حسب حالة الطلب"
        value={status}
        onChange={(event) => {
          const value = event.target.value as AdminOrderFilters["status"];
          setStatus(value);
          applyFilters({ status: value });
        }}
        className={cn(selectClassName, "sm:w-40")}
      >
        <option value="all">كل الحالات</option>
        {ORDER_STATUS_VALUES.map((value) => (
          <option key={value} value={value}>
            {ORDER_STATUS_LABELS[value]}
          </option>
        ))}
      </select>

      <select
        aria-label="التصفية حسب مصدر الطلب"
        value={orderSource}
        onChange={(event) => {
          const value = event.target.value as AdminOrderFilters["orderSource"];
          setOrderSource(value);
          applyFilters({ orderSource: value });
        }}
        className={cn(selectClassName, "sm:w-36")}
      >
        <option value="all">كل المصادر</option>
        {ORDER_SOURCE_VALUES.map((value) => (
          <option key={value} value={value}>
            {ORDER_SOURCE_LABELS[value]}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-1.5">
        <Button type="submit" size="sm" variant="primary">
          تطبيق
        </Button>
        {hasActiveFilters ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setQuery("");
              setStatus("all");
              setOrderSource("all");
              router.push("/admin/orders");
            }}
          >
            <X className="size-3.5" aria-hidden="true" />
            مسح
          </Button>
        ) : null}
      </div>
    </form>
  );
}
