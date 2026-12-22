"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, MessageCircle, Phone } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { NAV_LINKS, STORE } from "@/lib/constants";

const MENU_LINKS = [
  ...NAV_LINKS,
  { label: "حسابي", href: "/account" },
  { label: "الأسئلة الشائعة", href: "/#faq" },
];

type MobileMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adminItem?: React.ReactNode;
};

export function MobileMenu({ open, onOpenChange, adminItem }: MobileMenuProps) {
  const pathname = usePathname();

  React.useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="start" className="gap-0">
        <div className="border-b border-ink-900/10 p-6 pe-14">
          <Logo />
        </div>

        <SheetTitle className="sr-only">قائمة التنقل</SheetTitle>
        <SheetDescription className="sr-only">
          روابط الأقسام والصفحات ووسائل التواصل
        </SheetDescription>

        <nav className="flex-1 overflow-y-auto p-4" aria-label="تنقل الجوال">
          <ul className="space-y-1">
            {MENU_LINKS.map((link, index) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => onOpenChange(false)}
                  className="group flex items-center justify-between rounded-2xl px-4 py-3.5 transition-colors hover:bg-ivory-200"
                >
                  <span className="flex items-baseline gap-3">
                    <span className="font-display text-[11px] text-gold-600">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="font-display text-lg font-semibold text-ink-950">
                      {link.label}
                    </span>
                  </span>
                  <ArrowLeft className="size-4 text-ink-300 transition-all duration-300 group-hover:-translate-x-1 group-hover:text-gold-600" />
                </Link>
              </li>
            ))}
            {adminItem}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-ink-900/10 bg-ivory-100 p-6">
          <p className="text-xs font-semibold text-ink-700">تحتاجين مساعدة في الاختيار؟</p>
          <a
            href={`https://wa.me/${STORE.whatsapp}`}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "primary", className: "w-full" })}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            واتساب المتجر
          </a>
          <a
            href={`tel:${STORE.phone.replace(/\s/g, "")}`}
            className="flex items-center justify-center gap-2 text-xs text-ink-500 transition-colors hover:text-gold-700"
          >
            <Phone className="size-3.5" aria-hidden="true" />
            <span dir="ltr">{STORE.phone}</span>
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
