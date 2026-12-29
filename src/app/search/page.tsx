import { Suspense } from "react";
import type { Metadata } from "next";
import { Search } from "lucide-react";

import { CatalogResults } from "@/components/catalog/catalog-results";
import { CatalogResultsSkeleton } from "@/components/catalog/catalog-results-skeleton";
import type { CatalogSearchParams } from "@/lib/catalog/filters";

export const metadata: Metadata = {
  title: "البحث في المتجر",
  description: "ابحثي عن العباية بالاسم أو القسم أو السعر.",
  robots: { index: false, follow: true },
};

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  return (
    <>
      <section className="border-b border-ink-100 bg-ink-50/70">
        <div className="container-page py-8 sm:py-10">
          <p className="text-2xs font-medium tracking-[0.14em] text-ink-500">بحث</p>
          <h1 className="mt-2 flex items-center gap-3 font-display text-3xl font-bold text-ink-950 sm:text-4xl">
            <Search className="size-7 text-ink-950" aria-hidden="true" />
            البحث في المتجر
          </h1>
          <p className="mt-3 max-w-lg text-sm leading-7 text-ink-500">
            اكتبي اسم المنتج أو القسم، ثم استخدمي التصفية والترتيب لتضييق النتائج.
          </p>
        </div>
      </section>

      <Suspense
        fallback={
          <section className="py-10 sm:py-14">
            <div className="container-page">
              <CatalogResultsSkeleton />
            </div>
          </section>
        }
      >
        <CatalogResults searchParams={searchParams} basePath="/search" showSearch />
      </Suspense>
    </>
  );
}
