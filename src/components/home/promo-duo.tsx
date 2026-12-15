import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ArtGlyph } from "@/components/product/product-art";
import { Button } from "@/components/ui/button";

export function PromoDuo() {
  return (
    <section className="pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:gap-5">
        <div className="relative overflow-hidden rounded-[1.5rem] bg-ink-900 p-8 text-ivory-50 sm:p-10 lg:p-12">
          <ArtGlyph kind="dress" className="absolute -start-6 -bottom-10 h-56 text-ivory-50/6" />

          <div className="relative max-w-md">
            <p className="text-[10px] font-semibold tracking-[0.28em] text-gold-400">تحت الضوء</p>
            <h2 className="mt-4 font-display text-2xl leading-[1.35] font-bold sm:text-3xl">
              حضورٌ هادئ…
              <br />
              <span className="text-gold-gradient">عباية تُروى بالتفاصيل</span>
            </h2>
            <p className="mt-4 text-[13px] leading-7 text-ivory-200/65">
              تطريز يدوي، وأقمشة تنساب برقيّ، وقصّات تحترم حشمتك وتمنحك حضورك.
            </p>
            <Button asChild variant="outline-light" className="mt-7">
              <Link href="/abayas">
                تشكيلة المناسبات
                <ArrowLeft className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[1.5rem] border border-rose-200/70 bg-rose-50 p-8 sm:p-10 lg:p-12">
          <ArtGlyph kind="lipstick" className="absolute -end-4 -bottom-8 h-52 text-rose-600/10" />

          <div className="relative max-w-sm">
            <p className="text-[10px] font-semibold tracking-[0.28em] text-rose-700">قسم التجميل</p>
            <h2 className="mt-4 font-display text-2xl leading-[1.35] font-bold text-ink-950 sm:text-3xl">
              لمسة وردية
              <br />
              تُكمل إطلالتك
            </h2>
            <p className="mt-4 text-[13px] leading-7 text-ink-600">
              ألوان شفاه، سيرومات إشراقة، وعطور تترك أثراً — اختيارات تُشبهك وتُشبه يومك.
            </p>
            <Button asChild variant="rose" className="mt-7">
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
