"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, UserRound } from "lucide-react";

import { SearchDialog } from "@/components/catalog/search-dialog";
import { CartButton } from "@/components/layout/cart-button";
import { CartSheet } from "@/components/layout/cart-sheet";
import { Logo } from "@/components/layout/logo";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { WishlistHeaderButton } from "@/components/layout/wishlist-header-button";
import { WishlistSheet } from "@/components/layout/wishlist-sheet";
import { NAV_LINKS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type SiteHeaderProps = {
  adminLink?: React.ReactNode;
  adminMobileItem?: React.ReactNode;
};

function isNavLinkActive(href: string, pathname: string, hash: string) {
  if (href.startsWith("/#")) {
    return pathname === "/" && hash === href.slice(1);
  }

  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function MinimalMenuIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className="size-[1.1rem]"
      aria-hidden="true"
    >
      <path
        d="M4 7.5h12M8.5 12.5H16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SiteHeader({ adminLink, adminMobileItem }: SiteHeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [hash, setHash] = React.useState("");
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);
  const isAccountActive = pathname === "/account" || pathname.startsWith("/account/");

  React.useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => {
    function syncHash() {
      setHash(window.location.hash);
    }

    syncHash();
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("popstate", syncHash);
    };
  }, [pathname]);

  return (
    <>
      <div className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-5 sm:pt-3">
        <header
          className={cn(
            "mx-auto max-w-[80rem] rounded-full border backdrop-blur-xl transition-all duration-300",
            scrolled
              ? "border-ink-200/90 bg-white/95 shadow-[0_10px_30px_-18px_rgb(0_0_0/0.18)] dark:border-white/15 dark:bg-[#151518]/92"
              : "border-ink-200/70 bg-white/90 shadow-[0_6px_22px_-16px_rgb(0_0_0/0.12)] dark:border-white/10 dark:bg-[#151518]/85",
          )}
        >
          <div className="ps-3 pe-1.5 sm:px-5">
            <div className="flex h-14 items-center justify-between gap-2 sm:h-16 lg:gap-6">
              <div className="flex min-w-0 items-center">
                <Logo withTagline={false} />
              </div>

              <nav className="hidden items-center gap-5 lg:flex" aria-label="التنقل الرئيسي">
                {NAV_LINKS.map((link) => {
                  const isActive = isNavLinkActive(link.href, pathname, hash);

                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => {
                        if (link.href.startsWith("/#")) {
                          setHash(link.href.slice(1));
                        }
                      }}
                      className={cn(
                        "relative whitespace-nowrap py-2 text-[12.5px] text-ink-700 transition-colors hover:text-ink-950",
                        "after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:origin-center after:scale-x-0 after:bg-ink-950 after:transition-transform after:duration-300 hover:after:scale-x-100",
                        isActive && "font-semibold text-ink-950 after:scale-x-100",
                      )}
                    >
                      {link.label}
                    </Link>
                  );
                })}
              </nav>

              <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                <WishlistHeaderButton className="size-11" />

                <CartButton className="size-11" />

                <ThemeToggle />

                <Link
                  href="/account"
                  aria-current={isAccountActive ? "page" : undefined}
                  className={cn(
                    "hidden size-11 place-items-center rounded-full border border-ink-200/80 bg-white text-ink-800 transition-colors hover:border-ink-400 hover:bg-ivory-100 sm:grid dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10",
                    isAccountActive && "border-ink-900 bg-ink-100 text-ink-950",
                  )}
                  aria-label="حسابي"
                >
                  <UserRound className="size-[1.15rem]" aria-hidden="true" />
                </Link>

                {adminLink}

                <button
                  type="button"
                  onClick={() => setMenuOpen(true)}
                  className="grid size-11 shrink-0 place-items-center rounded-full border border-ink-200/80 bg-white text-ink-800 transition-colors hover:border-ink-400 hover:bg-ivory-100 lg:hidden dark:border-white/15 dark:bg-white/5 dark:hover:bg-white/10"
                  aria-label="فتح القائمة"
                  aria-haspopup="dialog"
                  aria-expanded={menuOpen}
                >
                  <MinimalMenuIcon />
                </button>
              </div>
            </div>
          </div>
        </header>
      </div>

      {/* حقل البحث البسيط أسفل الهيدر */}
      <div className="mx-auto max-w-[80rem] px-2.5 pt-2.5 pb-1 sm:px-5">
        <form action="/search" method="get" className="mx-auto max-w-2xl">
          <label htmlFor="header-search-input" className="sr-only">
            ابحثي باسم العباية أو نوعها أو قماشها
          </label>
          <div className="relative flex items-center">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="grid size-11 shrink-0 place-items-center rounded-full text-ink-400 transition-colors hover:text-ink-950 absolute start-1 z-10"
              aria-label="البحث المتقدم في المتجر"
              title="بحث سريع"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
            >
              <Search className="size-[1.1rem]" aria-hidden="true" />
            </button>
            <input
              id="header-search-input"
              name="q"
              type="search"
              placeholder="ابحثي باسم العباية أو نوعها أو قماشها..."
              className="h-12 w-full rounded-full border border-ink-200/80 bg-white ps-12 pe-5 text-sm text-ink-900 shadow-[0_2px_12px_-8px_rgb(0_0_0/0.08)] placeholder:text-ink-400 transition-all focus:border-ink-900 focus:shadow-soft focus:outline-none dark:border-white/15 dark:bg-[#151518]"
            />
          </div>
        </form>
      </div>

      <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} adminItem={adminMobileItem} />
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <CartSheet />
      <WishlistSheet />
    </>
  );
}
