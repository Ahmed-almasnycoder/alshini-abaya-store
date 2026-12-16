import type { Product, ProductCardData, ProductMedia } from "@/types/domain";

/**
 * Mapper بين نموذج البيانات ونموذج العرض.
 * يُستدعى عند حدود الواجهة فقط، ويُسقط أي حقول إضافية (مثل `isDemo`)
 * حتى لا تتسرّب بيانات الطبقات الأخرى إلى بطاقة المنتج.
 */
export function toProductCardData(product: Product & ProductMedia): ProductCardData {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    subtitle: product.subtitle,
    category: product.category,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    rating: product.rating,
    reviews: product.reviews,
    badge: product.badge,
    colors: product.colors,
    inStock: product.inStock,
    art: product.art,
    tone: product.tone,
    imageUrl: product.imageUrl,
  };
}
