import Link from "next/link";
import { Banknote, Clock, Landmark, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { FOOTER_LINKS, STORE } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink-950 pt-14 pb-28 text-ivory-200 lg:pb-12">
      <div className="absolute inset-0 pattern-arabesque-light opacity-30" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 hairline-gold" aria-hidden="true" />

      <div className="relative container-page">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-5 lg:col-span-4">
            <Logo variant="light" />
            <p className="max-w-sm text-[13px] leading-7 text-ivory-200/60">{STORE.description}</p>
            <div className="flex items-center gap-2">
              <a
                href={`https://wa.me/${STORE.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="grid size-9 place-items-center rounded-full border border-ivory-100/12 text-ivory-200/70 transition-colors hover:border-gold-400/60 hover:text-gold-300"
                aria-label="واتساب المتجر"
              >
                <MessageCircle className="size-4" />
              </a>
              <a
                href={`mailto:${STORE.email}`}
                className="grid size-9 place-items-center rounded-full border border-ivory-100/12 text-ivory-200/70 transition-colors hover:border-gold-400/60 hover:text-gold-300"
                aria-label="البريد الإلكتروني"
              >
                <Mail className="size-4" />
              </a>
              <a
                href={`tel:${STORE.phone.replace(/\s/g, "")}`}
                className="grid size-9 place-items-center rounded-full border border-ivory-100/12 text-ivory-200/70 transition-colors hover:border-gold-400/60 hover:text-gold-300"
                aria-label="اتصال هاتفي"
              >
                <Phone className="size-4" />
              </a>
            </div>
          </div>

          <nav className="lg:col-span-2" aria-label="روابط التسوق">
            <h3 className="text-[10px] font-semibold tracking-[0.24em] text-gold-400">تسوّقي</h3>
            <ul className="mt-5 space-y-3 text-[13px]">
              {FOOTER_LINKS.shop.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-ivory-200/60 transition-colors hover:text-gold-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="lg:col-span-2" aria-label="روابط المساعدة">
            <h3 className="text-[10px] font-semibold tracking-[0.24em] text-gold-400">المساعدة</h3>
            <ul className="mt-5 space-y-3 text-[13px]">
              {FOOTER_LINKS.help.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="text-ivory-200/60 transition-colors hover:text-gold-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="space-y-4 lg:col-span-4">
            <h3 className="text-[10px] font-semibold tracking-[0.24em] text-gold-400">
              تواصلي معنا
            </h3>
            <ul className="space-y-3 text-[13px] text-ivory-200/60">
              <li>
                <a
                  href={`tel:${STORE.phone.replace(/\s/g, "")}`}
                  className="flex items-center gap-3 transition-colors hover:text-gold-300"
                >
                  <Phone className="size-4 shrink-0 text-gold-500/70" aria-hidden="true" />
                  <span dir="ltr">{STORE.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${STORE.email}`}
                  className="flex items-center gap-3 transition-colors hover:text-gold-300"
                >
                  <Mail className="size-4 shrink-0 text-gold-500/70" aria-hidden="true" />
                  <span dir="ltr">{STORE.email}</span>
                </a>
              </li>
              <li className="flex items-center gap-3">
                <MapPin className="size-4 shrink-0 text-gold-500/70" aria-hidden="true" />
                {STORE.address}
              </li>
              <li className="flex items-center gap-3 text-xs text-ivory-200/40">
                <Clock className="size-4 shrink-0 text-gold-500/50" aria-hidden="true" />
                {STORE.hours}
              </li>
            </ul>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory-100/12 px-3 py-1.5 text-[10.5px] text-ivory-200/60">
                <Banknote className="size-3.5 text-gold-400/80" aria-hidden="true" />
                الدفع عند الاستلام
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory-100/12 px-3 py-1.5 text-[10.5px] text-ivory-200/60">
                <Landmark className="size-3.5 text-gold-400/80" aria-hidden="true" />
                تحويل بنكي
              </span>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-ivory-100/10 pt-6 text-[10.5px] text-ivory-200/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© {STORE.fullName}. جميع الحقوق محفوظة.</p>
          <p>صُنع بعناية في اليمن — العملة: الريال اليمني (YER)</p>
        </div>
      </div>
    </footer>
  );
}
