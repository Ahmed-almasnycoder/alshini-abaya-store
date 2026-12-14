"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search } from "lucide-react";

import { SearchDialog } from "@/components/catalog/search-dialog";
import { CartButton } from "@/components/layout/cart-button";
import { CartSheet } from "@/components/layout/cart-sheet";
import { Logo } from "@/components/layout/logo";
import { MobileMenu } from "@/components/layout/mobile-menu";
import { WishlistHeaderButton } from "@/components/layout/wishlist-header-button";
import { WishlistSheet } from "@/components/layout/wishlist-sheet";
import { NAV_LINKS } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function SiteHeader() {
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
          <div className="flex h-18 items-center justify-between gap-3 lg:h-20 lg:gap-6">
            <div className="flex items-center gap-1 lg:gap-6">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="grid size-11 place-items-center rounded-full text-ink-800 transition-colors hover:bg-ink-900/5 lg:hidden"
                aria-label="فتح القائمة"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>

              <Logo withTagline={false} className="lg:hidden" />
              <Logo className="hidden lg:inline-flex" />
            </div>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href;

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "relative rounded-full px-3 py-2 text-sm text-ink-700 transition-colors hover:text-ink-950",
                      "after:absolute after:start-3 after:end-3 after:bottom-1 after:h-px after:origin-center after:scale-x-0 after:bg-gold-500 after:transition-transform after:duration-300 hover:after:scale-x-100",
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

              <WishlistHeaderButton />

              <CartButton />
            </div>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onOpenChange={setMenuOpen} />
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <CartSheet />
      <WishlistSheet />
    </>
  );
}
