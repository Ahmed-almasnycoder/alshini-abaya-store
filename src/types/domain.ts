/** أنواع مجال المتجر — مشتركة بين الواجهة والبيانات. */

export type DepartmentSlug = "abayas" | "cosmetics" | "accessories";

export type ProductArtKey =
  | "abaya"
  | "dress"
  | "lipstick"
  | "serum"
  | "perfume"
  | "foundation"
  | "bag"
  | "jewelry"
  | "scarf"
  | "belt";

export type ProductTone = "sand" | "rose" | "ink" | "sage";

export type ProductBadge = "جديد" | "الأكثر مبيعاً" | "خصم" | "حصري";

export type ProductColor = {
  readonly name: string;
  readonly hex: string;
};

export type Department = {
  readonly slug: DepartmentSlug;
  readonly name: string;
  readonly href: string;
  readonly eyebrow: string;
  readonly description: string;
  readonly art: ProductArtKey;
  readonly tone: ProductTone;
};

/**
 * الشكل العام لبطاقة المنتج في الواجهة.
 * لا يعتمد على بيانات العرض التجريبية، ويصلح لمنتجات Supabase لاحقاً.
 */
export type ProductCardData = {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly subtitle: string;
  readonly category: DepartmentSlug;
  readonly price: number;
  readonly compareAtPrice?: number;
  readonly rating: number;
  readonly reviews: number;
  readonly badge?: ProductBadge;
  readonly colors?: readonly ProductColor[];
  readonly art: ProductArtKey;
  readonly tone: ProductTone;
};
