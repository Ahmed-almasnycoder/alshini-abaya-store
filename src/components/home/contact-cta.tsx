import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { STORE } from "@/lib/constants";

export function ContactCta() {
  return (
    <section className="pb-10 sm:pb-12 lg:pb-14">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-2xl border border-champagne bg-champagne-light px-6 py-7 shadow-soft sm:px-10 lg:px-14 lg:py-9">
          <div className="relative grid items-center gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <h2 className="font-display text-2xl font-bold text-ink-950 sm:text-3xl">
                محتارة في المقاس؟
              </h2>
              <p className="mt-2 max-w-md text-sm text-ink-700">
                راسلينا على واتساب وسنرشّح لكِ الأنسب فوراً.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <Button
                asChild
                size="lg"
                variant="primary"
                className="rounded-full bg-[#25D366] text-white shadow-sm hover:-translate-y-0.5 hover:bg-[#1fb85a]"
              >
                <a href={STORE.whatsappUrl} target="_blank" rel="noreferrer">
                  <MessageCircle className="size-4" aria-hidden="true" />
                  راسلينا على واتساب
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-ink-900 bg-white text-ink-950 hover:-translate-y-0.5 hover:bg-ink-950 hover:text-ivory-50"
              >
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
