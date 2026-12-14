import { NewsletterForm } from "@/components/layout/newsletter-form";

export function NewsletterCta() {
  return (
    <section className="pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page">
        <div className="relative overflow-hidden rounded-[2rem] border border-gold-500/25 bg-gradient-to-l from-ivory-100 via-ivory-50 to-gold-100/60 px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
          <div className="absolute inset-0 pattern-arabesque opacity-60" aria-hidden="true" />
          <div
            className="absolute -end-16 -bottom-24 size-72 rounded-full bg-rose-200/40 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative grid items-center gap-8 lg:grid-cols-2">
            <div>
              <p className="flex items-center gap-3 text-[11px] font-semibold text-gold-700">
                <span className="h-px w-8 bg-gold-500/60" aria-hidden="true" />
                نشرة الأوائل
              </p>
              <h2 className="mt-3 font-display text-2xl leading-[1.35] font-extrabold text-ink-950 sm:text-3xl">
                كوني أول من يعرف
                <br />
                عن الجديد والخصومات
              </h2>
              <p className="mt-3 max-w-md text-sm leading-7 text-ink-500">
                رسالة واحدة كل أسبوعين: إطلالات، منتجات جديدة، ونصائح تختصر عليك الاختيار.
              </p>
            </div>

            <div>
              <NewsletterForm />
              <p className="mt-3 text-[11px] text-ink-400">
                بالاشتراك أنت توافقين على استلام رسائل بريدية من الأوائل. يمكنك إلغاء الاشتراك في أي
                وقت.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
