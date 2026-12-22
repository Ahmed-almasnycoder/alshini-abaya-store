import { BadgeCheck } from "lucide-react";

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
      "طلبت عباية مناسبات ووصلت خلال يومين مع متابعة لطيفة عبر واتساب. القماش والخياطة أفضل من المتوقع بلا شك.",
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
          description="أكثر من 400 عميلة اختارت الصيني للعبايات — وهذه بعض كلماتهن."
          className="mb-12"
        />

        <div className="grid gap-x-8 gap-y-10 md:grid-cols-3">
          {TESTIMONIALS.map((testimonial) => (
            <figure
              key={testimonial.name}
              className="flex h-full flex-col border-t border-ink-900/15 pt-6"
            >
              <Rating value={testimonial.rating} />

              <blockquote className="mt-4 flex-1 text-[13.5px] leading-7 text-ink-700">
                {testimonial.quote}
              </blockquote>

              <figcaption className="mt-6 flex items-center gap-3">
                <span className="grid size-9 place-items-center rounded-full bg-ivory-200 font-display text-xs font-bold text-gold-700">
                  {testimonial.name.charAt(0)}
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink-900">{testimonial.name}</p>
                  <p className="mt-0.5 text-[10px] text-ink-400">{testimonial.city}</p>
                </div>
                <span className="ms-auto inline-flex items-center gap-1 text-[9px] text-sage-600">
                  <BadgeCheck className="size-3" aria-hidden="true" />
                  شراء موثّق
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
