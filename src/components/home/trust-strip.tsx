import { BadgeCheck, Banknote, MessageCircle, Truck } from "lucide-react";

const ITEMS = [
  {
    icon: Truck,
    title: "توصيل لكل المحافظات",
    description: "شحن آمن إلى جميع المدن اليمنية",
  },
  {
    icon: Banknote,
    title: "دفع مرن",
    description: "عند الاستلام أو تحويل بنكي",
  },
  {
    icon: BadgeCheck,
    title: "منتجات أصلية",
    description: "مختارة بعناية من مصادر موثوقة",
  },
  {
    icon: MessageCircle,
    title: "دعم مباشر",
    description: "نرشدك في الاختيار عبر واتساب",
  },
];

export function TrustStrip() {
  return (
    <section className="border-y border-ink-900/10 bg-ivory-100">
      <div className="container-page grid grid-cols-2 gap-x-4 gap-y-6 py-7 lg:grid-cols-4">
        {ITEMS.map(({ icon: Icon, title, description }) => (
          <div key={title} className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-gold-500/30 bg-white/70 text-gold-700">
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold text-ink-900 sm:text-[13px]">{title}</p>
              <p className="mt-1 text-[11px] leading-5 text-ink-500">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
