"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ImageOff } from "lucide-react";

import { ProductRowActions } from "@/components/admin/product-row-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AdminCategory, AdminProductListItem } from "@/lib/admin/types";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

const BATCH_SIZE = 30;

function ProductThumb({
  product,
  className,
}: {
  readonly product: AdminProductListItem;
  readonly className?: string;
}) {
  return (
    <div
      className={cn(
        "relative aspect-[4/5] media-frame shrink-0 overflow-hidden rounded-xl border border-ink-900/10",
        className,
      )}
    >
      {product.imageUrl ? (
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          sizes="96px"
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

function ProductStatusBadge({ product }: { readonly product: AdminProductListItem }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge variant={product.isPublished ? "gold" : "outline"}>
        {product.isPublished ? "منشور" : "مسودة"}
      </Badge>
      {!product.isActive ? <Badge variant="rose">غير نشط</Badge> : null}
    </div>
  );
}

function ProductPrice({ product }: { readonly product: AdminProductListItem }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-semibold text-ink-900">{formatPrice(product.price)}</span>
      {product.compareAtPrice !== null ? (
        <span className="text-[10px] text-ink-400 line-through">
          {formatPrice(product.compareAtPrice)}
        </span>
      ) : null}
    </div>
  );
}

type AdminProductsListProps = {
  readonly products: readonly AdminProductListItem[];
  readonly categories: readonly AdminCategory[];
};

export function AdminProductsList({ products, categories }: AdminProductsListProps) {
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const visible = products.slice(0, visibleCount);
  const remaining = Math.max(0, products.length - visible.length);

  return (
    <>
      {/* جدول سطح المكتب */}
      <section className="hidden overflow-hidden rounded-[1.6rem] border border-ink-900/10 bg-white/80 shadow-soft md:block">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[940px] border-collapse text-right text-xs">
            <thead>
              <tr className="bg-ivory-100/70 text-[11px] text-ink-500">
                <th className="px-4 py-3.5 font-semibold">المنتج</th>
                <th className="px-3 py-3.5 font-semibold">القسم</th>
                <th className="px-3 py-3.5 font-semibold">السعر</th>
                <th className="px-3 py-3.5 font-semibold">المخزون</th>
                <th className="px-3 py-3.5 font-semibold">الحالة</th>
                <th className="px-3 py-3.5 font-semibold">الترتيب</th>
                <th className="px-4 py-3.5 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((product) => (
                <tr
                  key={product.id}
                  className="border-t border-ink-900/5 align-middle transition-colors hover:bg-ivory-50/70"
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <ProductThumb product={product} className="w-14" />
                      <div className="min-w-0">
                        <Link
                          href={`/admin/products/${product.id}/edit`}
                          className="line-clamp-2 font-semibold text-ink-900 transition-colors hover:text-gold-700"
                        >
                          {product.name}
                        </Link>
                        <p dir="ltr" className="mt-1 truncate text-[10px] text-ink-400">
                          {product.slug}
                        </p>
                        {product.variantsCount > 0 ? (
                          <span className="mt-1 inline-flex rounded-full bg-ivory-200 px-2 py-0.5 text-[10px] text-ink-600">
                            {formatNumber(product.variantsCount)} متغير
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium text-ink-800">{product.categoryName}</span>
                      <span className="text-[10px] text-ink-400">
                        {product.department === "daraa" ? "الدروع" : "العبايات"}
                      </span>
                    </div>
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <ProductPrice product={product} />
                  </td>
                  <td
                    className={cn(
                      "px-3 py-3 font-semibold whitespace-nowrap",
                      product.stockQuantity === 0 ? "text-rose-600" : "text-ink-700",
                    )}
                  >
                    {formatNumber(product.stockQuantity)}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <ProductStatusBadge product={product} />
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap text-ink-500">
                    {formatNumber(product.sortOrder)}
                  </td>
                  <td className="px-4 py-3">
                    <ProductRowActions
                      productId={product.id}
                      productName={product.name}
                      isPublished={product.isPublished}
                      product={product}
                      categories={categories}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* بطاقات الجوال */}
      <ul className="grid gap-3 md:hidden">
        {visible.map((product) => (
          <li
            key={product.id}
            className="rounded-2xl border border-ink-900/10 bg-white/85 p-4 shadow-soft"
          >
            <div className="flex gap-4">
              <ProductThumb product={product} className="w-20" />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/admin/products/${product.id}/edit`}
                  className="line-clamp-2 text-sm font-bold text-ink-950"
                >
                  {product.name}
                </Link>
                <p className="mt-1 text-[11px] text-ink-500">
                  {product.department === "daraa" ? "الدروع" : "العبايات"} · {product.categoryName}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
                  <ProductPrice product={product} />
                  <span
                    className={cn(
                      "font-semibold",
                      product.stockQuantity === 0 ? "text-rose-600" : "text-ink-600",
                    )}
                  >
                    المخزون: {formatNumber(product.stockQuantity)}
                  </span>
                  <span className="text-ink-400">الترتيب: {formatNumber(product.sortOrder)}</span>
                </div>
                <div className="mt-2">
                  <ProductStatusBadge product={product} />
                </div>
              </div>
            </div>
            <div className="mt-3 border-t border-ink-900/5 pt-3">
              <ProductRowActions
                productId={product.id}
                productName={product.name}
                isPublished={product.isPublished}
                product={product}
                categories={categories}
              />
            </div>
          </li>
        ))}
      </ul>

      {remaining > 0 ? (
        <div className="flex flex-col items-center gap-2 pt-2 text-center">
          <p className="text-xs text-ink-500 tabular-nums">
            تم عرض {formatNumber(visible.length)} من أصل {formatNumber(products.length)} منتج
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
            className="gap-1.5 rounded-full"
          >
            عرض {formatNumber(Math.min(BATCH_SIZE, remaining))} منتج إضافي (متبقي{" "}
            {formatNumber(remaining)})
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </>
  );
}
