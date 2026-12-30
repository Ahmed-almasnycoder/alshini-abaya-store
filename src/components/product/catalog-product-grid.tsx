"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

import { ProductGrid } from "@/components/product/product-grid";
import { cn, formatNumber } from "@/lib/utils";
import type { DepartmentSlug, ProductCardData } from "@/types/domain";

const DEFAULT_BATCH_SIZE = 24;

type CatalogProductGridProps = {
  readonly products: readonly ProductCardData[];
  readonly department?: DepartmentSlug;
  readonly batchSize?: number;
  readonly className?: string;
};

/**
 * شبكة كتالوج تحميل تدريجي («عرض المزيد»):
 * تعرض أول 24 منتجاً فقط مبدئياً لتخفيف استهلاك البيانات وتسريع التصفح على الهاتف،
 * مع تحميل دفعات إضافية عند الطلب دون إعادة طلب الخادم.
 */
export function CatalogProductGrid({
  products,
  department,
  batchSize = DEFAULT_BATCH_SIZE,
  className,
}: CatalogProductGridProps) {
  const [visibleCount, setVisibleCount] = React.useState(batchSize);

  const visibleProducts = products.slice(0, visibleCount);
  const remaining = Math.max(0, products.length - visibleProducts.length);
  const nextChunk = Math.min(batchSize, remaining);
  const isDaraa = department === "daraa";

  return (
    <div>
      <ProductGrid products={visibleProducts} className={className} />

      {remaining > 0 ? (
        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <p className="text-xs text-ink-500 tabular-nums">
            تم عرض {formatNumber(visibleProducts.length)} من أصل {formatNumber(products.length)} قطعة
          </p>
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + batchSize)}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full border px-7 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5",
              isDaraa
                ? "border-daraa-gold/60 bg-daraa-night text-daraa-gold-light shadow-sm hover:bg-daraa-emerald"
                : "border-ink-900 bg-white text-ink-950 shadow-sm hover:bg-ink-950 hover:text-ivory-50",
            )}
          >
            عرض {formatNumber(nextChunk)} إضافية (متبقي {formatNumber(remaining)})
            <ChevronDown className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
