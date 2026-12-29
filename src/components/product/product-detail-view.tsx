import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Home } from "lucide-react";

import { ProductGallery } from "@/components/product/product-gallery";
import { ProductGrid } from "@/components/product/product-grid";
import { ProductPurchasePanel } from "@/components/product/product-purchase-panel";
import { SectionHeading } from "@/components/ui/section-heading";
import { DEPARTMENTS } from "@/lib/constants";
import { getCatalogProducts, getProductDetailBySlug } from "@/lib/data/catalog";

type ProductDetailViewProps = {
  params: Promise<{ slug: string }>;
};

/**
 * جسم صفحة تفاصيل المنتج — ينتظر `params` داخل حدود Suspense،
 * ثم يقرأ المنتج من طبقة الكتالوج المخزّنة (`use cache`).
 */
export async function ProductDetailView({ params }: ProductDetailViewProps) {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);

  if (!product) {
    notFound();
  }

  const department = DEPARTMENTS.find((item) => item.slug === product.category);
  const categoryProducts = await getCatalogProducts({
    category: product.category,
    limit: 5,
    sort: "newest",
  });
  const related = categoryProducts.filter((item) => item.id !== product.id).slice(0, 4);
  const specRows = [
    { label: "رقم الموديل", value: product.specs.modelNumber },
    { label: "القماش", value: product.specs.fabric },
    { label: "القصّة", value: product.specs.cut },
    { label: "الكم", value: product.specs.sleeve },
    { label: "الطرحة", value: product.specs.tarha },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value));

  return (
    <div className="bg-white pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page pt-8 sm:pt-10">
        <nav
          aria-label="مسار التنقل"
          className="flex flex-wrap items-center gap-1.5 text-[11px] text-ink-500"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 transition-colors hover:text-ink-950"
          >
            <Home className="size-3" aria-hidden="true" />
            الرئيسية
          </Link>
          <ChevronLeft className="size-3 text-ink-300" aria-hidden="true" />
          <Link href={department?.href ?? "/"} className="transition-colors hover:text-ink-950">
            {department?.name ?? product.categoryName}
          </Link>
          <ChevronLeft className="size-3 text-ink-300" aria-hidden="true" />
          <span className="font-medium text-ink-900" aria-current="page">
            {product.name}
          </span>
        </nav>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
          <ProductGallery
            images={product.images}
            art={product.art}
            tone={product.tone}
            name={product.name}
          />

          <ProductPurchasePanel product={product} />
        </div>

        {specRows.length > 0 || product.description ? (
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {product.description ? (
              <section className="rounded-2xl border border-ink-100 bg-ink-50 p-6 shadow-sm sm:p-8">
                <h2 className="font-display text-lg font-bold text-ink-950">الوصف</h2>
                <p className="mt-3 text-sm leading-8 whitespace-pre-line text-ink-600">
                  {product.description}
                </p>
              </section>
            ) : null}

            {specRows.length > 0 ? (
              <section className="rounded-2xl border border-ink-100 bg-white p-6 shadow-sm sm:p-8">
                <h2 className="font-display text-lg font-bold text-ink-950">مواصفات القطعة</h2>
                <dl className="mt-4 divide-y divide-ink-100 text-sm">
                  {specRows.map((row) => (
                    <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                      <dt className="text-ink-500">{row.label}</dt>
                      <dd className="font-medium text-ink-950">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}
          </div>
        ) : null}
      </div>

      {related.length > 0 ? (
        <section className="mt-16 border-t border-ink-100 pt-14 sm:mt-20">
          <div className="container-page">
            <SectionHeading eyebrow="من نفس القسم" title="قد يعجبكِ أيضاً" />
            <ProductGrid products={related} mediaAspect="2/3" className="mt-10" />
          </div>
        </section>
      ) : null}
    </div>
  );
}
