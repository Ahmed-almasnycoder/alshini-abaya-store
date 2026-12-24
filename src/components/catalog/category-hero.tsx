import Link from "next/link";
import { ChevronLeft, Home } from "lucide-react";

import { DEPARTMENTS } from "@/lib/constants";
import type { DepartmentSlug } from "@/types/domain";

/** رأس مختصر لصفحة القسم: مسار التنقل واسم القسم فقط. */
export function CategoryHero({ category }: { category: DepartmentSlug }) {
  const department = DEPARTMENTS.find((item) => item.slug === category);

  if (!department) {
    return null;
  }

  return (
    <section className="border-b border-ink-900/8 bg-ivory-100/40">
      <div className="container-page py-7 sm:py-9">
        <nav
          aria-label="مسار التنقل"
          className="flex items-center gap-1.5 text-[11px] text-ink-500"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-burgundy-700"
          >
            <Home className="size-3.5" aria-hidden="true" />
            الرئيسية
          </Link>
          <ChevronLeft className="size-3 text-ink-300" aria-hidden="true" />
          <span className="text-ink-800" aria-current="page">
            {department.name}
          </span>
        </nav>

        <h1 className="mt-5 font-display text-3xl leading-tight font-bold text-ink-950 sm:text-4xl">
          {department.name}
        </h1>
      </div>
    </section>
  );
}
