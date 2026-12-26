import { BadgeCheck, Banknote, MessageCircle, Truck } from "lucide-react";

const ITEMS = [
  {
    icon: MessageCircle,
    title: "الطلب عبر واتساب",
    description: "أرسلي طلبك وأكّديه معنا",
  },
  {
    icon: Banknote,
    title: "الدفع والتوصيل",
    description: "تُتفق تفاصيلهما عبر واتساب",
  },
  {
    icon: BadgeCheck,
    title: "اختيار بعناية",
    description: "تشكيلة مختارة من العبايات",
  },
  {
    icon: Truck,
    title: "متابعة الطلب",
    description: "للاستفسار عن حالة طلبك",
  },
];

export function TrustStrip() {
  return (
    <section className="border-b border-ink-900/8 bg-card">
      <div className="container-page grid grid-cols-2 gap-x-6 lg:grid-cols-4">
        {ITEMS.map(({ icon: Icon, title, description }) => (
          <div
            key={title}
            className="flex items-start gap-3 border-ink-900/8 py-6 lg:py-7 lg:not-first:border-s lg:not-first:ps-6"
          >
            <Icon className="mt-0.5 size-4 shrink-0 text-burgundy-700" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold text-ink-900 sm:text-[13px]">{title}</p>
              <p className="mt-1 text-2xs leading-5 text-ink-500">{description}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
