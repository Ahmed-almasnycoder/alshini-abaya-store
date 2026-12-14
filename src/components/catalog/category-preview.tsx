import Link from "next/link";
import { ArrowLeft, Home, Info } from "lucide-react";

import { ProductGrid } from "@/components/product/product-grid";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getDemoProductsByCategory } from "@/data/demo";
import { DEPARTMENTS } from "@/lib/constants";
import type { DepartmentSlug } from "@/types/domain";

export function CategoryPreview({ category }: { category: DepartmentSlug }) {
  const department = DEPARTMENTS.find((item) => item.slug === category);

  if (!department) {
    return null;
  }

  const products = getDemoProductsByCategory(category);

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink-900/10 bg-ivory-100 py-10 sm:py-14">
        <div className="absolute inset-0 pattern-arabesque opacity-50" aria-hidden="true" />
        <div
          className="absolute start-1/3 -top-24 size-72 rounded-full bg-gold-200/40 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative container-page">
          <nav
            aria-label="مسار التنقل"
            className="flex items-center gap-2 text-[11px] text-ink-500"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition-colors hover:text-gold-700"
            >
              <Home className="size-3.5" aria-hidden="true" />
              الرئيسية
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink-900">{department.name}</span>
          </nav>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-3 text-[11px] font-semibold text-gold-700">
                <span className="h-px w-8 bg-gold-500/60" aria-hidden="true" />
                {department.eyebrow}
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold text-ink-950 sm:text-4xl">
                {department.name}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-7 text-ink-500">
                {department.description}
              </p>
            </div>

            <Badge variant="outline" className="w-fit text-xs">
              عرض تجريبي · {products.length} قطع
            </Badge>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="container-page">
          <div className="flex items-start gap-3 rounded-2xl border border-dashed border-gold-500/40 bg-gold-100/30 px-5 py-4">
            <Info className="mt-0.5 size-4 shrink-0 text-gold-700" aria-hidden="true" />
            <p className="text-xs leading-6 text-ink-600">
              هذه معاينة ببيانات تجريبية معزولة عن بيانات المتجر. ستصبح هذه الصفحة كتالوجاً حقيقياً مع
              البحث والتصفية وإدارة المخزون عند ربط قاعدة البيانات (المرحلة 2 و3).
            </p>
          </div>

          <ProductGrid products={products} className="mt-8" />

          <div className="mt-10 flex justify-center">
            <Button asChild variant="outline">
              <Link href="/">
                العودة إلى الرئيسية
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
