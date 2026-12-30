/**
 * ⚠️ بيانات عرض تجريبية فقط (Demo Data)
 * ------------------------------------------------------------
 * - هذا الملف معزول تحت `src/data/demo/` ولا يُستخدم في منطق المتجر
 *   أو قاعدة البيانات أو لوحة الإدارة.
 * - كل عنصر يحمل العلامة `isDemo: true` وتمرير `isDemo` إلزامي عبر
 *   المصنع `demoProduct` حتى لا يختلط بمنتجات حقيقية.
 * - قاعدة ESLint تمنع استيراد هذه البيانات خارج واجهات المعاينة.
 * - تُحذف هذه الوحدة بالكامل عند ربط المنتجات الحقيقية بقاعدة البيانات.
 * - الصور المحلية في `public/images/abayas/` و`public/images/daraa/` مرتبطة بهذه البيانات.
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
  // --- منتجات معاينة محلية لقسم الدروع ---
  demoProduct({
    id: "demo-101",
    slug: "daraa-emerald-champagne",
    name: "درع زمردي بتطريز شامبين فاخر",
    subtitle: "دروع مطرّزة",
    category: "daraa",
    price: 36_000,
    compareAtPrice: 41_000,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: [{ name: "زمردي", hex: "#1b4d3e" }],
    art: "daraa",
    tone: "sage",
    imageUrl: "/images/daraa/hero-daraa.jpg",
  }),
  demoProduct({
    id: "demo-102",
    slug: "daraa-adani-burgundy",
    name: "درع عدني عنابي بأكمام شيفون",
    subtitle: "دروع عدنية",
    category: "daraa",
    price: 31_500,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: [{ name: "عنابي", hex: "#5b1f2c" }],
    art: "daraa",
    tone: "rose",
    imageUrl: "/images/daraa/adani-daraa.jpg",
  }),
  demoProduct({
    id: "demo-103",
    slug: "daraa-sanaani-navy",
    name: "درع صنعاني كحلي بصدرية مطرّزة",
    subtitle: "دروع صنعانية",
    category: "daraa",
    price: 34_000,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: [{ name: "كحلي", hex: "#1c2b4a" }],
    art: "daraa",
    tone: "ink",
    imageUrl: "/images/daraa/sanaani-daraa.jpg",
  }),
  demoProduct({
    id: "demo-104",
    slug: "daraa-occasion-champagne",
    name: "درع مناسبات شامبين مرصّع باللؤلؤ",
    subtitle: "دروع مناسبات",
    category: "daraa",
    price: 38_500,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: [{ name: "شامبين وردي", hex: "#d6b7ad" }],
    art: "daraa",
    tone: "sand",
    imageUrl: "/images/daraa/occasion-daraa.jpg",
  }),
  demoProduct({
    id: "demo-105",
    slug: "daraa-daily-sage",
    name: "درع يومي أخضر زيتوني هادئ",
    subtitle: "دروع يومية",
    category: "daraa",
    price: 22_500,
    rating: 0,
    reviews: 0,
    colors: [{ name: "زيتوني فاتح", hex: "#8a9a80" }],
    art: "daraa",
    tone: "sage",
    imageUrl: "/images/daraa/daily-daraa.jpg",
  }),
  demoProduct({
    id: "demo-106",
    slug: "daraa-black-gold-embroidered",
    name: "درع أسود مطرّز بالذهبي المعتّق",
    subtitle: "دروع مطرّزة",
    category: "daraa",
    price: 37_000,
    rating: 0,
    reviews: 0,
    badge: "حصري",
    colors: [{ name: "أسود وذهبي", hex: "#1a1917" }],
    art: "daraa",
    tone: "ink",
    imageUrl: "/images/daraa/embroidered-daraa.jpg",
  }),
  demoProduct({
    id: "demo-107",
    slug: "daraa-sand-shawl-set",
    name: "طقم درع رملي مع شال حريري",
    subtitle: "أطقم شال",
    category: "daraa",
    price: 39_500,
    rating: 0,
    reviews: 0,
    badge: "حصري",
    colors: [{ name: "رملي", hex: "#d8cbb8" }],
    art: "daraa",
    tone: "sand",
    imageUrl: "/images/daraa/shawl-set-daraa.jpg",
  }),
  demoProduct({
    id: "demo-108",
    slug: "daraa-sky-embroidered-mannequin",
    name: "درع شيفون سماوي بتطريز أغصان فضي",
    subtitle: "دروع مطرّزة",
    category: "daraa",
    price: 35_000,
    compareAtPrice: 40_000,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: [{ name: "سماوي هادئ", hex: "#9cb8c9" }],
    art: "daraa",
    tone: "sand",
    imageUrl: "/images/daraa/mannequin-sky-embroidered.jpg",
  }),
  demoProduct({
    id: "demo-109",
    slug: "daraa-emerald-gold-mannequin",
    name: "درع عدني زمردي بتطريز ذهبي متموج",
    subtitle: "دروع عدنية",
    category: "daraa",
    price: 36_500,
    rating: 0,
    reviews: 0,
    badge: "جديد",
    colors: [{ name: "زمردي عميق", hex: "#12342b" }],
    art: "daraa",
    tone: "sage",
    imageUrl: "/images/daraa/mannequin-emerald-gold.jpg",
  }),
  demoProduct({
    id: "demo-110",
    slug: "daraa-burgundy-pearl-mannequin",
    name: "درع مناسبات عنابي مرصّع بالفضي واللؤلؤ",
    subtitle: "دروع مناسبات",
    category: "daraa",
    price: 38_000,
    rating: 0,
    reviews: 0,
    badge: "حصري",
    colors: [{ name: "عنابي فاخر", hex: "#6a2130" }],
    art: "daraa",
    tone: "rose",
    imageUrl: "/images/daraa/mannequin-burgundy-pearl.jpg",
  }),
];

export function getDemoProductsByCategory(category: DepartmentSlug): readonly DemoProduct[] {
  return DEMO_PRODUCTS.filter((product) => product.category === category);
}

/** مختارات «الصيني للعبايات والدروع» من بيانات المعاينة. */
export function getDemoFeaturedProducts(
  limit = 8,
  category?: DepartmentSlug,
): readonly DemoProduct[] {
  const pool = category
    ? DEMO_PRODUCTS.filter((product) => product.category === category)
    : DEMO_PRODUCTS;

  return pool.slice(0, Math.max(0, limit));
}

export function getDemoNewArrivals(limit = 4, category?: DepartmentSlug): readonly DemoProduct[] {
  const pool = category
    ? DEMO_PRODUCTS.filter((product) => product.category === category)
    : DEMO_PRODUCTS;

  return pool.filter((product) => product.badge === "جديد").slice(0, Math.max(0, limit));
}

export function getDemoCategoryCount(category: DepartmentSlug): number {
  return DEMO_PRODUCTS.filter((product) => product.category === category).length;
}
