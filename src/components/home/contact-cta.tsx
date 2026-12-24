import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { STORE } from "@/lib/constants";

export function ContactCta() {
  return (
    <section className="pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[1.5rem] border border-burgundy-700/15 bg-burgundy-50 px-6 py-10 sm:px-10 lg:px-14 lg:py-12">
          <div
            className="absolute -end-10 -top-10 size-48 rounded-full border border-burgundy-700/10"
            aria-hidden="true"
          />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <p className="flex items-center gap-3 text-2xs font-semibold text-burgundy-700">
                <span className="h-px w-6 bg-burgundy-600/50" aria-hidden="true" />
                تواصلي معنا
              </p>
              <h2 className="mt-4 font-display text-2xl leading-[1.35] font-bold text-ink-950 sm:text-3xl">
                نساعدك في الاختيار
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-7 text-ink-600">
                للاستفسار عن المقاس أو التوفر أو تفاصيل الطلب، راسلينا على واتساب أو تصفّحي
                التشكيلة.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row lg:justify-end">
              <Button asChild size="lg" variant="burgundy">
                <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">
                  <MessageCircle className="size-4" aria-hidden="true" />
                  راسلينا على واتساب
                </a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/abayas">
                  تصفّحي العبايات
                  <ArrowLeft className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
