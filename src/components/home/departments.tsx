import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { ProductArt } from "@/components/product/product-art";
import { SectionHeading } from "@/components/ui/section-heading";
import { getDemoCategoryCount } from "@/data/demo";
import { DEPARTMENTS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function Departments() {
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

        <div className="mt-10 grid gap-4 sm:gap-5 lg:grid-cols-3">
          {DEPARTMENTS.map((department, index) => {
            const isDark = department.tone === "ink";
            const count = getDemoCategoryCount(department.slug);

            return (
              <Link
                key={department.slug}
                href={department.href}
                className="group relative overflow-hidden rounded-[2rem] border border-ink-900/10 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-gold-500 focus-visible:outline-none"
              >
                <div className="absolute inset-0 transition-transform duration-[900ms] ease-out group-hover:scale-105">
                  <ProductArt art={department.art} tone={department.tone} />
                </div>
                <div
                  className={cn(
                    "absolute inset-0",
                    isDark
                      ? "bg-gradient-to-t from-ink-950 via-ink-950/40 to-transparent"
                      : "bg-gradient-to-t from-white via-white/55 to-transparent",
                  )}
                  aria-hidden="true"
                />

                <div className="relative flex aspect-[4/5] flex-col justify-between p-6 sm:p-7">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "rounded-full border px-3 py-1 text-[10px] backdrop-blur",
                        isDark
                          ? "border-ivory-100/25 text-ivory-100/85"
                          : "border-ink-900/15 text-ink-600",
                      )}
                    >
                      {department.eyebrow}
                    </span>
                    <span
                      className={cn(
                        "font-display text-xs",
                        isDark ? "text-gold-300/60" : "text-ink-300",
                      )}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <div>
                    <p
                      className={cn(
                        "text-[11px] font-medium",
                        isDark ? "text-gold-300" : "text-gold-700",
                      )}
                    >
                      {count} قطع في المعاينة
                    </p>
                    <h3
                      className={cn(
                        "mt-2 font-display text-2xl font-extrabold sm:text-3xl",
                        isDark ? "text-ivory-50" : "text-ink-950",
                      )}
                    >
                      {department.name}
                    </h3>
                    <p
                      className={cn(
                        "mt-2 max-w-xs text-xs leading-6",
                        isDark ? "text-ivory-200/70" : "text-ink-600",
                      )}
                    >
                      {department.description}
                    </p>
                    <span
                      className={cn(
                        "mt-5 inline-flex items-center gap-2 text-xs font-semibold",
                        isDark ? "text-gold-300" : "text-gold-700",
                      )}
                    >
                      استكشفي القسم
                      <ArrowLeft className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
                    </span>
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
