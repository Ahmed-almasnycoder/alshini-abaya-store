import Link from "next/link";
import { ArrowLeft, Home, Info } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { ProductGrid } from "@/components/product/product-grid";
import { getDemoProductsByCategory } from "@/data/demo";
import { DEPARTMENTS } from "@/lib/constants";
import { toProductCardData } from "@/lib/product-mapper";
import type { DepartmentSlug } from "@/types/domain";

export function CategoryPreview({ category }: { category: DepartmentSlug }) {
  const department = DEPARTMENTS.find((item) => item.slug === category);

  if (!department) {
    return null;
  }

  const products = getDemoProductsByCategory(category).map(toProductCardData);

  return (
    <>
      <section className="border-b border-ink-900/8 bg-ivory-100/40">
        <div className="container-page">
          <nav
            aria-label="مسار التنقل"
            className="flex items-center gap-1.5 pt-8 text-[10px] tracking-wide text-ink-500"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition-colors hover:text-gold-700"
            >
              <Home className="size-3" aria-hidden="true" />
              الرئيسية
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink-700">{department.name}</span>
          </nav>

          <div className="mt-8 grid items-center gap-8 pb-10 sm:pb-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-2 lg:pb-16">
            <div>
              <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-700">
                <span className="h-px w-6 bg-gold-600/50" aria-hidden="true" />
                {department.eyebrow}
              </p>
              <h1 className="mt-4 text-4xl leading-tight font-bold text-ink-950 sm:text-[3.4rem]">
                {department.name}
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-ink-500">
                {department.description}
              </p>

              <div className="mt-6 flex items-center gap-4 text-[11px] text-ink-500">
                <span>معاينة تجريبية</span>
                <span className="h-3 w-px bg-ink-900/15" aria-hidden="true" />
                <span>{products.length} قطع</span>
              </div>
            </div>

            <div className="relative order-first aspect-[16/10] overflow-hidden rounded-[1.35rem] lg:order-none">
              <ProductArt art={department.art} tone={department.tone} />
            </div>
          </div>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="container-page">
          <div className="flex items-start gap-3 rounded-2xl bg-ivory-100/70 px-5 py-4">
            <Info className="mt-0.5 size-4 shrink-0 text-gold-700" aria-hidden="true" />
            <p className="text-[11px] leading-6 text-ink-500">
              هذه معاينة ببيانات تجريبية معزولة عن بيانات المتجر. ستصبح هذه الصفحة كتالوجاً حقيقياً مع
              البحث والتصفية وإدارة المخزون عند ربط قاعدة البيانات.
            </p>
          </div>

          <ProductGrid products={products} className="mt-10" />

          <div className="mt-14 flex justify-center">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 border-b border-ink-900/20 pb-1.5 text-xs font-semibold text-ink-700 transition-colors hover:border-gold-600 hover:text-gold-700"
            >
              <ArrowLeft
                className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1"
                aria-hidden="true"
              />
              العودة إلى الرئيسية
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
