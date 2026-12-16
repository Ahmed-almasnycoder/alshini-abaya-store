import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { ProductGrid } from "@/components/product/product-grid";
import { parseCatalogParams, type CatalogSearchParams } from "@/lib/catalog/filters";
import { getCatalogCategories, getCatalogProducts } from "@/lib/data/catalog";
import type { DepartmentSlug } from "@/types/domain";

type CatalogResultsProps = {
  searchParams: Promise<CatalogSearchParams>;
  basePath: string;
  fixedCategory?: DepartmentSlug;
  showSearch?: boolean;
};

/**
 * الجزء الديناميكي من صفحات الكتالوج والبحث: يقرأ معايير الرابط ويستعلم الطبقة.
 * يُوضع داخل `<Suspense>` من الصفحة الأم حتى يبقى الهيكل الثابت قابلاً للـprerender.
 */
export async function CatalogResults({
  searchParams,
  basePath,
  fixedCategory,
  showSearch = false,
}: CatalogResultsProps) {
  const params = await searchParams;
  const values = parseCatalogParams(params);
  const search = fixedCategory ? undefined : values.search;

  const [products, categories] = await Promise.all([
    getCatalogProducts({
      category: fixedCategory,
      categorySlug: values.categorySlug,
      search,
      minPrice: values.minPrice,
      maxPrice: values.maxPrice,
      inStockOnly: values.inStockOnly,
      sort: values.sort,
      limit: 60,
    }),
    getCatalogCategories(fixedCategory),
  ]);

  return (
    <section className="py-10 sm:py-14">
      <div className="container-page">
        <CatalogFilters
          basePath={basePath}
          values={values}
          categories={categories}
          showSearch={showSearch}
        />

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-semibold text-ink-500" aria-live="polite">
            {products.length > 0 ? `${products.length} منتجاً` : "لا توجد نتائج"}
          </p>
          {search ? (
            <p className="text-[11px] text-ink-400">
              البحث عن: <span className="font-semibold text-ink-700">«{search}»</span>
            </p>
          ) : null}
        </div>

        {products.length > 0 ? (
          <ProductGrid products={products} className="mt-6" />
        ) : (
          <CatalogEmpty basePath={basePath} search={search} />
        )}
      </div>
    </section>
  );
}
