import { Suspense } from "react";

import { CatalogResults } from "@/components/catalog/catalog-results";
import { CatalogResultsSkeleton } from "@/components/catalog/catalog-results-skeleton";
import { CategoryHero } from "@/components/catalog/category-hero";
import { DaraaCollections } from "@/components/daraa/daraa-collections";
import { DaraaConsult } from "@/components/daraa/daraa-consult";
import { DaraaCraft } from "@/components/daraa/daraa-craft";
import { DaraaHero } from "@/components/daraa/daraa-hero";
import { DaraaSectionHeading } from "@/components/daraa/daraa-section-heading";
import type { CatalogSearchParams } from "@/lib/catalog/filters";
import { DARAA_COLLECTION_ANCHOR } from "@/lib/daraa";
import type { DepartmentSlug } from "@/types/domain";

type CategoryPageProps = {
  category: DepartmentSlug;
  searchParams: Promise<CatalogSearchParams>;
};

function CatalogFallback() {
  return (
    <section className="py-10 sm:py-14">
      <div className="container-page">
        <CatalogResultsSkeleton />
      </div>
    </section>
  );
}

/** صفحة فرع الدروع: واجهة تراثية مستقلة الهوية تحيط بنفس محرّك الكتالوج المشترك. */
function DaraaCategoryPage({ searchParams }: Pick<CategoryPageProps, "searchParams">) {
  return (
    <>
      <DaraaHero />
      <DaraaCollections />

      <section
        id={DARAA_COLLECTION_ANCHOR}
        aria-labelledby="daraa-shop-title"
        className="scroll-mt-24 bg-ivory-50"
      >
        <div className="container-page pt-8 pb-4 sm:pt-12 sm:pb-6">
          <DaraaSectionHeading
            id="daraa-shop-title"
            eyebrow="المتجر"
            title="تسوّقي الدروع"
            description="اختاري التشكيلة المناسبة أو صفّي حسب السعر والتوفر، واطلبي مباشرةً عبر واتساب."
            align="start"
          />
        </div>
        <Suspense fallback={<CatalogFallback />}>
          <CatalogResults searchParams={searchParams} basePath="/daraa" fixedCategory="daraa" />
        </Suspense>
      </section>

      <DaraaCraft />
      <DaraaConsult />
    </>
  );
}

export function CategoryPage({ category, searchParams }: CategoryPageProps) {
  if (category === "daraa") {
    return <DaraaCategoryPage searchParams={searchParams} />;
  }

  return (
    <>
      <CategoryHero category={category} />
      <Suspense fallback={<CatalogFallback />}>
        <CatalogResults
          searchParams={searchParams}
          basePath={`/${category}`}
          fixedCategory={category}
        />
      </Suspense>
    </>
  );
}
