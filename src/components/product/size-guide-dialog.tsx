"use client";

import * as React from "react";
import { MessageCircle, Ruler } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { STORE } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { DepartmentSlug } from "@/types/domain";

const ABAYA_SIZE_ROWS = [
  { size: "52", height: "152 – 157 سم", length: "132 سم" },
  { size: "54", height: "158 – 162 سم", length: "137 سم" },
  { size: "56", height: "163 – 167 سم", length: "142 سم" },
  { size: "58", height: "168 – 172 سم", length: "147 سم" },
  { size: "60", height: "173 – 178 سم", length: "152 سم" },
] as const;

const DARAA_SIZE_ROWS = [
  { size: "S", chest: "96 – 102 سم", length: "138 – 142 سم" },
  { size: "M", chest: "102 – 108 سم", length: "142 – 146 سم" },
  { size: "L", chest: "108 – 114 سم", length: "145 – 149 سم" },
  { size: "XL", chest: "114 – 122 سم", length: "148 – 152 سم" },
  { size: "مقاس موحد", chest: "قصّة واسعة مريحة", length: "145 – 150 سم" },
] as const;

export function SizeGuideDialog({ department = "abayas" }: { department?: DepartmentSlug }) {
  const [selectedTab, setSelectedTab] = React.useState<DepartmentSlug | null>(null);
  const activeTab = selectedTab ?? department;
  const setActiveTab = setSelectedTab;

  return (
    <Dialog onOpenChange={(open) => { if (!open) setSelectedTab(null); }}>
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
            {activeTab === "daraa" ? "دليل مقاسات الدروع" : "دليل مقاسات العبايات"}
          </DialogTitle>
          <DialogDescription className="mt-1.5 text-xs leading-6 text-ink-500">
            القيم تقريبية لمساعدتكِ في اختيار المقاس الأنسب. إذا كنتِ بين مقاسين يُنصح باختيار
            المقاس الأكبر أو مراسلتنا على واتساب.
          </DialogDescription>

          <div
            role="tablist"
            aria-label="اختيار جدول المقاسات"
            className="mt-4 grid grid-cols-2 rounded-full border border-ink-200 bg-ink-50 p-1"
          >
            {(
              [
                { id: "abayas", label: "مقاسات العبايات" },
                { id: "daraa", label: "مقاسات الدروع" },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "min-h-9 rounded-full text-xs font-semibold transition-all",
                    active
                      ? "bg-ink-950 text-ivory-50 shadow-sm"
                      : "text-ink-600 hover:text-ink-950",
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-ink-100">
            {activeTab === "abayas" ? (
              <table className="w-full text-center text-xs">
                <thead className="bg-ink-50 text-[11px] font-semibold text-ink-700">
                  <tr>
                    <th className="px-3 py-2.5">المقاس</th>
                    <th className="px-3 py-2.5">الطول المناسب لكِ</th>
                    <th className="px-3 py-2.5">طول العباية</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 text-ink-700">
                  {ABAYA_SIZE_ROWS.map((row) => (
                    <tr key={row.size}>
                      <td className="px-3 py-2.5 font-display font-bold text-ink-950">
                        {row.size}
                      </td>
                      <td className="px-3 py-2.5">{row.height}</td>
                      <td className="px-3 py-2.5">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-center text-xs">
                <thead className="bg-ink-50 text-[11px] font-semibold text-ink-700">
                  <tr>
                    <th className="px-3 py-2.5">المقاس</th>
                    <th className="px-3 py-2.5">محيط الصدر التقريبي</th>
                    <th className="px-3 py-2.5">طول الدرع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-100 text-ink-700">
                  {DARAA_SIZE_ROWS.map((row) => (
                    <tr key={row.size}>
                      <td className="px-3 py-2.5 font-display font-bold text-ink-950">
                        {row.size}
                      </td>
                      <td className="px-3 py-2.5">{row.chest}</td>
                      <td className="px-3 py-2.5">{row.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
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
