import Link from "next/link";
import { Home, Info } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { DEPARTMENTS } from "@/lib/constants";
import { getDepartmentCounts } from "@/lib/data/catalog";
import { publicEnv } from "@/lib/env";
import type { DepartmentSlug } from "@/types/domain";

/** هيكل صفحة القسم الثابت: المسار، العنوان، الوصف، وبانر القسم. */
export async function CategoryHero({ category }: { category: DepartmentSlug }) {
  const department = DEPARTMENTS.find((item) => item.slug === category);

  if (!department) {
    return null;
  }

  const counts = await getDepartmentCounts();
  const isLive = Boolean(publicEnv.supabase);

  return (
    <>
      <section className="border-b border-ink-900/8 bg-ivory-100/40">
        <div className="container-page">
          <nav
            aria-label="مسار التنقل"
            className="flex items-center gap-1.5 pt-8 text-[10px] tracking-wide text-ink-500"
          >
            <Link
              href="/"
              className="inline-flex items-center gap-1 transition-colors hover:text-gold-700"
            >
              <Home className="size-3" aria-hidden="true" />
              الرئيسية
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink-700">{department.name}</span>
          </nav>

          <div className="mt-8 grid items-center gap-8 pb-10 sm:pb-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pt-2 lg:pb-16">
            <div>
              <p className="flex items-center gap-3 text-[10px] font-semibold tracking-[0.28em] text-gold-700">
                <span className="h-px w-6 bg-gold-600/50" aria-hidden="true" />
                {department.eyebrow}
              </p>
              <h1 className="mt-4 text-4xl leading-tight font-bold text-ink-950 sm:text-[3.4rem]">
                {department.name}
              </h1>
              <p className="mt-4 max-w-lg text-sm leading-7 text-ink-500">
                {department.description}
              </p>

              <div className="mt-6 flex items-center gap-4 text-[11px] text-ink-500">
                <span>{isLive ? "كتالوج المتجر" : "معاينة محلية"}</span>
                <span className="h-3 w-px bg-ink-900/15" aria-hidden="true" />
                <span>{counts[category]} قطعة</span>
              </div>
            </div>

            <div className="relative order-first aspect-[16/10] overflow-hidden rounded-[1.35rem] lg:order-none">
              <ProductArt art={department.art} tone={department.tone} />
            </div>
          </div>
        </div>
      </section>

      <section className="pt-8">
        <div className="container-page">
          <div className="flex items-start gap-3 rounded-2xl bg-ivory-100/70 px-5 py-4">
            <Info className="mt-0.5 size-4 shrink-0 text-gold-700" aria-hidden="true" />
            <p className="text-[11px] leading-6 text-ink-500">
              {isLive
                ? "تُعرض المنتجات المنشورة والمتاحة من قاعدة البيانات. الأسعار والمخزون يُحدَّثان من لوحة الإدارة."
                : "هذه معاينة ببيانات تجريبية محلية لأن Supabase غير مضبوط بعد. عند إضافة مفاتيح الاتصال تتحول الصفحة تلقائياً إلى بيانات المتجر الحقيقية."}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
