import { Suspense } from "react";

import { CatalogResults } from "@/components/catalog/catalog-results";
import { CatalogResultsSkeleton } from "@/components/catalog/catalog-results-skeleton";
import { CategoryHero } from "@/components/catalog/category-hero";
import type { CatalogSearchParams } from "@/lib/catalog/filters";
import type { DepartmentSlug } from "@/types/domain";

type CategoryPageProps = {
  category: DepartmentSlug;
  searchParams: Promise<CatalogSearchParams>;
};

export function CategoryPage({ category, searchParams }: CategoryPageProps) {
  return (
    <>
      <CategoryHero category={category} />
      <Suspense
        fallback={
          <section className="py-10 sm:py-14">
            <div className="container-page">
              <CatalogResultsSkeleton />
            </div>
          </section>
        }
      >
        <CatalogResults
          searchParams={searchParams}
          basePath={`/${category}`}
          fixedCategory={category}
        />
      </Suspense>
    </>
  );
}
