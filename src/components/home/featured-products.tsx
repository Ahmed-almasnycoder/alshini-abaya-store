import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { getFeaturedProducts } from "@/lib/data/catalog";

export async function FeaturedProducts() {
  const products = await getFeaturedProducts(8);

  return (
    <section id="featured" className="scroll-mt-24 pt-2 pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page">
        <SectionHeading
          eyebrow="مختارات الأوائل"
          title={
            <>
              قطع نحبّها <span className="text-gold-gradient">هذا الموسم</span>
            </>
          }
          description="مزيج من العبايات والتجميل والإكسسوارات، اختار فريقنا كل قطعة فيه بعين خبيرة."
          action={{ label: "تصفّحي الأقسام", href: "/#departments" }}
        />

        {products.length > 0 ? (
          <ProductGrid products={products} className="mt-10" />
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
