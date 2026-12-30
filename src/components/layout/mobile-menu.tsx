"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { ABAYAS_SUBCATEGORIES, DARAA_SUBCATEGORIES, NAV_LINKS, STORE } from "@/lib/constants";
import { cn } from "@/lib/utils";

const SECONDARY_LINKS = [{ label: "حسابي", href: "/account" }] as const;

type MobileMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  adminItem?: React.ReactNode;
};

function isMenuLinkActive(
  href: string,
  pathname: string,
  hash: string,
  activeCategory: string | null,
) {
  if (href.startsWith("/#")) {
    return pathname === "/" && hash === href.slice(1);
  }

  if (href === "/abayas") {
    return pathname === "/abayas" && !activeCategory;
  }

  if (href === "/daraa") {
    return pathname === "/daraa" && !activeCategory;
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileMenu({ open, onOpenChange, adminItem }: MobileMenuProps) {
  const pathname = usePathname();
  const [hash, setHash] = React.useState("");
  const [activeCategory, setActiveCategory] = React.useState<string | null>(null);

  const syncLocation = React.useCallback(() => {
    setHash(window.location.hash);
    setActiveCategory(
      pathname === "/abayas" || pathname === "/daraa"
        ? new URLSearchParams(window.location.search).get("category")
        : null,
    );
  }, [pathname]);

  React.useEffect(() => {
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  React.useEffect(() => {
    const timer = window.setTimeout(syncLocation, 0);
    window.addEventListener("hashchange", syncLocation);
    window.addEventListener("popstate", syncLocation);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", syncLocation);
      window.removeEventListener("popstate", syncLocation);
    };
  }, [syncLocation]);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const timer = window.setTimeout(syncLocation, 0);
    return () => window.clearTimeout(timer);
  }, [open, syncLocation]);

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
            {NAV_LINKS.map((link, index) => {
              const active = isMenuLinkActive(link.href, pathname, hash, activeCategory);

              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      if (link.href.startsWith("/#")) {
                        setHash(link.href.slice(1));
                      }
                      onOpenChange(false);
                    }}
                    className={cn(
                      "group flex items-center justify-between rounded-2xl px-4 py-3.5 transition-colors",
                      active ? "bg-burgundy-50" : "hover:bg-ivory-200",
                    )}
                  >
                    <span className="flex items-baseline gap-3">
                      <span
                        className={cn(
                          "font-display text-2xs",
                          active ? "text-burgundy-700" : "text-burgundy-600",
                        )}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "font-display text-lg font-semibold",
                          active ? "text-burgundy-800" : "text-ink-950",
                        )}
                      >
                        {link.label}
                      </span>
                    </span>
                    <ArrowLeft
                      className={cn(
                        "size-4 transition-all duration-300",
                        active
                          ? "text-burgundy-700"
                          : "text-ink-300 group-hover:-translate-x-1 group-hover:text-burgundy-600",
                      )}
                    />
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 border-t border-ink-900/10 pt-4">
            <p className="px-4 text-2xs font-semibold text-burgundy-700">أقسام العبايات</p>
            <ul className="mt-2 grid grid-cols-2 gap-1.5" aria-label="أقسام العبايات">
              {ABAYAS_SUBCATEGORIES.map((category) => {
                const active = pathname === "/abayas" && activeCategory === category.slug;

                return (
                  <li key={category.slug}>
                    <Link
                      href={category.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => {
                        setActiveCategory(category.slug);
                        onOpenChange(false);
                      }}
                      className={cn(
                        "flex min-h-11 items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs font-medium transition-colors",
                        active
                          ? "border-burgundy-700 bg-burgundy-700 text-ivory-50"
                          : "border-ink-900/10 bg-white/60 text-ink-700 hover:border-burgundy-500/40 hover:text-burgundy-700",
                      )}
                    >
                      <span>{category.name}</span>
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          active ? "bg-ivory-50" : "bg-burgundy-300",
                        )}
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-4 border-t border-ink-900/10 pt-4">
            <p className="px-4 text-2xs font-semibold text-champagne-dark">أقسام الدروع</p>
            <ul className="mt-2 grid grid-cols-2 gap-1.5" aria-label="أقسام الدروع">
              {DARAA_SUBCATEGORIES.map((category) => {
                const active = pathname === "/daraa" && activeCategory === category.slug;

                return (
                  <li key={category.slug}>
                    <Link
                      href={category.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => {
                        setActiveCategory(category.slug);
                        onOpenChange(false);
                      }}
                      className={cn(
                        "flex min-h-11 items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-xs font-medium transition-colors",
                        active
                          ? "border-burgundy-700 bg-burgundy-700 text-ivory-50"
                          : "border-champagne/80 bg-champagne-light/50 text-ink-800 hover:border-ink-900/40 hover:text-ink-950",
                      )}
                    >
                      <span>{category.name}</span>
                      <span
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          active ? "bg-ivory-50" : "bg-gold-500",
                        )}
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <ul className="mt-4 space-y-1 border-t border-ink-900/10 pt-4">
            {SECONDARY_LINKS.map((link, index) => {
              const active = isMenuLinkActive(link.href, pathname, hash, activeCategory);

              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => {
                      if (link.href.startsWith("/#")) {
                        setHash(link.href.slice(1));
                      }
                      onOpenChange(false);
                    }}
                    className={cn(
                      "group flex items-center justify-between rounded-2xl px-4 py-3.5 transition-colors",
                      active ? "bg-burgundy-50" : "hover:bg-ivory-200",
                    )}
                  >
                    <span className="flex items-baseline gap-3">
                      <span className="font-display text-2xs text-burgundy-600">
                        {String(NAV_LINKS.length + index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "font-display text-lg font-semibold",
                          active ? "text-burgundy-800" : "text-ink-950",
                        )}
                      >
                        {link.label}
                      </span>
                    </span>
                    <ArrowLeft
                      className={cn(
                        "size-4 transition-all duration-300",
                        active
                          ? "text-burgundy-700"
                          : "text-ink-300 group-hover:-translate-x-1 group-hover:text-burgundy-600",
                      )}
                    />
                  </Link>
                </li>
              );
            })}
            {adminItem}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-ink-900/10 bg-ivory-100 p-6">
          <p className="text-xs font-semibold text-ink-700">تحتاجين مساعدة في الاختيار؟</p>
          <a
            href={STORE.whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "burgundy", className: "w-full" })}
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            واتساب المتجر
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
