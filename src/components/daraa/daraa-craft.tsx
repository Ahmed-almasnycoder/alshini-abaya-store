import { Gem, MessageCircle, Ruler, Sparkles, type LucideIcon } from "lucide-react";

import { DaraaSectionHeading } from "@/components/daraa/daraa-section-heading";

const PILLARS: ReadonlyArray<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: Gem,
    title: "خامات منتقاة",
    text: "أقمشة منسدلة ناعمة تُختار بعناية لتمنحكِ الراحة والأناقة طوال المناسبة.",
  },
  {
    icon: Sparkles,
    title: "تطريز بتفاصيل دقيقة",
    text: "صدريات وأكمام بلمسات ذهبية ولؤلؤية مستوحاة من روح التراث اليمني.",
  },
  {
    icon: Ruler,
    title: "مقاسات مدروسة",
    text: "دليل مقاسات خاص بالدروع من S حتى XL، مع مقاس موحد بقصّة واسعة.",
  },
  {
    icon: MessageCircle,
    title: "استشارة قبل الطلب",
    text: "نساعدكِ في اختيار اللون والمقاس عبر واتساب قبل تأكيد الطلب وتجهيزه.",
  },
];

/** ركائز الحرفة في فرع الدروع — أيقونات داخل معيّنات ذهبية. */
export function DaraaCraft() {
  return (
    <section aria-labelledby="daraa-craft-title" className="border-t border-ink-100 bg-ivory-50 py-14 sm:py-20">
      <div className="container-page">
        <DaraaSectionHeading
          id="daraa-craft-title"
          eyebrow="سرّ الدرع الفاخر"
          title="تفاصيل تصنع الفرق"
        />

        <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="group flex flex-col items-center text-center">
              <span className="relative grid size-16 place-items-center">
                <span
                  aria-hidden="true"
                  className="absolute inset-1.5 rotate-45 rounded-lg border border-daraa-gold/60 bg-champagne-light transition-all duration-500 group-hover:rotate-[135deg] group-hover:border-daraa-gold group-hover:bg-daraa-night"
                />
                <Icon
                  className="relative size-5 text-champagne-dark transition-colors duration-500 group-hover:text-daraa-gold-light"
                  aria-hidden="true"
                />
              </span>
              <h3 className="mt-5 font-display text-base font-bold text-ink-950">{title}</h3>
              <p className="mt-2 max-w-[16rem] text-xs leading-6 text-ink-500">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
