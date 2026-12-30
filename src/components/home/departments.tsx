import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ChevronLeft } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCatalogCategories } from "@/lib/data/catalog";
import { isDemoFallbackAllowed } from "@/lib/data/demo-mode";
import { publicEnv } from "@/lib/env";
import { resolveHomeCategories, type HomeCategoryItem } from "@/lib/home-categories";
import { HOME_CATEGORIES, HOME_DARAA_CATEGORIES } from "@/lib/home-content";

function CategoryShelf({
  title,
  href,
  linkLabel,
  categories,
}: {
  title: string;
  href: string;
  linkLabel: string;
  categories: readonly HomeCategoryItem[];
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-lg font-bold text-ink-950 sm:text-xl">{title}</h3>
        <Link
          href={href}
          className="inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white px-4 py-1.5 text-xs font-semibold text-ink-800 transition-colors hover:border-ink-900 hover:bg-ink-950 hover:text-ivory-50"
        >
          {linkLabel}
          <ChevronLeft className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0">
        {categories.map((category) => (
          <Link
            key={`${category.department ?? "abayas"}-${category.slug}`}
            href={category.href}
            className="group block w-[62%] shrink-0 snap-start rounded-xl focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-4 focus-visible:ring-offset-ivory-50 focus-visible:outline-none sm:w-[36%] lg:w-auto"
          >
            <div className="relative aspect-[2/3] media-frame overflow-hidden rounded-xl border border-ink-100 bg-media shadow-sm transition-all duration-300 group-hover:-translate-y-1 group-hover:border-ink-300 group-hover:shadow-soft">
              {category.imageUrl ? (
                <Image
                  src={category.imageUrl}
                  alt={category.imageAlt ?? category.name}
                  fill
                  sizes="(min-width: 1024px) 18vw, (min-width: 640px) 36vw, 62vw"
                  className="object-contain transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <ProductArt art={category.art} tone={category.tone} />
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 px-1 pt-3.5 text-center">
              <h4 className="font-display text-sm font-bold text-ink-950 transition-colors group-hover:text-ink-700 sm:text-[15px]">
                {category.name}
              </h4>
              <ArrowLeft
                className="size-3.5 text-ink-400 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-ink-950"
                aria-hidden="true"
              />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export async function Departments() {
  const useDemoFallback = !publicEnv.supabase && isDemoFallbackAllowed();
  const [abayasCatalogCategories, daraaCatalogCategories] = await Promise.all([
    getCatalogCategories("abayas"),
    getCatalogCategories("daraa"),
  ]);

  const abayasCategories = resolveHomeCategories(abayasCatalogCategories, {
    department: "abayas",
    useDemoFallback,
    demoCategories: HOME_CATEGORIES,
  });

  const daraaCategories = resolveHomeCategories(daraaCatalogCategories, {
    department: "daraa",
    useDemoFallback,
    demoCategories: HOME_DARAA_CATEGORIES,
  });

  const hasAny = abayasCategories.length > 0 || daraaCategories.length > 0;

  return (
    <section id="departments" className="scroll-mt-24 bg-white py-7 sm:py-9 lg:py-11">
      <div className="container-page">
        <SectionHeading eyebrow="تسوّقي حسب القسم" title="الأقسام" />

        {hasAny ? (
          <div className="mt-6 space-y-10">
            {abayasCategories.length > 0 ? (
              <CategoryShelf
                title="قسم العبايات"
                href="/abayas"
                linkLabel="عرض العبايات"
                categories={abayasCategories}
              />
            ) : null}

            {daraaCategories.length > 0 ? (
              <div className="border-t border-ink-100 pt-8">
                <CategoryShelf
                  title="قسم الدروع"
                  href="/daraa"
                  linkLabel="عرض الدروع"
                  categories={daraaCategories}
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-5 rounded-xl border border-dashed border-ink-200 bg-ink-50 px-6 py-10 text-center">
            <p className="font-display text-base font-bold text-ink-900">
              لا توجد أقسام معروضة حالياً
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">
              ستظهر الأقسام المنشورة هنا تلقائياً فور إضافتها أو تفعيلها.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
