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

export function SiteHeader({ adminLink, adminMobileItem }: SiteHeaderProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);

  React.useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8);
    }

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
          <div className="flex h-16 items-center justify-between gap-3 lg:h-[4.5rem] lg:gap-8">
            <div className="flex items-center gap-1 lg:gap-6">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="grid size-11 place-items-center rounded-full text-ink-800 transition-colors hover:bg-ink-900/5 lg:hidden"
                aria-label="فتح القائمة"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>

              <Logo withTagline={false} />
            </div>

            <nav className="hidden items-center gap-7 lg:flex" aria-label="التنقل الرئيسي">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "relative py-2 text-[13px] tracking-wide text-ink-600 transition-colors hover:text-ink-950",
                      "after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-center after:scale-x-0 after:bg-gold-600 after:transition-transform after:duration-300 hover:after:scale-x-100",
                      isActive && "text-ink-950 after:scale-x-100",
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-0.5 sm:gap-1">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="grid size-11 place-items-center rounded-full text-ink-800 transition-colors hover:bg-ink-900/5 hover:text-ink-950"
                aria-label="البحث في المتجر"
              >
                <Search className="size-5" aria-hidden="true" />
              </button>

              <Link
                href="/account"
                className="grid size-11 place-items-center rounded-full text-ink-800 transition-colors hover:bg-ink-900/5 hover:text-ink-950"
                aria-label="حسابي"
              >
                <UserRound className="size-5" aria-hidden="true" />
              </Link>

              {adminLink}

              <WishlistHeaderButton />

              <CartButton />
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
