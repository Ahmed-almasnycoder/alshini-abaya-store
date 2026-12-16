import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { SectionHeading } from "@/components/ui/section-heading";
import { DEPARTMENTS } from "@/lib/constants";
import { getDepartmentCounts } from "@/lib/data/catalog";

export async function Departments() {
  const counts = await getDepartmentCounts();

  return (
    <section id="departments" className="scroll-mt-24 py-16 sm:py-20 lg:py-24">
      <div className="container-page">
        <SectionHeading
          eyebrow="أقسام المتجر"
          title={
            <>
              ثلاثة عوالم، <span className="text-gold-gradient">هوية واحدة</span>
            </>
          }
          description="من العباية التي تبدأ بها إطلالتك، إلى التفاصيل التي تُنهيها — كل شيء مختار بعناية."
        />

        <div className="mt-12 grid gap-x-5 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {DEPARTMENTS.map((department, index) => {
            const count = counts[department.slug];

            return (
              <Link
                key={department.slug}
                href={department.href}
                className="group block focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:ring-offset-4 focus-visible:ring-offset-ivory-50 focus-visible:outline-none"
              >
                <div className="relative overflow-hidden rounded-[1.35rem]">
                  <div className="aspect-[4/5] overflow-hidden transition-transform duration-[900ms] ease-out group-hover:scale-[1.03]">
                    <ProductArt art={department.art} tone={department.tone} />
                  </div>
                  <span className="absolute start-4 top-4 text-[10px] tracking-[0.2em] text-ink-500">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-4 pt-4">
                  <div>
                    <p className="text-[10px] tracking-[0.2em] text-gold-700">
                      {department.eyebrow}
                    </p>
                    <h3 className="mt-1.5 font-display text-xl font-bold text-ink-950">
                      {department.name}
                    </h3>
                    <p className="mt-1.5 max-w-[28ch] text-xs leading-6 text-ink-500">
                      {department.description}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2 pt-1">
                    <span className="text-[10px] text-ink-500">{count} منتجاً</span>
                    <ArrowLeft className="size-4 text-ink-500 transition-transform duration-300 group-hover:-translate-x-1 group-hover:text-gold-700" />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
