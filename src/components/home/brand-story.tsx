import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { HOME_STORY_IMAGE } from "@/lib/home-content";

const PILLARS = [
  "انتقاء شخصي لكل قطعة قبل عرضها",
  "تغليف أنيق يليق بالهدية",
  "متابعة الطلب خطوة بخطوة حتى بابك",
];

export function BrandStory() {
  return (
    <section
      id="story"
      className="relative scroll-mt-24 border-b border-ink-900/8 bg-card py-14 sm:py-20 lg:py-24"
    >
      <div className="relative container-page grid items-center gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        <div className="mx-auto w-full max-w-[17.5rem] sm:max-w-[20rem]">
          <div className="relative aspect-[2/3] media-frame overflow-hidden rounded-[1.5rem] border border-ink-900/8 shadow-soft">
            <Image
              src={HOME_STORY_IMAGE.src}
              alt={HOME_STORY_IMAGE.alt}
              fill
              sizes="(min-width: 1024px) 320px, 280px"
              className="object-contain"
            />
          </div>
          <p className="mt-4 flex items-center gap-2 text-2xs font-semibold text-burgundy-700">
            <span className="h-px w-5 bg-burgundy-600/50" aria-hidden="true" />
            صنعاء · اليمن
          </p>
        </div>

        <div>
          <p className="flex items-center gap-3 text-2xs font-semibold text-burgundy-700">
            <span className="h-px w-6 bg-burgundy-600/50" aria-hidden="true" />
            قصتنا
          </p>

          <h2 className="mt-4 font-display text-3xl leading-[1.3] font-bold text-ink-950 sm:text-4xl">
            من صنعاء،
            <br />
            <span className="text-burgundy-700">بعناية بالتفاصيل</span>
          </h2>

          <p className="mt-5 max-w-xl text-sm leading-8 text-ink-600">
            متجر يمني مختص بالعبايات والخمارات والبراقع، نختار كل قطعة بعناية ونوصلها إلى بابك.
          </p>

          <ul className="mt-7 space-y-3">
            {PILLARS.map((item) => (
              <li key={item} className="flex items-center gap-3 text-[13px] text-ink-700">
                <Check className="size-3.5 shrink-0 text-burgundy-700" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>

          <Button asChild variant="burgundy" className="mt-8">
            <Link href="/abayas">
              تسوّقي التشكيلة
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
