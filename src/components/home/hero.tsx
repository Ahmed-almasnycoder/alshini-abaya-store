import Link from "next/link";
import { ArrowLeft, Sparkles, Star } from "lucide-react";

import { HeroArt } from "@/components/home/hero-art";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-10 pb-14 sm:pt-14 sm:pb-20 lg:pt-20 lg:pb-24">
      <div className="absolute inset-0 pattern-arabesque opacity-40" aria-hidden="true" />
      <div
        className="absolute start-1/2 -top-40 size-[30rem] -translate-x-1/2 rounded-full bg-gold-200/40 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative container-page">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold-500/30 bg-white/60 px-4 py-1.5 text-[11px] text-ink-700 backdrop-blur">
              <Sparkles className="size-3.5 text-gold-600" aria-hidden="true" />
              تشكيلة 2026 — الآن في المتجر
            </div>

            <h1 className="mt-6 font-display text-[2.15rem] leading-[1.28] font-extrabold text-ink-950 sm:text-5xl sm:leading-[1.2] lg:text-[3.4rem] lg:leading-[1.15]">
              تفاصيل تُشبهك،
              <br />
              من العباية إلى
              <br />
              <span className="text-gold-gradient">اللمسة الأخيرة</span>
            </h1>

            <p className="mt-6 max-w-lg text-sm leading-8 text-ink-500 sm:text-base">
              عبايات مختارة بعناية، ومستحضرات تجميل أصلية، وإكسسوارات تُكمل إطلالتك — من قلب صنعاء
              إلى بابك.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" variant="gold">
                <Link href="/abayas">
                  تسوّقي العبايات
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/cosmetics">اكتشفي التجميل</Link>
              </Button>
            </div>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-ink-900/10 pt-6">
              <div>
                <dt className="text-[11px] text-ink-400">قطعة مختارة</dt>
                <dd className="mt-1 font-display text-lg font-bold text-ink-950">+120</dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-400">التوصيل</dt>
                <dd className="mt-1 font-display text-sm font-bold text-ink-950">كل المحافظات</dd>
              </div>
              <div>
                <dt className="text-[11px] text-ink-400">تقييم العملاء</dt>
                <dd className="mt-1 flex items-center gap-1 font-display text-lg font-bold text-ink-950">
                  4.9
                  <Star className="size-3.5 fill-gold-500 text-gold-500" aria-hidden="true" />
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative pb-6 lg:pb-0">
            <HeroArt />
          </div>
        </div>
      </div>
    </section>
  );
}
