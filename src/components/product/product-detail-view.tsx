import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Home } from "lucide-react";

import { ProductDetailShowcase } from "@/components/product/product-detail-showcase";
import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { DEPARTMENTS } from "@/lib/constants";
import { getCatalogProducts, getProductDetailBySlug } from "@/lib/data/catalog";
import { cn } from "@/lib/utils";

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
  const [sameSubcategoryProducts, departmentProducts] = await Promise.all([
    product.categorySlug
      ? getCatalogProducts({
          category: product.category,
          categorySlug: product.categorySlug,
          limit: 5,
          sort: "newest",
        })
      : Promise.resolve([]),
    getCatalogProducts({
      category: product.category,
      limit: 8,
      sort: "newest",
    }),
  ]);

  const seenRelatedIds = new Set<string>([product.id]);
  const related = [...sameSubcategoryProducts, ...departmentProducts]
    .filter((item) => {
      if (seenRelatedIds.has(item.id)) return false;
      seenRelatedIds.add(item.id);
      return true;
    })
    .slice(0, 4);

  const isDaraa = product.category === "daraa";

  return (
    <div className={cn("pb-16 sm:pb-20 lg:pb-24", isDaraa ? "bg-ivory-50" : "bg-white")}>
      <div className="container-page pt-6 sm:pt-10">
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

        <ProductDetailShowcase product={product} />
      </div>

      {related.length > 0 ? (
        <section className="mt-12 border-t border-ink-100 pt-10 sm:mt-14">
          <div className="container-page">
            <SectionHeading eyebrow="من نفس القسم" title="قد يعجبكِ أيضاً" />
            <ProductGrid products={related} mediaAspect="2/3" className="mt-6" />
          </div>
        </section>
      ) : null}
    </div>
  );
}
