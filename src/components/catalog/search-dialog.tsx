"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Search, Sparkles } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DEMO_PRODUCTS } from "@/data/demo";
import { DEPARTMENTS } from "@/lib/constants";
import { toProductCardData } from "@/lib/product-mapper";
import { formatPrice } from "@/lib/utils";

const QUICK_SEARCHES = ["عباية مناسبات", "أحمر شفاه", "عطر", "حقيبة", "وشاح"];

const CATEGORY_NAME = new Map(DEPARTMENTS.map((item) => [item.slug, item.name]));

/** تطبيع عربي بسيط: تشكيل، همزات، تاء مربوطة، ألف مقصورة، تطويل. */
function normalize(value: string) {
  return value
    .replace(/[\u064B-\u0652\u0670]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ـ/g, "")
    .toLowerCase()
    .trim();
}

const SEARCH_INDEX = DEMO_PRODUCTS.map((product) => ({
  product: toProductCardData(product),
  haystack: normalize(
    [product.name, product.subtitle, CATEGORY_NAME.get(product.category) ?? ""].join(" "),
  ),
}));

function resultsLabel(count: number) {
  if (count === 0) return "لا نتائج مطابقة";
  if (count === 1) return "نتيجة واحدة";
  if (count === 2) return "نتيجتان";
  return `${count} نتائج`;
}

type SearchDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const [query, setQuery] = React.useState("");
  const normalized = normalize(query);
  const isSearching = normalized.length >= 2;

  const results = React.useMemo(() => {
    if (normalized.length < 2) return [];

    const terms = normalized.split(/\s+/).filter(Boolean);

    return SEARCH_INDEX.filter(({ haystack }) => terms.every((term) => haystack.includes(term)))
      .slice(0, 6)
      .map(({ product }) => product);
  }, [normalized]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setQuery("");
    onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="top-[6vh] p-0 sm:top-[10vh]">
        <DialogTitle className="sr-only">البحث في المتجر</DialogTitle>
        <DialogDescription className="sr-only">
          ابحثي بالاسم أو القسم عن منتجات المعاينة، ثم انتقلي إلى صفحة القسم.
        </DialogDescription>

        <div className="flex items-center gap-3 border-b border-ink-900/10 px-5 py-4 pe-14">
          <Search className="size-5 shrink-0 text-gold-600" aria-hidden="true" />
          <input
            type="search"
            name="q"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحثي عن عباية، عطر، أو إكسسوار..."
            className="h-10 w-full bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400 sm:text-base [&::-webkit-search-cancel-button]:hidden"
            aria-label="كلمة البحث"
          />
        </div>

        <div className="max-h-[min(62vh,30rem)] overflow-y-auto p-5 sm:p-6">
          {isSearching ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold text-ink-500" aria-live="polite">
                  {resultsLabel(results.length)}
                </p>
                <span className="text-[10px] text-ink-400">نتائج المعاينة التجريبية</span>
              </div>

              {results.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {results.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/${product.category}`}
                        onClick={() => handleOpenChange(false)}
                        className="group flex items-center gap-3 rounded-2xl border border-ink-900/10 bg-white/60 p-2.5 transition-colors hover:border-gold-500/60 hover:bg-white"
                      >
                        <span className="size-14 shrink-0 overflow-hidden rounded-xl">
                          <ProductArt art={product.art} tone={product.tone} />
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink-900">
                            {product.name}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-ink-500">
                            {CATEGORY_NAME.get(product.category)} · {product.subtitle}
                          </span>
                        </span>

                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <span className="text-sm font-bold text-ink-950">
                            {formatPrice(product.price)}
                          </span>
                          <ArrowLeft
                            className="size-3.5 text-ink-300 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-gold-700"
                            aria-hidden="true"
                          />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-ink-900/15 bg-ivory-100/60 px-5 py-8 text-center">
                  <p className="font-display text-sm font-bold text-ink-900">
                    لم نجد ما يطابق «{query.trim()}»
                  </p>
                  <p className="mt-2 text-xs leading-6 text-ink-500">
                    جرّبي كلمة أقصر، أو اختاري أحد الأقسام أدناه لتصفّح التشكيلة كاملة.
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              <p className="text-[11px] font-semibold text-ink-500">اقتراحات سريعة</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_SEARCHES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setQuery(item)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-ink-900/10 bg-white/60 px-4 py-2 text-xs text-ink-700 transition-colors hover:border-gold-500 hover:text-gold-700"
                  >
                    <Sparkles className="size-3 text-gold-600" aria-hidden="true" />
                    {item}
                  </button>
                ))}
              </div>

              {normalized.length === 1 ? (
                <p className="mt-4 text-[11px] text-ink-500">أكملي حرفاً واحداً على الأقل للبحث.</p>
              ) : null}
            </>
          )}

          <div className="mt-6 border-t border-ink-900/10 pt-4">
            <p className="text-[11px] font-semibold text-ink-500">تصفّحي الأقسام</p>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {DEPARTMENTS.map((department) => (
                <Link
                  key={department.slug}
                  href={department.href}
                  onClick={() => handleOpenChange(false)}
                  className="rounded-2xl border border-ink-900/10 bg-white/50 px-3 py-2.5 text-center text-[11px] font-medium text-ink-700 transition-colors hover:border-gold-500 hover:text-gold-700"
                >
                  {department.name}
                </Link>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[10px] leading-5 text-ink-400">
            البحث يشمل منتجات المعاينة التجريبية فقط، ويُربط بالكتالوج الكامل والتصفية المتقدمة عند
            إطلاق قاعدة البيانات.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
