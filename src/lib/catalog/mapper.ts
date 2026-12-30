import { pickProductSpecs } from "@/lib/catalog/specs";
import { isStockAvailable } from "@/lib/catalog/stock";
import { getPublicStorageUrl } from "@/lib/supabase/storage";
import type {
  CategoryRow,
  ProductBadgeDb,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";
import type {
  DepartmentSlug,
  ProductBadge,
  ProductCardData,
  ProductDetail,
  ProductGalleryImage,
  ProductMedia,
  ProductVariant,
} from "@/types/domain";

const DEPARTMENTS: readonly DepartmentSlug[] = ["abayas", "daraa"];

const DEPARTMENT_MEDIA: Record<DepartmentSlug, ProductMedia> = {
  abayas: { art: "abaya", tone: "sand" },
  daraa: { art: "daraa", tone: "rose" },
};

const BADGE_LABELS: Record<ProductBadgeDb, ProductBadge> = {
  new: "جديد",
  bestseller: "الأكثر مبيعاً",
  sale: "خصم",
  exclusive: "حصري",
};

const CATEGORY_ART_HINTS: readonly { match: RegExp; media: ProductMedia }[] = [
  { match: /daraa|درع|دروع|شال/, media: { art: "daraa", tone: "rose" } },
  { match: /bisht|بشت|dress|فستان/, media: { art: "dress", tone: "sand" } },
];

export function isDepartmentSlug(value: string): value is DepartmentSlug {
  return DEPARTMENTS.includes(value as DepartmentSlug);
}

export function mediaForCategory(
  department: string,
  categorySlug?: string,
  categoryName?: string,
): ProductMedia {
  const base = isDepartmentSlug(department)
    ? DEPARTMENT_MEDIA[department]
    : DEPARTMENT_MEDIA.abayas;
  const haystack = `${categorySlug ?? ""} ${categoryName ?? ""}`;
  const hint = CATEGORY_ART_HINTS.find(({ match }) => match.test(haystack));

  return hint ? { ...base, ...hint.media } : base;
}

export function mapProductBadge(badge: ProductBadgeDb | null): ProductBadge | undefined {
  return badge ? BADGE_LABELS[badge] : undefined;
}

type ProductRowWithCategory = ProductRow & {
  categories: Pick<CategoryRow, "department" | "name" | "slug"> | null;
};

export type CatalogRowMedia = {
  images: readonly ProductImageRow[];
  variants: readonly ProductVariantRow[];
};

function uniqueColors(
  variants: readonly ProductVariantRow[],
  images: readonly ProductImageRow[],
) {
  const seen = new Set<string>();
  const colors: { name: string; hex: string }[] = [];

  for (const variant of variants) {
    if (!variant.color_name || !variant.color_hex || seen.has(variant.color_name)) {
      continue;
    }

    seen.add(variant.color_name);
    colors.push({ name: variant.color_name, hex: variant.color_hex });
  }

  for (const image of images) {
    if (!image.color_name || !image.color_hex || seen.has(image.color_name)) {
      continue;
    }

    seen.add(image.color_name);
    colors.push({ name: image.color_name, hex: image.color_hex });
  }

  return colors;
}

export function isVariantStockPositive(variant: ProductVariantRow) {
  return variant.is_active && isStockAvailable(variant.stock_quantity);
}

export function hasStock(row: ProductRow, variants: readonly ProductVariantRow[]): boolean {
  if (variants.length > 0) {
    return variants.some(isVariantStockPositive);
  }

  return isStockAvailable(row.stock_quantity);
}

function primaryImage(images: readonly ProductImageRow[]) {
  const sorted = [...images].sort(
    (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order,
  );

  return sorted[0] ?? null;
}

export function mapProductRow(
  row: ProductRowWithCategory,
  media: CatalogRowMedia,
): ProductCardData {
  const department = row.categories?.department ?? "abayas";
  const category: DepartmentSlug = isDepartmentSlug(department) ? department : "abayas";
  const variants = media.variants.filter((variant) => variant.is_active);
  const image = primaryImage(media.images);
  const imageUrl = image ? getPublicStorageUrl("product-images", image.storage_path) : null;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle ?? row.categories?.name ?? "",
    category,
    price: row.price,
    compareAtPrice: row.compare_at_price ?? undefined,
    rating: Number(row.rating),
    reviews: row.reviews_count,
    badge: mapProductBadge(row.badge),
    colors: uniqueColors(variants, media.images),
    inStock: hasStock(row, variants),
    ...mediaForCategory(department, row.categories?.slug, row.categories?.name),
    imageUrl: imageUrl ?? undefined,
  };
}

function galleryImages(images: readonly ProductImageRow[]): ProductGalleryImage[] {
  return [...images]
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order)
    .map((image) => ({
      url: getPublicStorageUrl("product-images", image.storage_path) ?? "",
      alt: image.alt_text ?? "",
      colorName: image.color_name ?? null,
      colorHex: image.color_hex ?? null,
    }))
    .filter((image) => image.url.length > 0);
}

function mapVariants(variants: readonly ProductVariantRow[]): ProductVariant[] {
  return variants
    .filter((variant) => variant.is_active)
    .map((variant) => ({
      id: variant.id,
      size: variant.size,
      colorName: variant.color_name,
      colorHex: variant.color_hex,
      priceDelta: variant.price_delta,
      stockQuantity: variant.stock_quantity,
    }));
}

export function mapProductDetail(
  row: ProductRowWithCategory,
  media: CatalogRowMedia,
): ProductDetail {
  const card = mapProductRow(row, media);

  return {
    ...card,
    description: row.description ?? "",
    categoryName: row.categories?.name ?? card.subtitle,
    categorySlug: row.categories?.slug ?? undefined,
    images: galleryImages(media.images),
    variants: mapVariants(media.variants),
    stockQuantity: row.stock_quantity,
    specs: pickProductSpecs(row),
  };
}
