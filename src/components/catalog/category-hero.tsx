import Link from "next/link";
import { ArrowLeft, ChevronLeft, Home } from "lucide-react";

import { DEPARTMENTS } from "@/lib/constants";
import type { DepartmentSlug } from "@/types/domain";

/** رأس مدمج ومرتب لصفحة القسم مع رابط تنقل سريع للقسم الشقيق. */
export function CategoryHero({ category }: { category: DepartmentSlug }) {
  const department = DEPARTMENTS.find((item) => item.slug === category);
  const sister = DEPARTMENTS.find((item) => item.slug !== category);

  if (!department) {
    return null;
  }

  return (
    <div className="container-page pt-3 pb-3 sm:pt-5 sm:pb-4">
      <div className="flex items-center justify-between gap-3">
        <nav
          aria-label="مسار التنقل"
          className="flex items-center gap-1.5 text-[11px] text-ink-500"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1 transition-colors hover:text-ink-950"
          >
            <Home className="size-3" aria-hidden="true" />
            الرئيسية
          </Link>
          <ChevronLeft className="size-3 text-ink-300" aria-hidden="true" />
          <span className="font-semibold text-ink-900" aria-current="page">
            {department.name}
          </span>
        </nav>

        {sister ? (
          <Link
            href={sister.href}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 py-1 text-[11px] font-semibold text-ink-800 transition-colors hover:border-ink-900 hover:bg-ink-950 hover:text-ivory-50"
          >
            تصفّحي {sister.name}
            <ArrowLeft className="size-3" aria-hidden="true" />
          </Link>
        ) : null}
      </div>

      <div className="mt-3.5 space-y-1 sm:mt-4">
        {department.eyebrow ? (
          <p className="text-xs font-semibold text-champagne-dark">{department.eyebrow}</p>
        ) : null}
        <h1 className="font-display text-2xl leading-tight font-extrabold text-ink-950 sm:text-3xl">
          {department.name}
        </h1>
        {department.description ? (
          <p className="max-w-xl text-xs leading-6 text-ink-500 sm:text-sm">
            {department.description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
