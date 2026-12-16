import Link from "next/link";
import { SearchX } from "lucide-react";

type CatalogEmptyProps = {
  basePath: string;
  search?: string;
};

export function CatalogEmpty({ basePath, search }: CatalogEmptyProps) {
  return (
    <div className="mt-10 rounded-3xl border border-dashed border-ink-900/15 bg-ivory-100/60 px-6 py-14 text-center">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-white/70 text-gold-700">
        <SearchX className="size-6" aria-hidden="true" />
      </span>
      <h2 className="mt-5 font-display text-xl font-bold text-ink-950">
        {search ? `لا توجد نتائج لـ«${search}»` : "لا توجد منتجات مطابقة"}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">
        جرّبي تعديل كلمة البحث أو الأسعار أو إزالة بعض المرشحات، أو تصفّحي الأقسام الأخرى.
      </p>
      <Link
        href={basePath}
        className="mt-6 inline-flex h-10 items-center justify-center rounded-full border border-ink-900/20 px-5 text-xs font-semibold text-ink-800 transition-colors hover:border-gold-500 hover:text-gold-800"
      >
        إعادة ضبط المرشحات
      </Link>
    </div>
  );
}
