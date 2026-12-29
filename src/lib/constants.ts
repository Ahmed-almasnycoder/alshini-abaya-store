import type { Department } from "@/types/domain";

/** الرقم المعتمد لواتساب التاجر — مصدر مركزي واحد لكل روابط التواصل. */
const WHATSAPP_NUMBER = "967774598155";

export const STORE = {
  name: "الصيني للعبايات",
  fullName: "الصيني للعبايات",
  tagline: "عبايات مختارة بعناية",
  description: "عبايات مختارة بعناية بقصّات يومية ومناسبات وبشوت خليجية — تعز، التربة، الحامد مول.",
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
    eyebrow: "",
    description: "",
    art: "abaya",
    tone: "sand",
  },
];

export const NAV_LINKS = [
  { label: "الكل", href: "/abayas" },
  { label: "عبايات سوداء", href: "/abayas?category=black-abayas" },
  { label: "عبايات ملونة", href: "/abayas?category=colored-abayas" },
  { label: "عبايات واسعة", href: "/abayas?category=wide-abayas" },
  { label: "عبايات بناتي", href: "/abayas?category=girls-abayas" },
  { label: "خمارات", href: "/abayas?category=khimars" },
  { label: "براقع", href: "/abayas?category=niqabs" },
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

export const FOOTER_LINKS = {
  shop: [
    { label: "العبايات", href: "/abayas" },
    { label: "وصل حديثاً", href: "/#new-arrivals" },
    { label: "قصتنا", href: "/#story" },
  ],
  help: [
    { label: "الأسئلة الشائعة", href: "/#faq" },
    { label: "حسابي", href: "/account" },
  ],
} as const;

export const ANNOUNCEMENTS = [
  "تأكيد الطلب عبر واتساب",
  "الدفع والتوصيل بالاتفاق عبر واتساب",
  "قطع مختارة بعناية — كميات محدودة",
  "للاستفسار عن المقاسات راسلينا على واتساب",
] as const;
