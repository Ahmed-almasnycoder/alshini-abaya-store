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
      <div className="absolute inset-0 pattern-arabesque-light opacity-20" aria-hidden="true" />

      <div className="relative container-page grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="relative mx-auto w-full max-w-[19rem] sm:max-w-sm">
          <div className="relative aspect-[4/5] media-frame overflow-hidden rounded-[1.5rem] border border-ivory-100/10">
            <div
              className="absolute inset-x-[16%] top-[10%] bottom-0 rounded-t-full border border-ink-900/8"
              aria-hidden="true"
            />
            <div className="relative flex h-full items-end justify-center pb-8">
              <ArtGlyph kind="abaya" className="h-[66%] w-auto text-ink-800/85" />
            </div>
          </div>

          <div className="absolute -start-3 -bottom-4 rounded-lg border border-ivory-100/12 bg-ink-900 px-4 py-2.5 sm:-start-6">
            <p className="text-[9px] tracking-wide text-ivory-200/50">من قلب</p>
            <p className="mt-0.5 font-display text-xs font-bold text-gold-300">صنعاء · اليمن</p>
          </div>
        </div>

        <div>
          <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-400">
            <span className="h-px w-6 bg-gold-500/50" aria-hidden="true" />
            قصتنا
          </p>

          <h2 className="mt-4 font-display text-3xl leading-[1.3] font-bold sm:text-4xl">
            من صنعاء،
            <br />
            <span className="text-gold-gradient">بحبّ التفاصيل</span>
          </h2>

          <p className="mt-5 max-w-xl text-[13.5px] leading-8 text-ivory-200/65">
            بدأت «الأوائل» من سؤال بسيط: لماذا تختار المرأة اليمنية بين الأناقة والحشمة؟ فبنينا
            متجراً يجمع العبايات الراقية، ومستحضرات التجميل الأصلية، والإكسسوارات التي تُكمل الإطلالة
            — بذوق يشبهك، وخدمة تشبهك أيضاً.
          </p>

          <ul className="mt-7 space-y-3">
            {PILLARS.map((item) => (
              <li key={item} className="flex items-center gap-3 text-[13px] text-ivory-100/80">
                <Check className="size-3.5 shrink-0 text-gold-400" aria-hidden="true" />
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
