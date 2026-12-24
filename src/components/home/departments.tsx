import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { SectionHeading } from "@/components/ui/section-heading";
import { HOME_CATEGORIES } from "@/lib/home-content";

export function Departments() {
  return (
    <section id="departments" className="scroll-mt-24 py-14 sm:py-20 lg:py-24">
      <div className="container-page">
        <SectionHeading
          eyebrow="تسوّقي"
          title="الأقسام"
          action={{ label: "كل العبايات", href: "/abayas" }}
        />

        <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 sm:-mx-8 sm:px-8 lg:mx-0 lg:grid lg:grid-cols-5 lg:gap-5 lg:overflow-visible lg:px-0 lg:pb-0">
          {HOME_CATEGORIES.map((category) => (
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
      </div>
    </section>
  );
}
