import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ArtGlyph } from "@/components/product/product-art";
import { Button } from "@/components/ui/button";

export function PromoDuo() {
  return (
    <section className="pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:gap-5">
        <div className="relative overflow-hidden rounded-[2rem] border border-gold-500/20 bg-ink-950 p-8 text-ivory-50 sm:p-10 lg:p-12">
          <div className="absolute inset-0 pattern-arabesque-light opacity-70" aria-hidden="true" />
          <div
            className="absolute -start-10 -top-20 size-64 rounded-full bg-gold-500/15 blur-3xl"
            aria-hidden="true"
          />
          <ArtGlyph
            kind="dress"
            className="absolute -start-4 -bottom-8 h-52 text-gold-300/15 sm:h-64"
          />

          <div className="relative max-w-md">
            <p className="text-[11px] font-semibold text-gold-400">تحت الضوء</p>
            <h2 className="mt-3 font-display text-2xl leading-[1.35] font-extrabold sm:text-3xl">
              حضورٌ هادئ…
              <br />
              <span className="text-gold-gradient">عباية تُروى بالتفاصيل</span>
            </h2>
            <p className="mt-4 text-sm leading-7 text-ivory-200/70">
              تطريز يدوي، أقمشة تنساب برقيّ، وقصّات تحترم حشمتك وتمنحك حضورك.
            </p>
            <Button asChild variant="outline-light" className="mt-6">
              <Link href="/abayas">
                تشكيلة المناسبات
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] border border-rose-200 bg-gradient-to-br from-rose-100 via-rose-50 to-ivory-100 p-8 sm:p-10 lg:p-12">
          <div className="absolute inset-0 pattern-arabesque opacity-50" aria-hidden="true" />
          <ArtGlyph
            kind="lipstick"
            className="absolute -end-2 -bottom-6 h-48 text-rose-500/25 sm:h-56"
          />

          <div className="relative max-w-sm">
            <p className="text-[11px] font-semibold text-rose-600">قسم التجميل</p>
            <h2 className="mt-3 font-display text-2xl leading-[1.35] font-extrabold text-ink-950 sm:text-3xl">
              لمسة وردية
              <br />
              تُكمل إطلالتك
            </h2>
            <p className="mt-4 text-sm leading-7 text-ink-600">
              ألوان شفاه، سيرومات إشراقة، وعطور تترك أثراً — اختيارات تُشبهك وتُشبه يومك.
            </p>
            <Button asChild variant="rose" className="mt-6">
              <Link href="/cosmetics">
                اكتشفي التجميل
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
