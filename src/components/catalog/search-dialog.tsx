"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Search, Sparkles } from "lucide-react";

import { ProductImage } from "@/components/product/product-image";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DEPARTMENTS } from "@/lib/constants";
import { normalizeArabic } from "@/lib/search";
import { formatPrice } from "@/lib/utils";
import type { ProductCardData } from "@/types/domain";

const QUICK_SEARCHES = ["عباية مناسبات", "عباية يومية", "بشت خليجي", "عباية مطرزة"];

const CATEGORY_NAME = new Map(DEPARTMENTS.map((item) => [item.slug, item.name]));

function resultsLabel(count: number) {
  if (count === 0) return "لا نتائج مطابقة";
  if (count === 1) return "نتيجة واحدة";
  if (count === 2) return "نتيجتان";
  return `${count} نتائج`;
}

type SearchState = "idle" | "loading" | "ready" | "error";

type SearchDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function SearchDialog({ open, onOpenChange }: SearchDialogProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<ProductCardData[]>([]);
  const [state, setState] = React.useState<SearchState>("idle");

  const normalized = normalizeArabic(query);
  const isSearching = normalized.length >= 2;

  React.useEffect(() => {
    if (!open || normalized.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}&limit=6`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("search failed");
        }

        const data = (await response.json()) as { products?: ProductCardData[] };
        setResults(data.products ?? []);
        setState("ready");
      } catch {
        if (!controller.signal.aborted) {
          setResults([]);
          setState("error");
        }
      }
    }, 220);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, normalized]);

  function updateQuery(next: string) {
    setQuery(next);
    setResults([]);

    if (normalizeArabic(next).length >= 2) {
      setState("loading");
    } else {
      setState("idle");
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setQuery("");
      setResults([]);
      setState("idle");
    }

    onOpenChange(nextOpen);
  }

  function goToSearch(term: string) {
    const value = term.trim();

    if (!value) {
      return;
    }

    handleOpenChange(false);
    router.push(`/search?q=${encodeURIComponent(value)}`);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="top-[6vh] p-0 sm:top-[10vh]">
        <DialogTitle className="sr-only">البحث في المتجر</DialogTitle>
        <DialogDescription className="sr-only">
          ابحثي بالاسم أو التصنيف في كتالوج العبايات، ثم انتقلي إلى صفحة المنتج أو نتائج البحث.
        </DialogDescription>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            goToSearch(query);
          }}
          className="flex items-center gap-3 border-b border-ink-900/10 px-5 py-4 pe-14"
        >
          <Search className="size-5 shrink-0 text-gold-600" aria-hidden="true" />
          <input
            type="search"
            name="q"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="ابحثي عن عباية، بشت، أو تطريز..."
            className="h-10 w-full bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400 sm:text-base [&::-webkit-search-cancel-button]:hidden"
            aria-label="كلمة البحث"
            autoComplete="off"
          />
          {state === "loading" ? (
            <Loader2 className="size-4 shrink-0 animate-spin text-ink-400" aria-hidden="true" />
          ) : null}
        </form>

        <div className="max-h-[min(62vh,30rem)] overflow-y-auto p-5 sm:p-6">
          {isSearching ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold text-ink-500" aria-live="polite">
                  {state === "ready" ? resultsLabel(results.length) : "جارٍ البحث..."}
                </p>
                <span className="text-[10px] text-ink-400">من كتالوج المتجر</span>
              </div>

              {state === "error" ? (
                <div className="mt-6 rounded-2xl border border-dashed border-rose-200 bg-rose-50/50 px-5 py-6 text-center">
                  <p className="font-display text-sm font-bold text-ink-900">تعذّر البحث الآن</p>
                  <p className="mt-2 text-xs leading-6 text-ink-500">
                    تحققي من الاتصال وحاولي مجدداً، أو تصفّحي القسم أدناه.
                  </p>
                </div>
              ) : null}

              {state === "ready" && results.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {results.map((product) => (
                    <li key={product.id}>
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={() => handleOpenChange(false)}
                        className="group flex items-center gap-3 rounded-2xl border border-ink-900/10 bg-white/60 p-2.5 transition-colors hover:border-gold-500/60 hover:bg-white"
                      >
                        <span className="size-14 shrink-0 overflow-hidden rounded-xl">
                          <ProductImage
                            art={product.art}
                            tone={product.tone}
                            imageUrl={product.imageUrl}
                            alt={product.name}
                            sizes="56px"
                          />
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
              ) : null}

              {state === "ready" && results.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-ink-900/15 bg-ivory-100/60 px-5 py-8 text-center">
                  <p className="font-display text-sm font-bold text-ink-900">
                    لم نجد ما يطابق «{query.trim()}»
                  </p>
                  <p className="mt-2 text-xs leading-6 text-ink-500">
                    جرّبي كلمة أقصر، أو اختاري أحد الأقسام أدناه لتصفّح التشكيلة كاملة.
                  </p>
                </div>
              ) : null}

              {state === "ready" ? (
                <button
                  type="button"
                  onClick={() => goToSearch(query)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-ink-900/15 px-4 py-2.5 text-xs font-semibold text-ink-700 transition-colors hover:border-gold-500 hover:text-gold-700"
                >
                  عرض كل نتائج «{query.trim()}»
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </>
          ) : (
            <>
              <p className="text-[11px] font-semibold text-ink-500">اقتراحات سريعة</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {QUICK_SEARCHES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => updateQuery(item)}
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
            <p className="text-[11px] font-semibold text-ink-500">تصفّحي القسم</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {DEPARTMENTS.map((department) => (
                <Link
                  key={department.slug}
                  href={department.href}
                  onClick={() => handleOpenChange(false)}
                  className="rounded-2xl border border-ink-900/10 bg-white/50 px-4 py-2.5 text-center text-[11px] font-medium text-ink-700 transition-colors hover:border-gold-500 hover:text-gold-700"
                >
                  {department.name}
                </Link>
              ))}
            </div>
          </div>

          <p className="mt-4 text-[10px] leading-5 text-ink-400">
            البحث يشمل المنتجات المنشورة في الكتالوج. عند عدم ربط قاعدة البيانات تُعرض بيانات
            المعاينة المحلية.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
