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
      "نوصّل إلى جميع المحافظات اليمنية عبر شركاء شحن موثوقين. المدة التقديرية من 2 إلى 5 أيام عمل حسب المدينة، وتُحدّد رسوم الشحن حسب المحافظة قبل تأكيد الطلب.",
  },
  {
    value: "payment",
    question: "ما طرق الدفع المتاحة؟",
    answer:
      "الدفع عند الاستلام، أو التحويل البنكي. عند اختيار التحويل تعرض لك بيانات الحساب البنكي وترفعين صورة الإيصال، ويُعتمد الدفع بعد مراجعة الإدارة — لا يُعتبر الطلب مدفوعاً بمجرد رفع الإيصال.",
  },
  {
    value: "exchange",
    question: "هل يمكنني استبدال أو إرجاع منتج؟",
    answer:
      "نعم، خلال 3 أيام من الاستلام وبشرط أن يكون المنتج غير مستخدم وبكامل تغليفه وأغلبته. تواصلي معنا عبر واتساب وسنرشدك لخطوات الاستبدال.",
  },
  {
    value: "sizing",
    question: "كيف أختار مقاس العباية المناسب؟",
    answer:
      "كل عباية مرفقة بدليل مقاسات يوضح الطول والكتف والأكمام. إن كنتِ بين مقاسين أو تحتاجين مقاساً خاصاً، فريقنا على واتساب جاهز لمساعدتك في الاختيار.",
  },
  {
    value: "authentic",
    question: "هل جميع المنتجات أصلية؟",
    answer:
      "نعم. نتعامل مع موردين موثوقين، ونفحص كل دفعة قبل عرضها. وإذا وصلك منتج لا يطابق الوصف، نتحمّل مسؤولية استبداله أو استرداد قيمته.",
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
              href={`https://wa.me/${STORE.whatsapp}`}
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
