/**
 * ⚠️ بيانات عرض تجريبية فقط (Demo Data)
 * ------------------------------------------------------------
 * - هذا الملف معزول تحت `src/data/demo/` ولا يُستخدم في منطق المتجر
 *   أو قاعدة البيانات أو لوحة الإدارة.
 * - كل عنصر يحمل العلامة `isDemo: true` وتمرير `isDemo` إلزامي عبر
 *   المصنع `demoProduct` حتى لا يختلط بمنتجات حقيقية.
 * - قاعدة ESLint تمنع استيراد هذه البيانات خارج واجهات المعاينة.
 * - تُحذف هذه الوحدة بالكامل عند ربط المنتجات الحقيقية بقاعدة البيانات.
 * - الصور المحلية في `public/images/abayas/` مرتبطة بهذه البيانات التجريبية.
 */

import type { DepartmentSlug, Product, ProductMedia } from "@/types/domain";

export type DemoProduct = Product &
  ProductMedia & {
    readonly isDemo: true;
  };

type DemoProductInput = Omit<DemoProduct, "isDemo">;

function demoProduct(input: DemoProductInput): DemoProduct {
  return { isDemo: true, ...input };
}

const BLACK: readonly { name: string; hex: string }[] = [{ name: "أسود", hex: "#141210" }];

export const DEMO_PRODUCTS: readonly DemoProduct[] = [
  demoProduct({
    id: "demo-001",
    slug: "abaya-floral-applique",
    name: "عباية سوداء بتطريز زهري",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 32_500,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-floral-applique.webp",
  }),
  demoProduct({
    id: "demo-002",
    slug: "abaya-pleated-wide-sleeves",
    name: "عباية سوداء بكسرات وأكمام واسعة",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 29_500,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-pleated-wide-sleeves.webp",
  }),
  demoProduct({
    id: "demo-003",
    slug: "abaya-lace-sleeves",
    name: "عباية سوداء بأكمام دانتيل",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 27_500,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-lace-sleeves.webp",
  }),
  demoProduct({
    id: "demo-004",
    slug: "abaya-shimmer-details",
    name: "عباية سوداء بلمسة لامعة",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 25_000,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-shimmer-details.webp",
  }),
  demoProduct({
    id: "demo-005",
    slug: "abaya-ruffle-details",
    name: "عباية سوداء بتفاصيل دانتيل",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 26_500,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-ruffle-details.webp",
  }),
  demoProduct({
    id: "demo-006",
    slug: "abaya-embroidered-sleeves",
    name: "عباية سوداء بأكمام مطرزة",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 33_000,
    rating: 0,
    reviews: 0,
    badge: "حصري",
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-embroidered-sleeves.webp",
  }),
  demoProduct({
    id: "demo-007",
    slug: "abaya-sheer-lace-cuffs",
    name: "عباية سوداء بأكمام دانتيل مطرزة",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 31_000,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-sheer-lace-cuffs.webp",
  }),
  demoProduct({
    id: "demo-008",
    slug: "abaya-back-embroidery",
    name: "عباية سوداء بتطريز خلفي",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 30_000,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-back-embroidery.webp",
  }),
  demoProduct({
    id: "demo-009",
    slug: "abaya-embroidered-hem",
    name: "عباية سوداء بتطريز الذيل",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 34_000,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-embroidered-hem.webp",
  }),
  demoProduct({
    id: "demo-010",
    slug: "abaya-sparkling-sleeves",
    name: "عباية سوداء بأكمام لامعة",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 28_500,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-sparkling-sleeves.webp",
  }),
  demoProduct({
    id: "demo-011",
    slug: "abaya-soft-embroidery",
    name: "عباية سوداء بتطريز ناعم",
    subtitle: "عبايات سوداء",
    category: "abayas",
    price: 35_000,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-soft-embroidery.webp",
  }),
  demoProduct({
    id: "demo-012",
    slug: "layered-black-khimar",
    name: "خمار أسود بطبقات واسعة",
    subtitle: "خمارات",
    category: "abayas",
    price: 16_500,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/product-layered-khimar.jpg",
  }),
  demoProduct({
    id: "demo-013",
    slug: "black-khimar-with-niqab",
    name: "خمار أسود مع نقاب",
    subtitle: "براقع",
    category: "abayas",
    price: 18_500,
    rating: 0,
    reviews: 0,
    colors: BLACK,
    art: "abaya",
    tone: "ink",
    imageUrl: "/images/abayas/category-niqabs.jpg",
  }),
];

export function getDemoProductsByCategory(category: DepartmentSlug): readonly DemoProduct[] {
  return DEMO_PRODUCTS.filter((product) => product.category === category);
}

/** مختارات «الصيني للعبايات» من بيانات المعاينة. */
export function getDemoFeaturedProducts(limit = 8): readonly DemoProduct[] {
  return DEMO_PRODUCTS.slice(0, Math.max(0, limit));
}

export function getDemoNewArrivals(limit = 4): readonly DemoProduct[] {
  return DEMO_PRODUCTS.filter((product) => product.badge === "جديد").slice(0, limit);
}

export function getDemoCategoryCount(category: DepartmentSlug): number {
  return DEMO_PRODUCTS.filter((product) => product.category === category).length;
}
