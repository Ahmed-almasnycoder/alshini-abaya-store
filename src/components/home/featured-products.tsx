import { ProductGrid } from "@/components/product/product-grid";
import { SectionHeading } from "@/components/ui/section-heading";
import { getDemoFeaturedProducts } from "@/data/demo";
import { toProductCardData } from "@/lib/product-mapper";

export function FeaturedProducts() {
  const products = getDemoFeaturedProducts(8).map(toProductCardData);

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
          action={{ label: "تصفّحي الأقسام", href: "#departments" }}
        />

        <ProductGrid products={products} className="mt-10" />
      </div>
    </section>
  );
}
