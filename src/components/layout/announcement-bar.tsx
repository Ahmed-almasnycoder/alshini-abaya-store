import { ANNOUNCEMENTS } from "@/lib/constants";

export function AnnouncementBar() {
  const track = [...ANNOUNCEMENTS, ...ANNOUNCEMENTS];

  return (
    <div className="relative z-40 overflow-hidden bg-ink-950 text-ivory-100">
      <p className="sr-only">توصيل إلى جميع المحافظات اليمنية · الدفع عند الاستلام أو تحويل بنكي</p>

      <div className="flex h-8 items-center" aria-hidden="true">
        <div className="flex w-max animate-marquee-rtl items-center whitespace-nowrap hover:[animation-play-state:paused]">
          {track.map((text, index) => (
            <span key={`${text}-${index}`} className="flex items-center gap-8 px-5">
              <span className="text-[10.5px] tracking-wide text-ivory-100/80">{text}</span>
              <span className="text-[9px] text-gold-500/80">✦</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
