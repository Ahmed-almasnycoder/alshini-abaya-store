import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ImageOff, PackageOpen, Plus, Sparkles } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminProductsSkeleton } from "@/components/admin/admin-skeletons";
import { ProductFilters } from "@/components/admin/product-filters";
import { ProductRowActions } from "@/components/admin/product-row-actions";
import { FormAlert } from "@/components/auth/auth-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { listAdminCategories, listAdminProducts } from "@/lib/admin/service";
import type { AdminProductListItem } from "@/lib/admin/types";
import { parseAdminProductFilters } from "@/lib/admin/validation";
import { cn, formatNumber, formatPrice } from "@/lib/utils";

export const metadata: Metadata = {
  title: "إدارة المنتجات",
  description: "إضافة وتعديل ونشر وإخفاء وحذف منتجات متجر الأوائل.",
  robots: { index: false, follow: false },
};

type AdminProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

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

async function AdminProductsContent({ searchParams }: AdminProductsPageProps) {
  const params = await searchParams;
  const filters = parseAdminProductFilters(params);

  const guard = await guardAdminPage("/admin/products");

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const [categoriesResult, productsResult] = await Promise.all([
    listAdminCategories(),
    listAdminProducts(filters),
  ]);

  if (!categoriesResult.ok) {
    return <FormAlert tone="error">{categoriesResult.message}</FormAlert>;
  }

  if (!productsResult.ok) {
    return <FormAlert tone="error">{productsResult.message}</FormAlert>;
  }

  const categories = categoriesResult.items;
  const products = productsResult.items;
  const hasFilters = Boolean(filters.query || filters.categoryId || filters.status !== "all");

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-700">
            <span className="h-px w-6 bg-gold-600/50" aria-hidden="true" />
            الكتالوج
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold text-ink-950 sm:text-4xl">
            إدارة المنتجات
          </h1>
          <p className="mt-2 max-w-xl text-xs leading-6 text-ink-500">
            أضيفي المنتجات، حدّثي الأسعار والمخزون والصور، وتحكمي في نشرها مباشرةً في واجهة المتجر.{" "}
            <span className="font-semibold text-ink-700">
              {formatNumber(products.length)} {products.length === 1 ? "منتج" : "منتجات"}
            </span>
          </p>
        </div>

        <Button asChild variant="gold" size="md" className="self-start sm:self-auto">
          <Link href="/admin/products/new">
            <Plus className="size-4" aria-hidden="true" />
            إضافة منتج
          </Link>
        </Button>
      </header>

      <ProductFilters categories={categories} filters={filters} />

      {products.length === 0 ? (
        <section className="rounded-[1.6rem] border border-dashed border-ink-900/15 bg-white/65 px-6 py-14 text-center shadow-soft">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-gold-100 text-gold-700">
            <PackageOpen className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-ink-950">
            {hasFilters ? "لا توجد منتجات مطابقة" : "لم تُضف أي منتجات بعد"}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-ink-500">
            {hasFilters
              ? "جرّبي تعديل كلمة البحث أو إزالة التصفية لعرض جميع المنتجات."
              : "ابدئي بإضافة أول منتج لتظهر في صفحات العبايات ومستحضرات التجميل والإكسسوارات."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {hasFilters ? (
              <Button asChild variant="outline" size="sm">
                <Link href="/admin/products">إزالة التصفية</Link>
              </Button>
            ) : null}
            <Button asChild variant="primary" size="sm">
              <Link href="/admin/products/new">
                <Sparkles className="size-3.5" aria-hidden="true" />
                إضافة أول منتج
              </Link>
            </Button>
          </div>
        </section>
      ) : (
        <>
          {/* جدول سطح المكتب */}
          <section className="hidden overflow-hidden rounded-[1.6rem] border border-ink-900/10 bg-white/80 shadow-soft md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] border-collapse text-right text-xs">
                <thead>
                  <tr className="bg-ivory-100/70 text-[11px] text-ink-500">
                    <th className="px-4 py-3.5 font-semibold">المنتج</th>
                    <th className="px-3 py-3.5 font-semibold">التصنيف</th>
                    <th className="px-3 py-3.5 font-semibold">السعر</th>
                    <th className="px-3 py-3.5 font-semibold">المخزون</th>
                    <th className="px-3 py-3.5 font-semibold">الحالة</th>
                    <th className="px-3 py-3.5 font-semibold">الترتيب</th>
                    <th className="px-4 py-3.5 font-semibold">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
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
                      <td className="px-3 py-3 whitespace-nowrap text-ink-600">
                        {product.categoryName}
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
            {products.map((product) => (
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
                    <p className="mt-1 text-[11px] text-ink-500">{product.categoryName}</p>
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
                      <span className="text-ink-400">
                        الترتيب: {formatNumber(product.sortOrder)}
                      </span>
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
                  />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export default function AdminProductsPage({ searchParams }: AdminProductsPageProps) {
  return (
    <Suspense fallback={<AdminProductsSkeleton />}>
      <AdminProductsContent searchParams={searchParams} />
    </Suspense>
  );
}
