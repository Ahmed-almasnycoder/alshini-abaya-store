import { MessageCircle } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SectionHeading } from "@/components/ui/section-heading";
import { STORE } from "@/lib/constants";

const FAQ_ITEMS = [
  {
    value: "shipping",
    question: "كيف يتم التوصيل ومتى يصل طلبي؟",
    answer:
      "تُتفق تفاصيل التوصيل والمدة والرسوم معك عبر واتساب قبل تأكيد الطلب، بحسب المدينة والطلب.",
  },
  {
    value: "payment",
    question: "كيف يتم تأكيد الطلب والدفع؟",
    answer:
      "لا يتوفر دفع إلكتروني على الموقع حالياً. أرسلي طلبك عبر واتساب، ثم نتفق معك على طريقة الدفع والتوصيل قبل تأكيد الطلب.",
  },
  {
    value: "exchange",
    question: "هل يمكنني استبدال أو إرجاع منتج؟",
    answer:
      "لأي طلب استبدال أو إرجاع، تواصلي معنا عبر واتساب لمراجعة الحالة والاتفاق على الإجراء المناسب.",
  },
  {
    value: "sizing",
    question: "كيف أختار مقاس العباية المناسب؟",
    answer:
      "راسلينا على واتساب لمساعدتك في اختيار المقاس المناسب، وسنوضح لك المقاسات المتوفرة قبل تأكيد الطلب.",
  },
  {
    value: "product-match",
    question: "ماذا أفعل إذا لم يطابق المنتج الوصف؟",
    answer:
      "تواصلي معنا عبر واتساب مع تفاصيل الطلب، وسنراجع الحالة معك ونوضح الخيارات المتاحة.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 pb-16 sm:pb-20 lg:pb-24">
      <div className="container-page grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="الأسئلة الشائعة"
            title={
              <>
                أسئلة تتكرر، <span className="text-burgundy-700">إجابات واضحة</span>
              </>
            }
            description="كل ما تحتاجين معرفته قبل الطلب وبعده — وإن لم تجدي إجابتك، نحن على بعد رسالة."
          />

          <div className="mt-8 rounded-2xl border border-ink-900/8 bg-card p-6">
            <p className="font-display text-sm font-bold text-ink-900">تحتاجين مساعدة شخصية؟</p>
            <p className="mt-2 text-xs leading-6 text-ink-500">
              فريق الصيني للعبايات يساعدك في اختيار المقاس واللون والمنتج المناسب.
            </p>
            <a
              href={STORE.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-burgundy-700 transition-colors hover:text-burgundy-800"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              راسلينا على واتساب
            </a>
          </div>
        </div>

        <Accordion type="single" collapsible defaultValue="shipping" className="lg:pt-2">
          {FAQ_ITEMS.map((item) => (
            <AccordionItem key={item.value} value={item.value}>
              <AccordionTrigger>{item.question}</AccordionTrigger>
              <AccordionContent>{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
