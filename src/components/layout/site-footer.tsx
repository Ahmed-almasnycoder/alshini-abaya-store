import { MapPin, MessageCircle, Phone, Radio } from "lucide-react";

import { STORE } from "@/lib/constants";
import {
  DEFAULT_PUBLIC_STORE_SETTINGS,
  getPublicStoreSettings,
  type PublicStoreSettings,
} from "@/lib/data/store-settings";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function SiteFooterView({
  settings = DEFAULT_PUBLIC_STORE_SETTINGS,
}: {
  settings?: PublicStoreSettings;
}) {
  return (
    <footer className="relative overflow-hidden rounded-t-[2rem] border-t border-ink-200 bg-ivory-200 pt-10 pb-20 text-ink-700 sm:rounded-t-[2.5rem] lg:pb-0">
      <div className="container-page">
        <h2 className="sr-only">التواصل الرسمي مع {STORE.name}</h2>

        <div className="flex flex-wrap items-center justify-center gap-3 pb-10">
          <a
            href={settings.whatsappChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-5 py-2.5 text-xs font-semibold text-ink-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#25D366] hover:text-[#1fb85a] focus-visible:outline-ink-900"
          >
            <Radio className="size-4 shrink-0 text-[#25D366]" aria-hidden="true" />
            قناتنا على واتساب
          </a>

          <a
            href={settings.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink-200 bg-white px-5 py-2.5 text-xs font-semibold text-ink-900 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-900 hover:text-ink-950 focus-visible:outline-ink-900"
          >
            <InstagramIcon className="size-4 shrink-0 text-ink-800" />
            إنستجرام
          </a>

          <a
            href={STORE.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1fb85a] focus-visible:outline-ink-900"
          >
            <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>رقم الإدارة:</span>
            <Phone className="size-3.5 shrink-0" aria-hidden="true" />
            <span dir="ltr">{STORE.adminPhoneDisplay}</span>
          </a>
        </div>
      </div>

      <div className="border-t border-ink-200 bg-ink-50 px-5 py-4 text-center text-2xs text-ink-500">
        <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>© {STORE.fullName}. جميع الحقوق محفوظة.</span>
          <span aria-hidden="true" className="text-ink-300">
            ·
          </span>
          <span className="inline-flex items-center gap-1 text-ink-600">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {settings.contactAddress}
          </span>
          {settings.googleMapsUrl ? (
            <>
              <span aria-hidden="true" className="text-ink-300">
                ·
              </span>
              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-ink-700 underline decoration-ink-300 underline-offset-4 transition-colors hover:text-ink-950 hover:decoration-ink-950 focus-visible:outline-ink-900"
              >
                الموقع على الخريطة
              </a>
            </>
          ) : null}
        </p>
      </div>
    </footer>
  );
}

export async function SiteFooter() {
  const settings = await getPublicStoreSettings();
  return <SiteFooterView settings={settings} />;
}
