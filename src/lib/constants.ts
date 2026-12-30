import type { Department } from "@/types/domain";

/** الرقم المعتمد لواتساب التاجر — مصدر مركزي واحد لكل روابط التواصل. */
const WHATSAPP_NUMBER = "967774598155";

export const STORE = {
  name: "الصيني للعبايات والدروع",
  shortName: "الصيني",
  brandSubtitle: "للعبايات والدروع",
  fullName: "الصيني للعبايات والدروع",
  tagline: "عبايات ودروع مختارة بعناية",
  description:
    "عبايات ودروع يمنية مختارة بعناية بقصّات يومية ومناسبات وتطريز راقٍ — تعز، التربة، الحامد مول.",
  whatsapp: WHATSAPP_NUMBER,
  whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}`,
  /** القيم الافتراضية — تُحدَّث مباشرةً من لوحة التحكم (/admin/settings). */
  whatsappChannelUrl: "https://whatsapp.com/channel/",
  instagramUrl: "https://instagram.com/",
  googleMapsUrl: "",
  sizingVideoUrl: "https://www.youtube.com/",
  adminPhoneDisplay: "+967 774 598 155",
  address: "تعز - التربة - الحامد مول",
  hours: "السبت – الخميس · 9 صباحاً – 9 مساءً",
  currency: "YER",
  currencyLabel: "ر.ي",
} as const;

export const DEPARTMENTS: readonly Department[] = [
  {
    slug: "abayas",
    name: "العبايات",
    href: "/abayas",
    eyebrow: "تشكيلة الموسم",
    description: "عبايات سوداء وملونة وواسعة وبناتي وخمارات وبراقع مختارة بعناية.",
    art: "abaya",
    tone: "ink",
  },
  {
    slug: "daraa",
    name: "الدروع",
    href: "/daraa",
    eyebrow: "فخامة التراث",
    description: "دروع عدنية وصنعانية ومناسبات ويومية ومطرّزة وأطقم شال فاخرة.",
    art: "daraa",
    tone: "sand",
  },
];

export const NAV_LINKS = [
  { label: "الرئيسية", href: "/" },
  { label: "العبايات", href: "/abayas" },
  { label: "الدروع", href: "/daraa" },
  { label: "وصل حديثاً", href: "/#new-arrivals" },
  { label: "الأسئلة الشائعة", href: "/#faq" },
] as const;

/** الأقسام الفرعية المعتمدة للعبايات (لا يشمل التصنيف الجذري). */
export const ABAYAS_SUBCATEGORIES = [
  { name: "عبايات سوداء", slug: "black-abayas", href: "/abayas?category=black-abayas" },
  { name: "عبايات ملونة", slug: "colored-abayas", href: "/abayas?category=colored-abayas" },
  { name: "عبايات بناتي", slug: "girls-abayas", href: "/abayas?category=girls-abayas" },
  { name: "عبايات واسعة", slug: "wide-abayas", href: "/abayas?category=wide-abayas" },
  { name: "خمارات", slug: "khimars", href: "/abayas?category=khimars" },
  { name: "براقع", slug: "niqabs", href: "/abayas?category=niqabs" },
] as const;

/** الأقسام الفرعية المعتمدة للدروع (لا يشمل التصنيف الجذري). */
export const DARAA_SUBCATEGORIES = [
  { name: "دروع عدنية", slug: "adani-daraa", href: "/daraa?category=adani-daraa" },
  { name: "دروع صنعانية", slug: "sanaani-daraa", href: "/daraa?category=sanaani-daraa" },
  { name: "دروع مناسبات", slug: "occasion-daraa", href: "/daraa?category=occasion-daraa" },
  { name: "دروع يومية", slug: "daily-daraa", href: "/daraa?category=daily-daraa" },
  { name: "دروع مطرّزة", slug: "embroidered-daraa", href: "/daraa?category=embroidered-daraa" },
  { name: "أطقم شال", slug: "shawl-sets", href: "/daraa?category=shawl-sets" },
] as const;

export const FOOTER_LINKS = {
  shop: [
    { label: "العبايات", href: "/abayas" },
    { label: "الدروع", href: "/daraa" },
    { label: "وصل حديثاً", href: "/#new-arrivals" },
  ],
  help: [
    { label: "الأسئلة الشائعة", href: "/#faq" },
    { label: "حسابي", href: "/account" },
  ],
} as const;

export const ANNOUNCEMENTS = [
  "تشكيلة مختارة من العبايات والدروع",
  "تأكيد الطلب عبر واتساب",
  "الدفع والتوصيل بالاتفاق عبر واتساب",
  "للاستفسار عن المقاسات راسلينا على واتساب",
] as const;
