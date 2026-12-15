import Link from "next/link";
import { ArrowLeft, Star } from "lucide-react";

import { HeroArt } from "@/components/home/hero-art";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-ink-900/8">
      <div
        className="absolute inset-0 bg-gradient-to-b from-ivory-100/70 via-ivory-50 to-ivory-50"
        aria-hidden="true"
      />

      <div className="relative container-page">
        <div className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1fr_1.02fr] lg:gap-14 lg:py-20">
          <div className="animate-fade-up">
            <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.3em] text-gold-700">
              <span className="h-px w-8 bg-gold-600/50" aria-hidden="true" />
              تشكيلة 2026
            </p>

            <h1 className="mt-6 text-[2.4rem] leading-[1.22] font-bold text-ink-950 sm:text-[3.2rem] lg:text-[3.9rem]">
              تفاصيل تُشبهك،
              <br />
              من العباية إلى
              <br />
              <span className="text-gold-gradient">اللمسة الأخيرة</span>
            </h1>

            <p className="mt-6 max-w-md text-sm leading-8 text-ink-500 sm:text-[15px]">
              عبايات مختارة بعناية، ومستحضرات تجميل أصلية، وإكسسوارات تُكمل إطلالتك — من قلب صنعاء
              إلى بابك.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button asChild size="lg" variant="primary">
                <Link href="/abayas">
                  تسوّقي العبايات
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Link
                href="/cosmetics"
                className="group inline-flex items-center gap-2 border-b border-ink-900/20 pb-1.5 text-sm font-medium text-ink-800 transition-colors hover:border-gold-600 hover:text-gold-700"
              >
                اكتشفي التجميل
                <ArrowLeft className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1" />
              </Link>
            </div>

            <dl className="mt-12 flex max-w-lg flex-wrap gap-x-10 gap-y-5 border-t border-ink-900/10 pt-6">
              <div>
                <dt className="text-[10px] tracking-[0.14em] text-ink-500">قطعة مختارة</dt>
                <dd className="mt-1 font-display text-lg font-bold text-ink-950">+120</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.14em] text-ink-500">التوصيل</dt>
                <dd className="mt-1 font-display text-sm font-bold text-ink-950">كل المحافظات</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.14em] text-ink-500">تقييم العملاء</dt>
                <dd className="mt-1 flex items-center gap-1 font-display text-lg font-bold text-ink-950">
                  4.9
                  <Star className="size-3.5 fill-gold-500 text-gold-500" aria-hidden="true" />
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative">
            <HeroArt />
          </div>
        </div>
      </div>
    </section>
  );
}
