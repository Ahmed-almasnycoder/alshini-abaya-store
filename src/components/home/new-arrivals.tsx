import { ProductCard } from "@/components/product/product-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { getDemoNewArrivals } from "@/data/demo";

export function NewArrivals() {
  const products = getDemoNewArrivals(4);

  return (
    <section
      id="new-arrivals"
      className="relative scroll-mt-24 overflow-hidden border-y border-ink-900/10 bg-ivory-100 py-16 sm:py-20 lg:py-24"
    >
      <div className="absolute inset-0 pattern-dots opacity-60" aria-hidden="true" />

      <div className="relative container-page">
        <SectionHeading
          eyebrow="وصل حديثاً"
          title={
            <>
              أول ما وصل <span className="text-gold-gradient">إلى رفوفنا</span>
            </>
          }
          description="قطع جديدة بكميات محدودة — كوني أول من تقتنيها."
          action={{ label: "تصفّحي الأقسام", href: "#departments" }}
        />

        <div className="-mx-5 mt-8 no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible lg:px-0 lg:pb-0">
          {products.map((product) => (
            <div key={product.id} className="w-[72%] shrink-0 snap-start sm:w-[46%] lg:w-auto">
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
