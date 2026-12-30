import { ABAYAS_SUBCATEGORIES, DARAA_SUBCATEGORIES } from "@/lib/constants";
import type { HomeCategoryItem } from "@/lib/home-categories";
import type { ProductArtKey, ProductTone } from "@/types/domain";

/** صور الواجهة الرئيسية — ملفات محلية عالية الجودة. */
export const HOME_HERO_IMAGE = {
  src: "/images/abayas/hero-editorial.jpg",
  alt: "عباية سوداء فاخرة من تشكيلة الصيني للعبايات والدروع",
} as const;

export const HOME_HERO_DARAA_IMAGE = {
  src: "/images/daraa/hero-daraa.jpg",
  alt: "درع يمني فاخر باللون الزمردي مع تطريز شامبين من الصيني للعبايات والدروع",
} as const;

export const HOME_STORY_IMAGE = {
  src: "/images/abayas/story-abaya.webp",
  alt: "عباية سوداء كلاسيكية بقصة هادئة من الصيني للعبايات والدروع",
} as const;

type CategoryCover = {
  readonly imageUrl?: string;
  readonly imageAlt?: string;
  readonly art: ProductArtKey;
  readonly tone: ProductTone;
};

/** أغلفة أقسام العبايات الستة المعتمدة. */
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

/** أغلفة أقسام الدروع الستة المعتمدة بصور استوديو محلية متناسقة. */
const DARAA_CATEGORY_COVERS: Record<(typeof DARAA_SUBCATEGORIES)[number]["slug"], CategoryCover> = {
  "adani-daraa": {
    imageUrl: "/images/daraa/adani-daraa.jpg",
    imageAlt: "درع عدني عنابي بتطريز ذهبي ناعم",
    art: "daraa",
    tone: "rose",
  },
  "sanaani-daraa": {
    imageUrl: "/images/daraa/sanaani-daraa.jpg",
    imageAlt: "درع صنعاني كحلي بصدرية مطرّزة",
    art: "daraa",
    tone: "ink",
  },
  "occasion-daraa": {
    imageUrl: "/images/daraa/occasion-daraa.jpg",
    imageAlt: "درع مناسبات شامبين وردي مرصّع باللؤلؤ",
    art: "daraa",
    tone: "sand",
  },
  "daily-daraa": {
    imageUrl: "/images/daraa/daily-daraa.jpg",
    imageAlt: "درع يومي أخضر زيتوني هادئ",
    art: "daraa",
    tone: "sage",
  },
  "embroidered-daraa": {
    imageUrl: "/images/daraa/embroidered-daraa.jpg",
    imageAlt: "درع أسود مطرّز بخيوط ذهبية فاخرة",
    art: "daraa",
    tone: "ink",
  },
  "shawl-sets": {
    imageUrl: "/images/daraa/shawl-set-daraa.jpg",
    imageAlt: "طقم درع رملي مع شال حريري مطرّز",
    art: "daraa",
    tone: "sand",
  },
};

export const HOME_CATEGORIES: readonly HomeCategoryItem[] = ABAYAS_SUBCATEGORIES.map(
  (category) => ({
    ...category,
    department: "abayas" as const,
    ...CATEGORY_COVERS[category.slug],
  }),
);

export const HOME_DARAA_CATEGORIES: readonly HomeCategoryItem[] = DARAA_SUBCATEGORIES.map(
  (category) => ({
    ...category,
    department: "daraa" as const,
    ...DARAA_CATEGORY_COVERS[category.slug],
  }),
);
