import Link from "next/link";
import { ArrowLeft } from "lucide-react";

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
        <div className="grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:py-20">
          <div className="animate-fade-up">
            <p className="flex items-center gap-3 text-2xs font-semibold text-burgundy-700">
              <span className="h-px w-6 bg-burgundy-600/50" aria-hidden="true" />
              الصيني للعبايات
            </p>

            <h1 className="mt-5 text-[2.25rem] leading-[1.25] font-bold text-ink-950 sm:text-[3rem] lg:text-[3.4rem]">
              عبايات بتفاصيل هادئة،
              <br />
              <span className="text-burgundy-700">تُشبهك في كل مناسبة.</span>
            </h1>

            <p className="mt-5 max-w-md text-sm leading-7 text-ink-500 sm:text-[15px]">
              تشكيلة مختارة من العبايات السوداء والخمارات والبراقع — من صنعاء إلى بابك.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button asChild size="lg" variant="burgundy">
                <Link href="/abayas">
                  تسوّقي التشكيلة
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Link
                href="/#new-arrivals"
                className="group inline-flex min-h-11 items-center gap-2 border-b border-ink-900/20 pb-1.5 text-sm font-medium text-ink-800 transition-colors hover:border-burgundy-600 hover:text-burgundy-700"
              >
                وصل حديثاً
                <ArrowLeft
                  className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>

          <div className="relative">
            <HeroArt />
          </div>
        </div>
      </div>
    </section>
  );
}
