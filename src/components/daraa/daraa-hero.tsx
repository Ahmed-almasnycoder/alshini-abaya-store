import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, Home, MessageCircle } from "lucide-react";

import { DaraaDiamond, Qamariya } from "@/components/daraa/qamariya";
import { DEPARTMENTS } from "@/lib/constants";
import { DARAA_COLLECTION_ANCHOR, daraaWhatsappUrl } from "@/lib/daraa";
import { HOME_HERO_DARAA_IMAGE } from "@/lib/home-content";

const HIGHLIGHTS = [
  { title: "عدنية وصنعانية", text: "بروح التراث اليمني" },
  { title: "S – XL", text: "ومقاس موحد مريح" },
  { title: "واتساب", text: "تأكيد قبل التجهيز" },
] as const;

/** واجهة فرع الدروع: سطح زمردي ليلي، قمرية صنعانية، وإطار مقوّس مدمج ومناسب للهاتف وسطح المكتب. */
export function DaraaHero() {
  const sister = DEPARTMENTS.find((item) => item.slug !== "daraa");

  return (
    <section
      aria-labelledby="daraa-hero-title"
      className="relative isolate overflow-hidden bg-daraa-night text-daraa-cream"
    >
      <div aria-hidden="true" className="pattern-qamariya absolute inset-0 -z-10" />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(55%_75%_at_85%_15%,rgba(201,169,110,0.16),transparent_70%),radial-gradient(60%_70%_at_10%_95%,rgba(29,74,62,0.9),transparent_72%)]"
      />

      <div className="container-page pt-3 pb-10 sm:pt-5 sm:pb-16 lg:pb-20">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <nav aria-label="مسار التنقل" className="flex items-center gap-1.5 text-[11px] text-daraa-cream/60">
            <Link href="/" className="inline-flex items-center gap-1 transition-colors hover:text-daraa-gold-light">
              <Home className="size-3" aria-hidden="true" />
              الرئيسية
            </Link>
            <ChevronLeft className="size-3 text-daraa-cream/30" aria-hidden="true" />
            <span className="font-semibold text-daraa-gold-light" aria-current="page">
              الدروع
            </span>
          </nav>

          {sister ? (
            <Link
              href={sister.href}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-daraa-gold/30 px-3 py-1 text-[11px] font-semibold text-daraa-cream/85 transition-colors hover:border-daraa-gold hover:bg-daraa-gold hover:text-daraa-night sm:min-h-9 sm:px-3.5"
            >
              تصفّحي {sister.name}
              <ArrowLeft className="size-3" aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <div className="mt-5 grid items-center gap-7 sm:mt-8 sm:gap-12 lg:mt-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12">
          <div className="animate-fade-up text-center lg:text-start">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold text-daraa-gold sm:gap-3 sm:text-xs">
              <span aria-hidden="true" className="h-px w-6 bg-gradient-to-l from-daraa-gold to-transparent sm:w-8" />
              فخامة التراث اليمني
              <span aria-hidden="true" className="h-px w-6 bg-gradient-to-r from-daraa-gold to-transparent sm:w-8" />
            </p>

            <h1
              id="daraa-hero-title"
              className="mt-3 font-display text-[1.8rem] leading-[1.2] font-extrabold sm:mt-4 sm:text-[2.7rem] lg:text-[3.35rem]"
            >
              دروعٌ تُروى
              <br />
              <span className="text-daraa-gradient animate-shimmer-gold">بحكاية الأصالة</span>
            </h1>

            <p className="mx-auto mt-3 max-w-md text-[13px] leading-6 text-daraa-cream/70 sm:mt-4 sm:text-[15px] sm:leading-7 lg:mx-0">
              دروع عدنية وصنعانية، ودروع مناسبات وأطقم مطرّزة — خامات منسدلة وتفاصيل تطريز
              مختارة لتليق بحضوركِ في كل مناسبة.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:mt-7 sm:gap-3 lg:justify-start">
              <Link
                href={`#${DARAA_COLLECTION_ANCHOR}`}
                className="group inline-flex min-h-10 items-center gap-2 rounded-full bg-daraa-gold px-5 text-xs font-bold text-daraa-night shadow-[0_12px_26px_-12px_rgba(201,169,110,0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-daraa-gold-light sm:min-h-11 sm:px-7 sm:text-sm"
              >
                تسوّقي التشكيلة
                <ArrowLeft
                  className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1 sm:size-4"
                  aria-hidden="true"
                />
              </Link>
              <a
                href={daraaWhatsappUrl("مرحباً، أرغب باستشارة لاختيار درع مناسب.")}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-daraa-gold/40 px-4 text-xs font-semibold text-daraa-cream transition-colors hover:border-daraa-gold hover:bg-white/5 sm:min-h-11 sm:px-6 sm:text-sm"
              >
                <MessageCircle className="size-3.5 text-daraa-gold sm:size-4" aria-hidden="true" />
                استشارة عبر واتساب
              </a>
            </div>

            <dl className="mx-auto mt-6 grid max-w-md grid-cols-3 border-y border-daraa-gold/15 sm:mt-8 lg:mx-0">
              {HIGHLIGHTS.map((item, index) => (
                <div
                  key={item.title}
                  className={
                    index > 0
                      ? "border-s border-daraa-gold/15 px-1.5 py-2.5 text-center sm:px-2 sm:py-3.5"
                      : "px-1.5 py-2.5 text-center sm:px-2 sm:py-3.5"
                  }
                >
                  <dt className="font-display text-xs font-bold text-daraa-gold-light sm:text-base">
                    {item.title}
                  </dt>
                  <dd className="mt-0.5 text-[10px] text-daraa-cream/55 sm:mt-1 sm:text-[11px]">{item.text}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="relative mx-auto w-full max-w-[210px] pb-3 sm:max-w-[290px] sm:pb-5 lg:max-w-[340px]">
            <Qamariya
              glass
              className="absolute top-1/2 left-1/2 -z-10 w-[118%] -translate-x-1/2 -translate-y-[52%] text-daraa-gold/35 opacity-65 sm:w-[126%]"
            />

            <div className="relative rounded-t-full rounded-b-[1.5rem] border border-daraa-gold/45 p-2 shadow-[0_32px_70px_-30px_rgba(0,0,0,0.85)] sm:rounded-b-[2rem] sm:p-2.5">
              <div className="relative aspect-[4/5] overflow-hidden rounded-t-full rounded-b-[1.15rem] bg-daraa-emerald sm:rounded-b-[1.5rem]">
                <Image
                  src={HOME_HERO_DARAA_IMAGE.src}
                  alt={HOME_HERO_DARAA_IMAGE.alt}
                  fill
                  preload
                  sizes="(min-width: 1024px) 340px, (min-width: 640px) 290px, 210px"
                  className="object-cover object-[50%_22%]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-daraa-night/75 via-transparent to-daraa-night/10"
                />
              </div>
              <span
                aria-hidden="true"
                className="absolute -top-1.5 left-1/2 size-2.5 -translate-x-1/2 rotate-45 border border-daraa-gold bg-daraa-night sm:size-3"
              />
            </div>

            <div className="absolute inset-x-3 -bottom-2 rounded-xl border border-daraa-gold/30 bg-daraa-night/90 px-3 py-2 text-center shadow-lg backdrop-blur-md sm:inset-x-8 sm:-bottom-3 sm:rounded-2xl sm:px-4 sm:py-2.5">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-daraa-gold sm:gap-2 sm:text-[11px]">
                <DaraaDiamond className="size-1" />
                إطلالة الموسم
                <DaraaDiamond className="size-1" />
              </p>
              <p className="mt-0.5 font-display text-xs font-bold text-daraa-cream sm:mt-1 sm:text-sm">
                دروع بتفاصيل تطريز راقية
              </p>
            </div>
          </div>
        </div>
      </div>

      <div aria-hidden="true" className="hairline-gold absolute inset-x-0 bottom-0" />
    </section>
  );
}
