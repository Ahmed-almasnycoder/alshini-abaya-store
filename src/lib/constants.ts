import type { Department } from "@/types/domain";

export const STORE = {
  name: "الصيني للعبايات",
  fullName: "الصيني للعبايات",
  tagline: "عبايات مختارة بعناية",
  description: "عبايات مختارة بعناية بقصّات يومية ومناسبات وبشوت خليجية — من قلب صنعاء إلى بابك.",
  phone: "+967 777 000 000",
  whatsapp: "967777000000",
  email: "hello@alsini.store",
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
    eyebrow: "أناقة محتشمة",
    description: "قصّات تُنساب برقيّ، وتطريز يحكي حكاية كل مناسبة.",
    art: "abaya",
    tone: "sand",
  },
];

export const NAV_LINKS = [
  { label: "العبايات", href: "/abayas" },
  { label: "وصل حديثاً", href: "/#new-arrivals" },
  { label: "قصتنا", href: "/#story" },
] as const;

export const FOOTER_LINKS = {
  shop: [
    { label: "العبايات", href: "/abayas" },
    { label: "وصل حديثاً", href: "/#new-arrivals" },
    { label: "قصتنا", href: "/#story" },
  ],
  help: [
    { label: "الشحن والتوصيل", href: "/#faq" },
    { label: "الدفع والتحويل البنكي", href: "/#faq" },
    { label: "الاستبدال والإرجاع", href: "/#faq" },
    { label: "الأسئلة الشائعة", href: "/#faq" },
  ],
} as const;

export const ANNOUNCEMENTS = [
  "توصيل إلى جميع المحافظات اليمنية",
  "الدفع عند الاستلام أو تحويل بنكي",
  "قطع مختارة بعناية — كميات محدودة",
  "استبدال مجاني خلال 3 أيام",
] as const;
