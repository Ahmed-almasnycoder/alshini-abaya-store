import Link from "next/link";
import { Banknote, Clock, Landmark, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { FOOTER_LINKS, STORE } from "@/lib/constants";

const columnHeading = "font-display text-sm font-bold text-burgundy-200";
const linkClass =
  "text-ivory-200/65 transition-colors hover:text-burgundy-200 focus-visible:text-burgundy-200 focus-visible:outline-burgundy-300";
const contactIcon = "size-4 shrink-0 text-burgundy-300/80";

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink-950 pt-14 pb-28 text-ivory-200 lg:pb-12">
      <div className="absolute inset-0 pattern-arabesque-light opacity-30" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 hairline-burgundy" aria-hidden="true" />

      <div className="relative container-page">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="space-y-5 sm:col-span-2 lg:col-span-4">
            <Logo variant="light" />
            <p className="max-w-sm text-[13px] leading-7 text-ivory-200/65">{STORE.description}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory-100/12 px-3 py-1.5 text-2xs text-ivory-200/65">
                <Banknote className="size-3.5 text-burgundy-300/80" aria-hidden="true" />
                الدفع عند الاستلام
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-ivory-100/12 px-3 py-1.5 text-2xs text-ivory-200/65">
                <Landmark className="size-3.5 text-burgundy-300/80" aria-hidden="true" />
                تحويل بنكي
              </span>
            </div>
          </div>

          <nav className="lg:col-span-2" aria-label="روابط التسوق">
            <h2 className={columnHeading}>تسوّقي</h2>
            <ul className="mt-5 space-y-3 text-[13px]">
              {FOOTER_LINKS.shop.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="lg:col-span-2" aria-label="روابط المساعدة">
            <h2 className={columnHeading}>المساعدة</h2>
            <ul className="mt-5 space-y-3 text-[13px]">
              {FOOTER_LINKS.help.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section className="sm:col-span-2 lg:col-span-4" aria-labelledby="footer-contact-title">
            <h2 id="footer-contact-title" className={columnHeading}>
              تواصلي معنا
            </h2>
            <ul className="mt-5 space-y-3 text-[13px] leading-6 text-ivory-200/65">
              <li>
                <a
                  href={`https://wa.me/${STORE.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-11 items-center gap-3 transition-colors hover:text-burgundy-200 focus-visible:outline-burgundy-300"
                >
                  <MessageCircle className={contactIcon} aria-hidden="true" />
                  واتساب المتجر
                </a>
              </li>
              <li>
                <a
                  href={`tel:${STORE.phone.replace(/\s/g, "")}`}
                  className="flex min-h-11 items-center gap-3 transition-colors hover:text-burgundy-200 focus-visible:outline-burgundy-300"
                >
                  <Phone className={contactIcon} aria-hidden="true" />
                  <span dir="ltr">{STORE.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${STORE.email}`}
                  className="flex min-h-11 items-center gap-3 transition-colors hover:text-burgundy-200 focus-visible:outline-burgundy-300"
                >
                  <Mail className={contactIcon} aria-hidden="true" />
                  <span dir="ltr">{STORE.email}</span>
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className={contactIcon} aria-hidden="true" />
                <span>{STORE.address}</span>
              </li>
              <li className="flex items-start gap-3 text-ivory-200/50">
                <Clock className={contactIcon} aria-hidden="true" />
                <span>{STORE.hours}</span>
              </li>
            </ul>
          </section>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-ivory-100/10 pt-6 text-2xs text-ivory-200/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {STORE.fullName}. جميع الحقوق محفوظة.</p>
          <p>صُنع بعناية في اليمن — العملة: الريال اليمني (YER)</p>
        </div>
      </div>
    </footer>
  );
}
