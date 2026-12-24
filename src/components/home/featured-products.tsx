import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { getFeaturedProducts, getNewArrivals } from "@/lib/data/catalog";

export async function FeaturedProducts() {
  const [newArrivals, featured] = await Promise.all([
    getNewArrivals(4),
    getFeaturedProducts(12),
  ]);
  const newArrivalIds = new Set(newArrivals.map((product) => product.id));
  const products = featured
    .filter((product) => !newArrivalIds.has(product.id))
    .slice(0, 8);

  return (
    <section id="featured" className="scroll-mt-24 py-14 sm:py-20 lg:py-24">
      <div className="container-page">
        <SectionHeading
          eyebrow="مختاراتنا"
          title="قطع مختارة"
          description="تفاصيل وتطريزات وقصّات من التشكيلة."
          action={{ label: "كل العبايات", href: "/abayas" }}
        />

        {products.length > 0 ? (
          <ProductGrid products={products} mediaAspect="2/3" className="mt-10" />
        ) : (
          <div className="mt-10 rounded-3xl border border-dashed border-ink-900/15 bg-ivory-100/60 px-6 py-12 text-center">
            <p className="font-display text-base font-bold text-ink-900">
              لا توجد منتجات مميزة منشورة بعد
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">
              ستظهر مختارات المتجر هنا تلقائياً عند نشر المنتجات وتمييزها من لوحة الإدارة.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
