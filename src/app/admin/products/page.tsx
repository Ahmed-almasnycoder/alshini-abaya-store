import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PackageOpen, Plus, Sparkles } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminProductsList } from "@/components/admin/admin-products-list";
import { AdminProductsSkeleton } from "@/components/admin/admin-skeletons";
import { ProductFilters } from "@/components/admin/product-filters";
import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { listAdminCategories, listAdminProducts } from "@/lib/admin/service";
import type { AdminProductDepartmentFilter } from "@/lib/admin/types";
import { parseAdminProductFilters } from "@/lib/admin/validation";
import { formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "إدارة المنتجات",
  description: "إضافة وتعديل ونشر وإخفاء وحذف منتجات الصيني للعبايات والدروع.",
  robots: { index: false, follow: false },
};

type AdminProductsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function parseDepartmentParam(
  params: Record<string, string | string[] | undefined>,
): AdminProductDepartmentFilter {
  const raw = Array.isArray(params.department) ? params.department[0] : params.department;
  return raw === "abayas" || raw === "daraa" ? raw : "all";
}

async function AdminProductsContent({ searchParams }: AdminProductsPageProps) {
  const params = await searchParams;
  const baseFilters = parseAdminProductFilters(params);
  const department = parseDepartmentParam(params);
  const filters = { ...baseFilters, department };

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
  const hasFilters = Boolean(
    filters.query || filters.categoryId || filters.status !== "all" || department !== "all",
  );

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
              : "ابدئي بإضافة أول منتج لتظهر في صفحات العبايات والدروع."}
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
        <AdminProductsList
          key={`${filters.query}-${department}-${filters.categoryId}-${filters.status}`}
          products={products}
          categories={categories}
        />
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
