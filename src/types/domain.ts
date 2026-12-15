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
 * نموذج المنتج الأساسي — بيانات تجارية فقط، بلا أي خصائص عرض.
 * هذا الشكل هو ما ستُعيده طبقة البيانات (Supabase لاحقاً).
 */
export type Product = {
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
};

/**
 * خصائص عرض مؤقتة للرسم الخطي، تُفصل عن بيانات المنتج.
 * عند توفر صور حقيقية تُستبدل بوسيط صورة دون تغيير نموذج `Product`.
 */
export type ProductMedia = {
  readonly art: ProductArtKey;
  readonly tone: ProductTone;
};

/**
 * نموذج عرض بطاقة المنتج = بيانات المنتج + وسيط العرض.
 * يُبنى عبر `toProductCardData()` ولا يُخزَّن في قاعدة البيانات.
 */
export type ProductCardData = Product & ProductMedia;
