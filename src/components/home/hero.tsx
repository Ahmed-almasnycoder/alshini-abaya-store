import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { HeroArt } from "@/components/home/hero-art";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section className="bg-white pt-6 pb-10 sm:pt-10 sm:pb-14">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-xl border border-ink-100 bg-gradient-to-l from-champagne-light via-[#f8f4ed] to-white px-6 py-10 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
            <div className="animate-fade-up text-center lg:text-start">
              <p className="inline-flex items-center gap-2 rounded-full border border-champagne bg-white/80 px-4 py-1 text-2xs font-medium tracking-[0.14em] text-champagne-dark">
                الصيني للعبايات
              </p>

              <h1 className="mt-5 text-[2.1rem] leading-[1.2] font-bold text-ink-950 sm:text-[2.85rem] lg:text-[3.25rem]">
                أناقة هادئة،
                <br />
                <span className="text-champagne-dark">تليق بحضوركِ</span>
              </h1>

              <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-ink-600 lg:mx-0">
                تشكيلة عبايات مختارة بعناية — اطلبي مباشرةً عبر واتساب.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                <Button
                  asChild
                  size="lg"
                  variant="primary"
                  className="rounded-sm bg-ink-950 px-8 text-white hover:bg-ink-800"
                >
                  <Link href="/abayas">
                    اكتشفي التشكيلة
                    <ArrowLeft className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="rounded-sm border-ink-900 bg-white px-7 text-ink-950 hover:bg-ink-950 hover:text-white"
                >
                  <Link href="/#new-arrivals">شاهدي الجديد</Link>
                </Button>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[340px] lg:max-w-[360px]">
              <HeroArt />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
