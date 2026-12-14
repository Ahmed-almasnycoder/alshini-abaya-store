import { BadgeCheck, Quote } from "lucide-react";

import { SectionHeading } from "@/components/ui/section-heading";
import { Rating } from "@/components/ui/rating";

const TESTIMONIALS = [
  {
    quote:
      "العباية وصلت أجمل من الصور، والتطريز نظيف جداً. التغليف كان هدية بحد ذاته، وأكيد سأعود للشراء.",
    name: "أسماء الجابري",
    city: "صنعاء",
    rating: 5,
  },
  {
    quote:
      "طلبت أحمر الشفاه والسيروم، ووصل الطلب خلال يومين مع متابعة لطيفة عبر واتساب. منتجات أصلية بلا شك.",
    name: "هبة العريقي",
    city: "عدن",
    rating: 5,
  },
  {
    quote:
      "ساعدوني أختار المقاس المناسب للعباية، والنصيحة كانت دقيقة. تجربة مرتبة من أول رسالة حتى التوصيل.",
    name: "نور الحداد",
    city: "تعز",
    rating: 4,
  },
];

export function Testimonials() {
  return (
    <section className="py-16 sm:py-20 lg:py-24">
      <div className="container-page">
        <SectionHeading
          align="center"
          eyebrow="آراء العميلات"
          title={
            <>
              كلامٌ <span className="text-gold-gradient">نعتزّ به</span>
            </>
          }
          description="أكثر من 400 عميلة اختارت الأوائل — وهذه بعض كلماتهن."
          className="mb-10"
        />

        <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
          {TESTIMONIALS.map((testimonial) => (
            <figure
              key={testimonial.name}
              className="relative flex h-full flex-col rounded-3xl border border-ink-900/10 bg-white/70 p-6 shadow-soft transition-shadow duration-300 hover:shadow-lift"
            >
              <Quote className="size-7 text-gold-300" aria-hidden="true" />

              <blockquote className="mt-4 flex-1 text-sm leading-7 text-ink-600">
                {testimonial.quote}
              </blockquote>

              <figcaption className="mt-5 flex items-center justify-between gap-3 border-t border-ink-900/10 pt-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-ivory-200 font-display text-sm font-bold text-gold-700">
                    {testimonial.name.charAt(0)}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ink-900">{testimonial.name}</p>
                    <p className="mt-0.5 text-[10px] text-ink-400">{testimonial.city}</p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Rating value={testimonial.rating} />
                  <span className="inline-flex items-center gap-1 text-[9px] text-sage-600">
                    <BadgeCheck className="size-3" aria-hidden="true" />
                    شراء موثّق
                  </span>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
