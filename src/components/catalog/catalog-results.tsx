import { CatalogEmpty } from "@/components/catalog/catalog-empty";
import { CatalogFilters } from "@/components/catalog/catalog-filters";
import { CategoryNav } from "@/components/catalog/category-nav";
import { CatalogProductGrid } from "@/components/product/catalog-product-grid";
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
  const parsed = parseCatalogParams(params);
  const values = fixedCategory ? { ...parsed, search: undefined } : parsed;

  const [products, categories] = await Promise.all([
    getCatalogProducts({
      category: fixedCategory,
      categorySlug: values.categorySlug,
      search: values.search,
      minPrice: values.minPrice,
      maxPrice: values.maxPrice,
      inStockOnly: values.inStockOnly,
      sort: values.sort,
      limit: 200,
    }),
    getCatalogCategories(fixedCategory),
  ]);

  const selectedCategoryName = categories.find(
    (category) => category.slug === values.categorySlug,
  )?.name;

  return (
    <section className="pt-1 pb-12 sm:pt-2 sm:pb-16">
      <div className="container-page">
        {fixedCategory ? (
          <CategoryNav
            basePath={basePath}
            categories={categories}
            activeSlug={values.categorySlug}
            department={fixedCategory}
          />
        ) : null}

        <CatalogFilters
          basePath={basePath}
          values={values}
          categories={categories}
          showSearch={showSearch}
          hideCategoryChip={Boolean(fixedCategory)}
          resultCount={products.length}
        />

        {products.length > 0 ? (
          <CatalogProductGrid
            key={`${basePath}-${values.categorySlug ?? ""}-${values.sort ?? ""}-${values.search ?? ""}-${values.minPrice ?? ""}-${values.maxPrice ?? ""}-${values.inStockOnly ? "1" : "0"}`}
            products={products}
            department={fixedCategory}
            className="mt-4 sm:mt-5"
          />
        ) : (
          <CatalogEmpty
            basePath={basePath}
            search={values.search}
            categoryName={selectedCategoryName}
          />
        )}
      </div>
    </section>
  );
}
