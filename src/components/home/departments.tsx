import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { SectionHeading } from "@/components/ui/section-heading";
import { getCatalogCategories } from "@/lib/data/catalog";
import { isDemoFallbackAllowed } from "@/lib/data/demo-mode";
import { publicEnv } from "@/lib/env";
import { resolveHomeCategories } from "@/lib/home-categories";
import { HOME_CATEGORIES } from "@/lib/home-content";

export async function Departments() {
  const catalogCategories = await getCatalogCategories("abayas");
  const categories = resolveHomeCategories(catalogCategories, {
    useDemoFallback: !publicEnv.supabase && isDemoFallbackAllowed(),
    demoCategories: HOME_CATEGORIES,
  });

  return (
    <section id="departments" className="scroll-mt-24 py-14 sm:py-20 lg:py-24">
      <div className="container-page">
        <SectionHeading
          eyebrow="تسوّقي"
          title="الأقسام"
          action={{ label: "كل العبايات", href: "/abayas" }}
        />

        {categories.length > 0 ? (
          <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0">
            {categories.map((category) => (
              <Link
                key={category.slug}
                href={category.href}
                className="group block w-[64%] shrink-0 snap-start rounded-[1.35rem] focus-visible:ring-2 focus-visible:ring-burgundy-500 focus-visible:ring-offset-4 focus-visible:ring-offset-ivory-50 focus-visible:outline-none sm:w-[38%] lg:w-auto"
              >
                <div className="relative aspect-[2/3] media-frame overflow-hidden rounded-[1.35rem] border border-ink-900/8 transition-colors duration-300 group-hover:border-burgundy-400">
                  {category.imageUrl ? (
                    <Image
                      src={category.imageUrl}
                      alt={category.imageAlt ?? category.name}
                      fill
                      sizes="(min-width: 1024px) 20vw, (min-width: 640px) 38vw, 64vw"
                      className="object-contain"
                    />
                  ) : (
                    <ProductArt art={category.art} tone={category.tone} />
                  )}
                </div>

                <div className="flex items-center justify-between gap-3 px-1 pt-3.5">
                  <h3 className="font-display text-base font-bold text-ink-950 transition-colors group-hover:text-burgundy-700 sm:text-lg">
                    {category.name}
                  </h3>
                  <span className="grid size-8 shrink-0 place-items-center rounded-full border border-ink-900/10 text-ink-500 transition-colors group-hover:border-burgundy-600 group-hover:bg-burgundy-700 group-hover:text-ivory-50">
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="mt-8 rounded-3xl border border-dashed border-ink-900/15 bg-white/50 px-6 py-12 text-center">
            <p className="font-display text-base font-bold text-ink-900">
              لا توجد أقسام معروضة حالياً
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">
              ستظهر الأقسام المنشورة هنا تلقائياً فور إضافتها أو تفعيلها من لوحة الإدارة.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
