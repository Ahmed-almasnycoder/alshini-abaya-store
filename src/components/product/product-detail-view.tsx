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

  return (
    <div className="pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page pt-8 sm:pt-10">
        <nav
          aria-label="مسار التنقل"
          className="flex flex-wrap items-center gap-1.5 text-[10px] tracking-wide text-ink-500"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 transition-colors hover:text-burgundy-700"
          >
            <Home className="size-3" aria-hidden="true" />
            الرئيسية
          </Link>
          <ChevronLeft className="size-3 text-ink-300" aria-hidden="true" />
          <Link href={department?.href ?? "/"} className="transition-colors hover:text-burgundy-700">
            {department?.name ?? product.categoryName}
          </Link>
          <ChevronLeft className="size-3 text-ink-300" aria-hidden="true" />
          <span className="text-ink-700" aria-current="page">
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

        {product.description ? (
          <section className="mt-12 rounded-3xl border border-ink-900/10 bg-ivory-100/50 p-6 sm:p-8">
            <h2 className="font-display text-lg font-bold text-ink-950">تفاصيل المنتج</h2>
            <p className="mt-3 max-w-3xl text-sm leading-8 whitespace-pre-line text-ink-600">
              {product.description}
            </p>
          </section>
        ) : null}
      </div>

      {related.length > 0 ? (
        <section className="mt-16 sm:mt-20">
          <div className="container-page">
            <SectionHeading
              eyebrow="من نفس القسم"
              title={
                <>
                  قد يعجبك <span className="text-burgundy-700">أيضاً</span>
                </>
              }
              action={{
                label: `تصفّحي كل ${department?.name ?? "القسم"}`,
                href: department?.href ?? "/",
              }}
            />
            <ProductGrid products={related} className="mt-8" />
          </div>
        </section>
      ) : null}
    </div>
  );
}
