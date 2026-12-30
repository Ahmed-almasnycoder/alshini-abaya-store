import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { DaraaSectionHeading } from "@/components/daraa/daraa-section-heading";
import { ProductArt } from "@/components/product/product-art";
import { getCatalogCategories } from "@/lib/data/catalog";
import { isDemoFallbackAllowed } from "@/lib/data/demo-mode";
import { DARAA_CATEGORY_DESCRIPTIONS, withCollectionAnchor } from "@/lib/daraa";
import { publicEnv } from "@/lib/env";
import { resolveHomeCategories } from "@/lib/home-categories";
import { HOME_DARAA_CATEGORIES } from "@/lib/home-content";

const ORDINAL = new Intl.NumberFormat("ar-EG", { minimumIntegerDigits: 2 });

/**
 * تشكيلات الدروع: بطاقات مقوّسة بأسلوب القمرية تُقرأ من الكتالوج الحي،
 * مع صور الغلاف والأوصاف المحلية كبديل عند غيابها في قاعدة البيانات.
 */
export async function DaraaCollections() {
  const liveCategories = await getCatalogCategories("daraa");
  const categories = resolveHomeCategories(liveCategories, {
    department: "daraa",
    useDemoFallback:
      (!publicEnv.supabase || liveCategories.length === 0) && isDemoFallbackAllowed(),
    demoCategories: HOME_DARAA_CATEGORIES,
  });

  if (categories.length === 0) {
    return null;
  }

  const covers = new Map(HOME_DARAA_CATEGORIES.map((cover) => [cover.slug, cover]));
  const items = categories.map((category) => {
    const cover = covers.get(category.slug);
    const imageUrl = category.imageUrl ?? cover?.imageUrl;

    return {
      ...category,
      imageUrl,
      imageAlt: category.imageUrl ? category.name : (cover?.imageAlt ?? category.name),
      description: category.description ?? DARAA_CATEGORY_DESCRIPTIONS[category.slug],
      href: withCollectionAnchor(category.href),
    };
  });

  return (
    <section aria-labelledby="daraa-collections-title" className="bg-ivory-100 py-14 sm:py-20">
      <div className="container-page">
        <DaraaSectionHeading
          id="daraa-collections-title"
          eyebrow="التشكيلات"
          title="اختاري درعكِ حسب الحكاية"
          description="لكل تشكيلة طابعها: من انسدال العدني ودفء الصنعاني، إلى بريق المناسبات وتكامل أطقم الشال."
        />

        <ul className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pt-2 pb-4 sm:-mx-8 sm:px-8 md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 md:pb-0 xl:grid-cols-6">
          {items.map((item, index) => (
            <li key={item.slug} className="w-[66%] shrink-0 snap-start sm:w-[40%] md:w-auto">
              <Link
                href={item.href}
                className="group relative block overflow-hidden rounded-t-full rounded-b-2xl bg-daraa-night ring-1 ring-daraa-gold/25 transition-all duration-500 hover:-translate-y-1.5 hover:shadow-[0_28px_50px_-24px_rgba(10,29,24,0.75)] hover:ring-daraa-gold/70 focus-visible:ring-2 focus-visible:ring-daraa-gold focus-visible:outline-none"
              >
                <div className="relative aspect-[3/4] xl:aspect-[2/3]">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.imageAlt}
                      fill
                      sizes="(min-width: 1280px) 16vw, (min-width: 768px) 30vw, (min-width: 640px) 40vw, 66vw"
                      className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]"
                    />
                  ) : (
                    <ProductArt art="daraa" tone={item.tone} />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-daraa-night via-daraa-night/35 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-2 rounded-t-full rounded-b-xl border border-daraa-gold/0 transition-colors duration-500 group-hover:border-daraa-gold/45"
                  />
                </div>

                <div className="absolute inset-x-0 bottom-0 p-4 text-center sm:p-5">
                  <span className="font-display text-[11px] tracking-[0.35em] text-daraa-gold">
                    {ORDINAL.format(index + 1)}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-bold text-daraa-cream">{item.name}</h3>
                  {item.description ? (
                    <p className="mt-1 line-clamp-2 text-[11px] leading-5 text-daraa-cream/65">
                      {item.description}
                    </p>
                  ) : null}
                  <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-daraa-gold-light">
                    اكتشفي التشكيلة
                    <ArrowLeft
                      className="size-3.5 transition-transform duration-300 group-hover:-translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
