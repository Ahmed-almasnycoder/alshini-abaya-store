import { ProductCard } from "@/components/product/product-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { getNewArrivals } from "@/lib/data/catalog";

export async function NewArrivals() {
  const products = await getNewArrivals(4);

  return (
    <section
      id="new-arrivals"
      className="relative scroll-mt-24 border-y border-ink-900/8 bg-ivory-100/50 py-14 sm:py-20 lg:py-24"
    >
      <div className="relative container-page">
        <SectionHeading
          eyebrow="جديدنا"
          title="وصل حديثاً"
          description="أحدث القطع المضافة إلى التشكيلة."
          action={{ label: "كل العبايات", href: "/abayas" }}
        />

        {products.length > 0 ? (
          <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0">
            {products.map((product) => (
              <div
                key={product.id}
                className="w-[64%] shrink-0 snap-start sm:w-[42%] lg:w-auto"
              >
                <ProductCard product={product} mediaAspect="2/3" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-3xl border border-dashed border-ink-900/15 bg-white/50 px-6 py-12 text-center">
            <p className="font-display text-base font-bold text-ink-900">
              لم تُنشر منتجات جديدة بعد
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">
              كل منتج جديد يُضاف إلى الكتالوج سيظهر هنا تلقائياً حسب تاريخ النشر.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
