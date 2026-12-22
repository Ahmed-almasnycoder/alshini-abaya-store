/**
 * ⚠️ بيانات عرض تجريبية فقط (Demo Data)
 * ------------------------------------------------------------
 * - هذا الملف معزول تحت `src/data/demo/` ولا يُستخدم في منطق المتجر
 *   أو قاعدة البيانات أو لوحة الإدارة.
 * - كل عنصر يحمل العلامة `isDemo: true` وتمرير `isDemo` إلزامي عبر
 *   المصنع `demoProduct` حتى لا يختلط بمنتجات حقيقية.
 * - قاعدة ESLint تمنع استيراد هذه البيانات خارج واجهات المعاينة.
 * - تُحذف هذه الوحدة بالكامل عند ربط المنتجات الحقيقية في المرحلة 3.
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

export const DEMO_PRODUCTS: readonly DemoProduct[] = [
  demoProduct({
    id: "demo-001",
    slug: "abaya-flared-gold-embroidery",
    name: "عباية كلوش مطرزة بالخيوط الذهبية",
    subtitle: "عبايات المناسبات",
    category: "abayas",
    price: 28_500,
    compareAtPrice: 34_000,
    rating: 4.9,
    reviews: 128,
    badge: "الأكثر مبيعاً",
    colors: [
      { name: "أسود", hex: "#141210" },
      { name: "كحلي", hex: "#1d2436" },
      { name: "زيتي", hex: "#3f4536" },
    ],
    art: "abaya",
    tone: "sand",
  }),
  demoProduct({
    id: "demo-002",
    slug: "everyday-straight-abaya",
    name: "عباية يومية بقصة مستقيمة",
    subtitle: "عبايات يومية",
    category: "abayas",
    price: 18_900,
    rating: 4.7,
    reviews: 86,
    badge: "جديد",
    colors: [
      { name: "أسود", hex: "#141210" },
      { name: "رمادي", hex: "#4a4a4a" },
      { name: "بيج", hex: "#cdb9a0" },
    ],
    art: "abaya",
    tone: "ink",
  }),
  demoProduct({
    id: "demo-003",
    slug: "lace-evening-abaya",
    name: "عباية دانتيل لمناسبات المساء",
    subtitle: "عبايات المناسبات",
    category: "abayas",
    price: 42_000,
    compareAtPrice: 47_000,
    rating: 4.8,
    reviews: 64,
    badge: "حصري",
    colors: [
      { name: "أسود", hex: "#141210" },
      { name: "عنابي", hex: "#4a1c25" },
    ],
    art: "abaya",
    tone: "rose",
  }),
  demoProduct({
    id: "demo-004",
    slug: "gulf-bisht-gold-trim",
    name: "بشت خليجي بحاشية ذهبية",
    subtitle: "بشوت وعبايات",
    category: "abayas",
    price: 36_500,
    rating: 4.9,
    reviews: 41,
    colors: [
      { name: "ذهبي", hex: "#b0873e" },
      { name: "أسود", hex: "#141210" },
    ],
    art: "dress",
    tone: "sand",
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
