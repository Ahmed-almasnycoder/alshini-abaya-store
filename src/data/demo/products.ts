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

import type {
  DepartmentSlug,
  ProductArtKey,
  ProductBadge,
  ProductColor,
  ProductTone,
} from "@/types/domain";

export type DemoProduct = {
  readonly isDemo: true;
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
  demoProduct({
    id: "demo-005",
    slug: "velvet-lipstick-ruby",
    name: "أحمر شفاه مخملي — روبي",
    subtitle: "مكياج الشفاه",
    category: "cosmetics",
    price: 6_800,
    compareAtPrice: 8_200,
    rating: 4.6,
    reviews: 213,
    colors: [
      { name: "روبي", hex: "#a5314a" },
      { name: "توتي", hex: "#7b2b45" },
      { name: "نيود", hex: "#c58d7c" },
    ],
    art: "lipstick",
    tone: "rose",
  }),
  demoProduct({
    id: "demo-006",
    slug: "vitamin-c-glow-serum",
    name: "سيروم فيتامين C المضيء",
    subtitle: "العناية بالبشرة",
    category: "cosmetics",
    price: 12_500,
    rating: 4.8,
    reviews: 97,
    art: "serum",
    tone: "sage",
  }),
  demoProduct({
    id: "demo-007",
    slug: "royal-oud-perfume",
    name: "عطر عود ملكي",
    subtitle: "العطور",
    category: "cosmetics",
    price: 24_000,
    rating: 4.9,
    reviews: 152,
    badge: "الأكثر مبيعاً",
    colors: [{ name: "عود فاخر", hex: "#5c3a1e" }],
    art: "perfume",
    tone: "ink",
  }),
  demoProduct({
    id: "demo-008",
    slug: "luminous-foundation",
    name: "كريم أساس مضيء بلمسة طبيعية",
    subtitle: "مكياج الوجه",
    category: "cosmetics",
    price: 9_900,
    rating: 4.5,
    reviews: 74,
    badge: "جديد",
    colors: [
      { name: "فاتح", hex: "#e8c9ad" },
      { name: "متوسط", hex: "#cf9d74" },
      { name: "غامق", hex: "#a06b48" },
    ],
    art: "foundation",
    tone: "sand",
  }),
  demoProduct({
    id: "demo-009",
    slug: "leather-half-moon-bag",
    name: "حقيبة يد جلدية نصف دائرية",
    subtitle: "الحقائب",
    category: "accessories",
    price: 15_500,
    rating: 4.7,
    reviews: 58,
    badge: "جديد",
    colors: [
      { name: "أسود", hex: "#141210" },
      { name: "بني", hex: "#6b4a30" },
    ],
    art: "bag",
    tone: "sand",
  }),
  demoProduct({
    id: "demo-010",
    slug: "gold-plated-jewelry-set",
    name: "طقم مجوهرات مطلي بالذهب",
    subtitle: "المجوهرات",
    category: "accessories",
    price: 11_900,
    compareAtPrice: 13_500,
    rating: 4.6,
    reviews: 39,
    colors: [
      { name: "ذهبي", hex: "#c9a14a" },
      { name: "فضي", hex: "#c9c9c9" },
    ],
    art: "jewelry",
    tone: "ink",
  }),
  demoProduct({
    id: "demo-011",
    slug: "arabesque-silk-scarf",
    name: "وشاح حريري بنقشة أرابيسك",
    subtitle: "الأوشحة",
    category: "accessories",
    price: 7_500,
    rating: 4.8,
    reviews: 61,
    badge: "جديد",
    colors: [
      { name: "عاجي", hex: "#f2e8d8" },
      { name: "وردي", hex: "#d9a4ad" },
      { name: "أخضر", hex: "#8ba08f" },
    ],
    art: "scarf",
    tone: "rose",
  }),
  demoProduct({
    id: "demo-012",
    slug: "slim-leather-belt",
    name: "حزام جلدي رفيع بإبزيم ذهبي",
    subtitle: "الأحزمة",
    category: "accessories",
    price: 5_200,
    rating: 4.5,
    reviews: 27,
    colors: [
      { name: "أسود", hex: "#141210" },
      { name: "كاراميل", hex: "#a97550" },
    ],
    art: "belt",
    tone: "sand",
  }),
];

export function getDemoProductsByCategory(category: DepartmentSlug): readonly DemoProduct[] {
  return DEMO_PRODUCTS.filter((product) => product.category === category);
}

/** اختيار متوازن بين الأقسام الثلاثة لعرض «مختارات الأوائل». */
export function getDemoFeaturedProducts(limit = 8): readonly DemoProduct[] {
  const byDepartment = (["abayas", "cosmetics", "accessories"] as const).map((category) =>
    getDemoProductsByCategory(category),
  );

  const selection: DemoProduct[] = [];
  let index = 0;

  while (selection.length < limit && byDepartment.some((list) => list[index])) {
    for (const list of byDepartment) {
      if (selection.length < limit && list[index]) {
        selection.push(list[index]);
      }
    }
    index += 1;
  }

  return selection;
}

export function getDemoNewArrivals(limit = 4): readonly DemoProduct[] {
  return DEMO_PRODUCTS.filter((product) => product.badge === "جديد").slice(0, limit);
}

export function getDemoCategoryCount(category: DepartmentSlug): number {
  return DEMO_PRODUCTS.filter((product) => product.category === category).length;
}
