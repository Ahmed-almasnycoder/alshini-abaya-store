import { MessageCircle } from "lucide-react";

import { STORE } from "@/lib/constants";

/** زر واتساب عائم أنيق للتواصل السريع دون تغطية الشريط السفلي على الجوال. */
export function FloatingWhatsApp() {
  return (
    <a
      href={STORE.whatsappUrl}
      target="_blank"
      rel="noreferrer"
      aria-label="تواصلي معنا عبر واتساب"
      title="تواصلي معنا عبر واتساب"
      className="fixed end-4 bottom-20 z-30 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-xs font-semibold text-white shadow-lift transition-transform duration-200 hover:scale-[1.04] hover:bg-[#1fb85a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1fb85a] lg:end-6 lg:bottom-6"
    >
      <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline">واتساب</span>
    </a>
  );
}
