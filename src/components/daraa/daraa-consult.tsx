import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { DaraaDiamond, Qamariya } from "@/components/daraa/qamariya";
import { daraaWhatsappUrl } from "@/lib/daraa";

/** دعوة الاستشارة الختامية: لوحة زمردية بقمرية ملوّنة وزرّ واتساب برسالة جاهزة. */
export function DaraaConsult() {
  return (
    <section aria-labelledby="daraa-consult-title" className="bg-ivory-50 pb-16 sm:pb-20">
      <div className="container-page">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-daraa-emerald px-6 py-12 text-center text-daraa-cream sm:px-12 sm:py-14 md:text-start lg:px-16 lg:py-16">
          <div aria-hidden="true" className="pattern-qamariya absolute inset-0 -z-10" />
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(70%_90%_at_100%_0%,rgba(201,169,110,0.18),transparent_65%),radial-gradient(50%_80%_at_0%_100%,rgba(10,29,24,0.9),transparent_70%)]"
          />
          <Qamariya
            glass
            className="absolute -bottom-24 -left-6 -z-10 hidden w-72 text-daraa-gold/60 opacity-80 md:block lg:left-10 lg:w-80"
          />

          <div className="max-w-xl md:max-w-lg lg:max-w-xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-daraa-gold">
              <DaraaDiamond />
              استشارة خاصة
              <DaraaDiamond />
            </p>
            <h2
              id="daraa-consult-title"
              className="mt-4 font-display text-[1.7rem] leading-snug font-extrabold sm:text-[2.2rem]"
            >
              تبحثين عن درعٍ لمناسبة خاصة؟
            </h2>
            <p className="mt-4 text-sm leading-8 text-daraa-cream/70">
              أخبرينا بنوع المناسبة واللون الذي تحبّينه ومقاسكِ، ونرشّح لكِ القطع الأنسب من
              التشكيلة المتوفرة قبل تأكيد الطلب.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 md:justify-start">
              <a
                href={daraaWhatsappUrl(
                  "مرحباً، أبحث عن درع لمناسبة خاصة. المناسبة: ... اللون المفضل: ... المقاس: ...",
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-daraa-gold px-7 text-sm font-bold text-daraa-night shadow-[0_14px_30px_-12px_rgba(201,169,110,0.6)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-daraa-gold-light"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                اطلبي ترشيحاً عبر واتساب
              </a>
              <Link
                href="/abayas"
                className="group inline-flex min-h-12 items-center gap-2 rounded-full border border-daraa-gold/40 px-6 text-sm font-semibold text-daraa-cream transition-colors hover:border-daraa-gold hover:bg-white/5"
              >
                أو تصفّحي العبايات
                <ArrowLeft
                  className="size-4 transition-transform duration-300 group-hover:-translate-x-1"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
