import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

import { ArtGlyph } from "@/components/product/product-art";
import { Button } from "@/components/ui/button";

const PILLARS = [
  "انتقاء شخصي لكل قطعة قبل عرضها",
  "تغليف أنيق يليق بالهدية",
  "متابعة الطلب خطوة بخطوة حتى بابك",
];

export function BrandStory() {
  return (
    <section
      id="story"
      className="relative scroll-mt-24 overflow-hidden bg-ink-950 py-16 text-ivory-100 sm:py-20 lg:py-24"
    >
      <div className="absolute inset-0 pattern-arabesque-light opacity-60" aria-hidden="true" />
      <div
        className="absolute end-1/4 -top-32 size-80 rounded-full bg-gold-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative container-page grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div className="relative mx-auto w-full max-w-xs sm:max-w-sm">
          <div className="relative aspect-[4/5] overflow-hidden rounded-t-[9rem] rounded-b-3xl border border-gold-500/25 bg-gradient-to-b from-ink-800 to-ink-900">
            <div
              className="absolute inset-0 pattern-arabesque-light opacity-70"
              aria-hidden="true"
            />
            <div className="absolute inset-x-8 top-10 bottom-0 rounded-t-full border border-gold-300/20" />
            <div className="relative flex h-full items-end justify-center pb-8">
              <ArtGlyph kind="abaya" className="h-[68%] w-auto text-gold-300/80" />
            </div>
          </div>

          <div className="absolute -start-3 -bottom-5 rounded-2xl border border-gold-500/25 bg-ink-900/95 px-4 py-3 shadow-lift backdrop-blur sm:-start-6">
            <p className="text-[10px] text-ivory-200/60">من قلب</p>
            <p className="mt-0.5 font-display text-sm font-bold text-gold-300">صنعاء · اليمن</p>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-gold-400">
            <span className="h-px w-8 bg-gold-500/60" aria-hidden="true" />
            قصتنا
          </div>

          <h2 className="mt-4 font-display text-3xl leading-[1.3] font-extrabold sm:text-4xl">
            من صنعاء،
            <br />
            <span className="text-gold-gradient">بحبّ التفاصيل</span>
          </h2>

          <p className="mt-5 max-w-xl text-sm leading-8 text-ivory-200/70">
            بدأت «الأوائل» من سؤال بسيط: لماذا تختار المرأة اليمنية بين الأناقة والحشمة؟ فبنينا
            متجراً يجمع العبايات الراقية، ومستحضرات التجميل الأصلية، والإكسسوارات التي تُكمل الإطلالة
            — بذوق يشبهك، وخدمة تشبهك أيضاً.
          </p>

          <ul className="mt-7 space-y-3">
            {PILLARS.map((item) => (
              <li key={item} className="flex items-center gap-3 text-sm text-ivory-100/85">
                <span className="grid size-6 shrink-0 place-items-center rounded-full border border-gold-500/40 text-gold-400">
                  <Check className="size-3.5" aria-hidden="true" />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <Button asChild variant="light" className="mt-8">
            <Link href="#departments">
              تسوّقي الآن
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
