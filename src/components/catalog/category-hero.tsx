import Link from "next/link";
import { ChevronLeft, Home } from "lucide-react";

import { DEPARTMENTS } from "@/lib/constants";
import type { DepartmentSlug } from "@/types/domain";

/** رأس مدمج لصفحة القسم: يعطي الأولوية للمنتجات ويحافظ على مسار التنقل والعنوان. */
export function CategoryHero({ category }: { category: DepartmentSlug }) {
  const department = DEPARTMENTS.find((item) => item.slug === category);

  if (!department) {
    return null;
  }

  return (
    <div className="container-page flex items-center justify-between gap-3 pt-3 pb-1 sm:pt-4">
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
        <h1 className="font-display text-sm font-bold text-ink-950 sm:text-base" aria-current="page">
          {department.name}
        </h1>
      </nav>
    </div>
  );
}
