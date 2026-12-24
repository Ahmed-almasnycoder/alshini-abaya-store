"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, UserRound } from "lucide-react";

import { SearchDialog } from "@/components/catalog/search-dialog";
import { CartButton } from "@/components/layout/cart-button";
import { CartSheet } from "@/components/layout/cart-sheet";
import { Logo } from "@/components/layout/logo";
import { MobileMenu } from "@/components/layout/mobile-menu";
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
      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-all duration-300",
          scrolled
            ? "border-ink-900/10 bg-ivory-50/95 shadow-soft backdrop-blur-xl"
            : "border-transparent bg-ivory-50/85 backdrop-blur-md",
        )}
      >
        <div className="container-page">
          <div className="flex h-16 items-center justify-between gap-2 lg:h-[4.5rem] lg:gap-8">
            <div className="flex min-w-0 items-center gap-0.5 lg:gap-6">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="grid size-11 shrink-0 place-items-center rounded-full text-ink-800 transition-colors hover:bg-burgundy-50 hover:text-burgundy-700 lg:hidden"
                aria-label="فتح القائمة"
                aria-haspopup="dialog"
                aria-expanded={menuOpen}
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>

              <Logo withTagline={false} />
            </div>

            <nav className="hidden items-center gap-7 lg:flex" aria-label="التنقل الرئيسي">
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
                      "relative py-2 text-[13px] text-ink-600 transition-colors hover:text-burgundy-700",
                      "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-center after:scale-x-0 after:bg-burgundy-600 after:transition-transform after:duration-300 hover:after:scale-x-100",
                      isActive && "text-burgundy-700 after:scale-x-100",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-0 sm:gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="grid size-11 place-items-center rounded-full text-ink-800 transition-colors hover:bg-burgundy-50 hover:text-burgundy-700"
                aria-label="البحث في المتجر"
                aria-haspopup="dialog"
                aria-expanded={searchOpen}
              >
                <Search className="size-5" aria-hidden="true" />
              </button>

              <Link
                href="/account"
                aria-current={isAccountActive ? "page" : undefined}
                className={cn(
                  "hidden size-11 place-items-center rounded-full transition-colors hover:bg-burgundy-50 hover:text-burgundy-700 sm:grid",
                  isAccountActive ? "bg-burgundy-50 text-burgundy-700" : "text-ink-800",
                )}
                aria-label="حسابي"
              >
                <UserRound className="size-5" aria-hidden="true" />
              </Link>

              {adminLink}

              <WishlistHeaderButton className="size-11" />

              <CartButton className="size-11" />
            </div>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} adminItem={adminMobileItem} />
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <CartSheet />
      <WishlistSheet />
    </>
  );
}
