import Link from "next/link";
import { SearchX } from "lucide-react";

type CatalogEmptyProps = {
  basePath: string;
  search?: string;
  categoryName?: string;
};

export function CatalogEmpty({ basePath, search, categoryName }: CatalogEmptyProps) {
  const title = search
    ? `لا توجد نتائج لـ«${search}»`
    : categoryName
      ? `لا توجد منتجات في قسم «${categoryName}»`
      : "لا توجد منتجات مطابقة";

  return (
    <div className="flex flex-col items-center justify-center px-4 py-16 text-center sm:py-20">
      <span className="grid size-12 place-items-center rounded-full bg-ivory-100 text-burgundy-700">
        <SearchX className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 font-display text-lg font-bold text-ink-950 sm:text-xl">{title}</h2>
      <Link
        href={basePath}
        className="mt-5 inline-flex h-10 items-center justify-center rounded-full border border-ink-900/15 bg-white/60 px-5 text-xs font-semibold text-ink-800 transition-colors hover:border-burgundy-500 hover:text-burgundy-700"
      >
        {categoryName ? "عرض كل المنتجات" : "إعادة ضبط الفلاتر"}
      </Link>
    </div>
  );
}
