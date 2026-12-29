import { ABAYAS_SUBCATEGORIES } from "@/lib/constants";
import type { ProductArtKey, ProductTone } from "@/types/domain";

/** صور الواجهة الرئيسية — ملفات محلية بنسبة 2:3 تُعرض كاملة عبر object-contain. */
export const HOME_HERO_IMAGE = {
  src: "/images/abayas/hero-abaya.webp",
  alt: "عباية سوداء بخطوط كريستال من تشكيلة الصيني للعبايات",
} as const;

export const HOME_STORY_IMAGE = {
  src: "/images/abayas/story-abaya.webp",
  alt: "عباية سوداء كلاسيكية بقصة هادئة من الصيني للعبايات",
} as const;

type CategoryCover = {
  readonly imageUrl?: string;
  readonly imageAlt?: string;
  readonly art: ProductArtKey;
  readonly tone: ProductTone;
};

/**
 * أغلفة الأقسام الخمسة المعتمدة.
 * يستخدم القسمان اللذان لا تتوفر لهما صور مطابقة رسماً خطياً مؤقتاً بدل صورة غير مطابقة.
 */
const CATEGORY_COVERS: Record<(typeof ABAYAS_SUBCATEGORIES)[number]["slug"], CategoryCover> = {
  "black-abayas": {
    imageUrl: "/images/abayas/product-floral-applique.webp",
    imageAlt: "عباية سوداء بتطريز زهري",
    art: "abaya",
    tone: "ink",
  },
  "colored-abayas": {
    art: "abaya",
    tone: "rose",
  },
  "girls-abayas": {
    art: "abaya",
    tone: "sage",
  },
  "wide-abayas": {
    art: "dress",
    tone: "sand",
  },
  khimars: {
    imageUrl: "/images/abayas/category-khimars.jpg",
    imageAlt: "خمار أسود واسع بطبقات أنيقة",
    art: "abaya",
    tone: "ink",
  },
  niqabs: {
    imageUrl: "/images/abayas/category-niqabs.jpg",
    imageAlt: "خمار أسود مع نقاب",
    art: "abaya",
    tone: "ink",
  },
};

export const HOME_CATEGORIES = ABAYAS_SUBCATEGORIES.map((category) => ({
  ...category,
  ...CATEGORY_COVERS[category.slug],
}));
