import { ExternalLink } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { STORE } from "@/lib/constants";

type FaqEntry = {
  readonly value: string;
  readonly question: string;
  readonly answer: string;
  readonly videoUrl?: string;
};

const FAQ_ITEMS: readonly FaqEntry[] = [
  {
    value: "shipping",
    question: "كيف يتم التوصيل ومتى يصل طلبي؟",
    answer:
      "نوصّل طلبكِ بسرعة وأمان بعد تأكيد المنطقة والعنوان، ونوضح لكِ المدة المتوقعة ورسوم التوصيل بكل وضوح عبر واتساب قبل تأكيد الطلب.",
  },
  {
    value: "payment",
    question: "كيف أُتمّ طلبي وأدفع؟",
    answer:
      "أضيفي القطع التي تعجبكِ للسلة، ثم أرسلي طلبك عبر واتساب بخطوة واحدة — نتفق معك على طريقة الدفع والتوصيل الأنسب لكِ ثم نبدأ التجهيز فوراً.",
  },
  {
    value: "sizing",
    question: "محتارة في المقاس — كيف أختار المقاس المناسب؟",
    answer:
      "أرسلي لنا طولكِ أو المقاس الذي ترتاحين له على واتساب، وسنساعدكِ في اختيار المقاس والقصّة الأنسب قبل تجهيز الطلب.",
  },
  {
    value: "how-to-measure",
    question: "كيف آخذ القياس الصحيح؟",
    answer:
      "شاهدِي فيديو شرح أخذ القياس خطوة بخطوة على يوتيوب لاختيار المقاس الأنسب لكِ بدقة.",
    videoUrl: STORE.sizingVideoUrl,
  },
  {
    value: "exchange",
    question: "هل يتوفر استبدال أو إرجاع عند الحاجة؟",
    answer:
      "راحتكِ ورضاكِ أولوية لدينا؛ تواصلي معنا عبر واتساب لأي استفسار عن الاستبدال أو الإرجاع وسنخدمكِ بكل رحابة صدر.",
  },
  {
    value: "product-match",
    question: "هل العبايات مطابقة للصور؟",
    answer:
      "نحرص على تصوير وعرض القطع بوضوح ودقة، وإذا كان لديكِ أي سؤال عن القماش أو اللون أو التفاصيل قبل الطلب، تواصلي معنا على واتساب وسنزوّدكِ بكل المعلومات.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-24 py-7 sm:py-9">
      <div className="container-page max-w-3xl">
        <div className="rounded-2xl border border-ink-100 bg-white px-5 py-2 shadow-soft sm:px-8">
          <Accordion type="single" collapsible className="w-full">
            {FAQ_ITEMS.map((item) => (
              <AccordionItem key={item.value} value={item.value}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent>
                  <p>{item.answer}</p>
                  {item.videoUrl ? (
                    <a
                      href={item.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-ink-900 bg-white px-4 py-2 text-xs font-semibold text-ink-950 transition-colors hover:bg-ink-950 hover:text-ivory-50"
                    >
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                      مشاهدة فيديو الشرح على يوتيوب
                    </a>
                  ) : null}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
