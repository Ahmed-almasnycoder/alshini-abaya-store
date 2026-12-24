import Image from "next/image";

import { HOME_HERO_IMAGE } from "@/lib/home-content";

export function HeroArt() {
  return (
    <div className="relative mx-auto w-full max-w-[17.5rem] sm:max-w-[21rem] lg:max-w-[24rem]">
      <div
        className="absolute -inset-3 rounded-[2rem] border border-burgundy-700/10 sm:-inset-4"
        aria-hidden="true"
      />

      <div className="relative aspect-[2/3] media-frame overflow-hidden rounded-[1.6rem] border border-ink-900/8 shadow-soft">
        <Image
          src={HOME_HERO_IMAGE.src}
          alt={HOME_HERO_IMAGE.alt}
          fill
          preload
          fetchPriority="high"
          sizes="(min-width: 1024px) 384px, (min-width: 640px) 336px, 280px"
          className="object-contain"
        />
      </div>
    </div>
  );
}
