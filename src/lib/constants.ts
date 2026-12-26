import type { Department } from "@/types/domain";

/** الرقم المعتمد لواتساب التاجر — مصدر مركزي واحد لكل روابط التواصل. */
const WHATSAPP_NUMBER = "967774598155";

export const STORE = {
  name: "الصيني للعبايات",
  fullName: "الصيني للعبايات",
  tagline: "عبايات مختارة بعناية",
  description: "عبايات مختارة بعناية بقصّات يومية ومناسبات وبشوت خليجية — من قلب صنعاء إلى بابك.",
  whatsapp: WHATSAPP_NUMBER,
  whatsappUrl: `https://wa.me/${WHATSAPP_NUMBER}`,
  address: "صنعاء، الجمهورية اليمنية",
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
  { label: "العبايات", href: "/abayas" },
  { label: "وصل حديثاً", href: "/#new-arrivals" },
  { label: "قصتنا", href: "/#story" },
] as const;

/** الأقسام الفرعية المعتمدة للعبايات (لا يشمل التصنيف الجذري). */
export const ABAYAS_SUBCATEGORIES = [
  { name: "عبايات سوداء", slug: "black-abayas", href: "/abayas?category=black-abayas" },
  { name: "عبايات ملونة", slug: "colored-abayas", href: "/abayas?category=colored-abayas" },
  { name: "عبايات بناتي", slug: "girls-abayas", href: "/abayas?category=girls-abayas" },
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
