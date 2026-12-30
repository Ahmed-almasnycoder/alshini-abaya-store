/** أنواع مجال المتجر — مشتركة بين الواجهة والبيانات. */

export type DepartmentSlug = "abayas" | "daraa";

export type ProductArtKey = "abaya" | "dress" | "daraa";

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
  /** متاح للبيع الآن — يُحسب من مخزون المنتج أو متغيراته. */
  readonly inStock?: boolean;
};

/**
 * خصائص عرض مؤقتة للرسم الخطي، تُفصل عن بيانات المنتج.
 * عند توفر صور حقيقية تُستبدل بوسيط صورة دون تغيير نموذج `Product`.
 */
export type ProductMedia = {
  readonly art: ProductArtKey;
  readonly tone: ProductTone;
  /** صورة المنتج الأساسية إن وُجدت؛ وإلا يُعرض الرسم الخطي. */
  readonly imageUrl?: string;
};

/**
 * نموذج عرض بطاقة المنتج = بيانات المنتج + وسيط العرض.
 * يُبنى عبر `toProductCardData()` ولا يُخزَّن في قاعدة البيانات.
 */
export type ProductCardData = Product & ProductMedia;

export type ProductGalleryImage = {
  readonly url: string;
  readonly alt: string;
  readonly colorName?: string | null;
  readonly colorHex?: string | null;
};

export type ProductVariant = {
  readonly id: string;
  readonly size: string | null;
  readonly colorName: string | null;
  readonly colorHex: string | null;
  readonly priceDelta: number;
  readonly stockQuantity: number;
};

/** حقول مواصفات اختيارية للمنتج — لا تؤثر على البطاقات أو السلة. */
export type ProductSpecs = {
  readonly modelNumber: string | null;
  readonly fabric: string | null;
  readonly cut: string | null;
  readonly sleeve: string | null;
  readonly tarha: string | null;
};

/** بيانات صفحة تفاصيل المنتج — تُبنى في طبقة البيانات ولا تُخزَّن كنموذج عرض. */
export type ProductDetail = ProductCardData & {
  readonly description: string;
  readonly categoryName: string;
  readonly categorySlug?: string;
  readonly images: readonly ProductGalleryImage[];
  readonly variants: readonly ProductVariant[];
  readonly stockQuantity: number;
  readonly specs: ProductSpecs;
};
