import { ANNOUNCEMENTS } from "@/lib/constants";

export function AnnouncementBar() {
  const track = [...ANNOUNCEMENTS, ...ANNOUNCEMENTS];

  return (
    <div className="relative z-30 overflow-hidden bg-champagne text-champagne-dark">
      <p className="sr-only">{ANNOUNCEMENTS.join(" · ")}</p>

      <div className="flex h-7 items-center" aria-hidden="true">
        <div className="flex w-max animate-marquee-rtl items-center whitespace-nowrap hover:[animation-play-state:paused]">
          {track.map((text, index) => (
            <span key={`${text}-${index}`} className="flex items-center gap-6 px-5">
              <span className="text-[11px] font-medium tracking-wide text-champagne-dark">{text}</span>
              <span className="text-[9px] text-champagne-dark/55">✦</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
