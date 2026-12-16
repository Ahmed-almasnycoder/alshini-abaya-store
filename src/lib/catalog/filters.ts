import { CATALOG_SORT_LABELS, type CatalogSort } from "@/lib/catalog/types";

export type CatalogSearchParams = Record<string, string | string[] | undefined>;

export type ParsedCatalogParams = {
  readonly search?: string;
  readonly categorySlug?: string;
  readonly sort: CatalogSort;
  readonly minPrice?: number;
  readonly maxPrice?: number;
  readonly inStockOnly: boolean;
};

const SORT_VALUES = Object.keys(CATALOG_SORT_LABELS) as CatalogSort[];

function first(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function parsePrice(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return undefined;
  }

  return Math.floor(parsed);
}

export function parseCatalogParams(params: CatalogSearchParams): ParsedCatalogParams {
  const sortValue = first(params.sort);
  const sort = SORT_VALUES.includes(sortValue as CatalogSort)
    ? (sortValue as CatalogSort)
    : "newest";

  const search = first(params.q)?.trim().slice(0, 60);
  const categorySlug = first(params.category)?.trim().slice(0, 80);

  return {
    search: search || undefined,
    categorySlug: categorySlug || undefined,
    sort,
    minPrice: parsePrice(first(params.minPrice)),
    maxPrice: parsePrice(first(params.maxPrice)),
    inStockOnly: first(params.inStock) === "1",
  };
}
