import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { getFeaturedProducts, getNewArrivals } from "@/lib/data/catalog";

export async function FeaturedProducts() {
  const [newArrivals, featured] = await Promise.all([
    getNewArrivals(4, "abayas"),
    getFeaturedProducts(12, "abayas"),
  ]);
  const newArrivalIds = new Set(newArrivals.map((product) => product.id));
  const products = featured
    .filter((product) => !newArrivalIds.has(product.id))
    .slice(0, 8);

  return (
    <section id="featured" className="scroll-mt-24 bg-white py-7 sm:py-9 lg:py-11">
      <div className="container-page">
        <SectionHeading eyebrow="مختاراتنا" title="الأكثر تميزاً" />

        {products.length > 0 ? (
          <>
            <ProductGrid products={products} mediaAspect="2/3" className="mt-5" />

            <div className="mt-5 flex items-center gap-4">
              <span className="h-px flex-1 bg-ink-200" aria-hidden="true" />
              <Link
                href="/abayas"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-ink-900 bg-white px-6 py-1.5 text-xs font-semibold text-ink-950 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink-950 hover:text-ivory-50"
              >
                عرض الكل
                <ChevronLeft className="size-3.5" aria-hidden="true" />
              </Link>
              <span className="h-px flex-1 bg-ink-200" aria-hidden="true" />
            </div>
          </>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-ink-200 bg-ink-50 px-6 py-10 text-center">
            <p className="font-display text-base font-bold text-ink-900">
              مختاراتنا القادمة تُجهَّز لكِ الآن
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">
              تصفّحي التشكيلة المتاحة حالياً أو راسلينا على واتساب لنرشّح لكِ القطعة الأنسب
              لذوقك.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
