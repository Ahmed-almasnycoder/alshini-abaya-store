import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { ProductCard } from "@/components/product/product-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { getNewArrivals } from "@/lib/data/catalog";

export async function NewArrivals() {
  const products = await getNewArrivals(4, "abayas");

  return (
    <section
      id="new-arrivals"
      className="relative scroll-mt-24 border-y border-ink-100 bg-ink-50 py-7 sm:py-9 lg:py-11"
    >
      <div className="relative container-page">
        <SectionHeading eyebrow="جديدنا" title="وصل حديثاً" />

        {products.length > 0 ? (
          <>
            <div className="no-scrollbar -mx-5 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0">
              {products.map((product) => (
                <div
                  key={product.id}
                  className="w-[64%] shrink-0 snap-start sm:w-[42%] lg:w-auto"
                >
                  <ProductCard product={product} mediaAspect="2/3" />
                </div>
              ))}
            </div>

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
          <div className="mt-5 rounded-xl border border-dashed border-ink-200 bg-white px-6 py-10 text-center">
            <p className="font-display text-base font-bold text-ink-900">
              تشكيلة جديدة في الطريق إليكِ
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">
              نجهّز لكِ الآن أحدث الموديلات؛ تصفّحي بقية العبايات أو راسلينا على واتساب لمعرفة
              المتوفر.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
