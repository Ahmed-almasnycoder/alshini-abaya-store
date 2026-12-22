import { NewsletterForm } from "@/components/layout/newsletter-form";

export function NewsletterCta() {
  return (
    <section className="pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page">
        <div className="rounded-[1.5rem] border border-ink-900/8 bg-ivory-100/60 px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div>
              <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-700">
                <span className="h-px w-6 bg-gold-600/50" aria-hidden="true" />
                نشرة الصيني للعبايات
              </p>
              <h2 className="mt-4 font-display text-2xl leading-[1.35] font-bold text-ink-950 sm:text-3xl">
                كوني أول من يعرف
                <br />
                عن الجديد والخصومات
              </h2>
              <p className="mt-3 max-w-md text-[13px] leading-7 text-ink-500">
                رسالة واحدة كل أسبوعين: إطلالات، منتجات جديدة، ونصائح تختصر عليك الاختيار.
              </p>
            </div>

            <div>
              <NewsletterForm />
              <p className="mt-3 text-[11px] text-ink-500">
                بالاشتراك أنت توافقين على استلام رسائل بريدية من الصيني للعبايات. يمكنك إلغاء
                الاشتراك في أي وقت.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
