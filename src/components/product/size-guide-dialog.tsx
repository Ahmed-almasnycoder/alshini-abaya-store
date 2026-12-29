"use client";

import { MessageCircle, Ruler } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { STORE } from "@/lib/constants";

const SIZE_ROWS = [
  { size: "52", height: "152 – 157 سم", length: "132 سم" },
  { size: "54", height: "158 – 162 سم", length: "137 سم" },
  { size: "56", height: "163 – 167 سم", length: "142 سم" },
  { size: "58", height: "168 – 172 سم", length: "147 سم" },
  { size: "60", height: "173 – 178 سم", length: "152 سم" },
] as const;

export function SizeGuideDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-600 underline decoration-ink-300 underline-offset-4 transition-colors hover:text-ink-950 hover:decoration-ink-950"
        >
          <Ruler className="size-3.5" aria-hidden="true" />
          دليل المقاسات
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-md">
        <div className="p-6 sm:p-7">
          <DialogTitle className="font-display text-lg font-bold text-ink-950">
            دليل مقاسات العبايات
          </DialogTitle>
          <DialogDescription className="mt-1.5 text-xs leading-6 text-ink-500">
            القيم تقريبية لمساعدتكِ في اختيار الطول الأنسب. إذا كنتِ بين مقاسين يُنصح باختيار المقاس
            الأكبر.
          </DialogDescription>

          <div className="mt-5 overflow-hidden rounded-md border border-ink-100">
            <table className="w-full text-center text-xs">
              <thead className="bg-ink-50 text-[11px] font-semibold text-ink-700">
                <tr>
                  <th className="px-3 py-2.5">المقاس</th>
                  <th className="px-3 py-2.5">الطول المناسب لكِ</th>
                  <th className="px-3 py-2.5">طول العباية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100 text-ink-700">
                {SIZE_ROWS.map((row) => (
                  <tr key={row.size}>
                    <td className="px-3 py-2.5 font-display font-bold text-ink-950">{row.size}</td>
                    <td className="px-3 py-2.5">{row.height}</td>
                    <td className="px-3 py-2.5">{row.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <a
            href={STORE.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1fb85a]"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            محتارة؟ اسألينا على واتساب
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
