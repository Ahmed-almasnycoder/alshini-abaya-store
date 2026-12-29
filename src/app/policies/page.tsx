import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, MessageCircle, RefreshCw, Ruler, Truck } from "lucide-react";

import { STORE } from "@/lib/constants";

export const metadata: Metadata = {
  title: "سياسات المتجر",
  description: "ملخص سريع وواضح لطريقة الطلب والتوصيل والمقاسات والاستبدال في الصيني للعبايات.",
};

const POLICY_CARDS = [
  {
    icon: MessageCircle,
    title: "1. طريقة الطلب والدفع",
    points: [
      "اختاري القطعة والمقاس ثم اضغطي «اطلبي عبر واتساب».",
      "نؤكد التوفر وتفاصيل الدفع معكِ مباشرةً قبل التجهيز.",
      "لا يوجد دفع إلكتروني داخل الموقع حالياً.",
    ],
  },
  {
    icon: Truck,
    title: "2. التوصيل",
    points: [
      "نوضح لكِ رسوم ومدة التوصيل حسب منطقتكِ قبل التأكيد.",
      "تُجهّز القطعة وتُغلف بعناية فور تأكيد الطلب.",
    ],
  },
  {
    icon: RefreshCw,
    title: "3. الاستبدال والاسترجاع",
    points: [
      "تواصلي معنا عبر واتساب لأي ملاحظة على الطلب أو المقاس.",
      "نراجع كل حالة بسرعة ونوضح لكِ الإجراء المناسب.",
    ],
  },
  {
    icon: Ruler,
    title: "4. المقاسات والعناية",
    points: [
      "استخدمي «دليل المقاسات» داخل صفحة كل عباية.",
      "إن كنتِ بين مقاسين، نرشّح لكِ المقاس الأكبر أو اسألينا عبر واتساب.",
      "يُنصح بالغسيل اليدوي بماء بارد للحفاظ على القماش.",
    ],
  },
] as const;

export default function PoliciesPage() {
  return (
    <div className="bg-white py-12 sm:py-16 lg:py-20">
      <div className="container-page max-w-4xl">
        <div className="text-center">
          <p className="text-2xs font-medium tracking-[0.14em] text-ink-500">الصيني للعبايات</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink-950 after:mx-auto after:mt-3 after:block after:h-[3px] after:w-12 after:bg-ink-950 sm:text-4xl">
            سياسات المتجر
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm text-ink-600">
            كل ما تحتاجين معرفته باختصار ووضوح قبل طلبكِ.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {POLICY_CARDS.map(({ icon: Icon, title, points }) => (
            <section
              key={title}
              className="rounded-2xl border border-ink-100 bg-ink-50/70 p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-300 hover:shadow-soft"
            >
              <span className="grid size-10 place-items-center rounded-full bg-white text-ink-950 shadow-soft">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <h2 className="mt-4 font-display text-base font-bold text-ink-950">{title}</h2>
              <ul className="mt-3 space-y-2 text-xs leading-6 text-ink-600">
                {points.map((point) => (
                  <li key={point} className="flex items-start gap-2">
                    <span
                      className="mt-2 size-1.5 shrink-0 rounded-full bg-champagne-dark"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl border border-champagne bg-champagne-light px-6 py-6 text-center shadow-soft sm:flex-row sm:text-start">
          <div>
            <h2 className="font-display text-base font-bold text-ink-950">لديكِ سؤال سريع؟</h2>
            <p className="mt-1 text-xs text-ink-700">يسعدنا الرد عليكِ مباشرةً عبر واتساب.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <a
              href={STORE.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#25D366] px-5 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1fb85a]"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              واتساب
            </a>
            <Link
              href="/abayas"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-ink-900 bg-white px-5 py-2 text-xs font-semibold text-ink-950 transition-colors hover:bg-ink-950 hover:text-ivory-50"
            >
              تصفّحي العبايات
              <ArrowLeft className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
