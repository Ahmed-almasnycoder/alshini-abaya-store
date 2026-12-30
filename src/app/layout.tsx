import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Cairo, Tajawal } from "next/font/google";
import { Toaster } from "sonner";

import { CartProvider } from "@/components/cart/cart-provider";
import { AdminHeaderLink, AdminMobileMenuItem } from "@/components/layout/admin-nav";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { FloatingWhatsApp } from "@/components/layout/floating-whatsapp";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { SiteFooter, SiteFooterView } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { WishlistProvider } from "@/components/wishlist/wishlist-provider";
import { STORE } from "@/lib/constants";
import { SITE_URL } from "@/lib/site";

import "./globals.css";

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["400", "500", "700"],
  variable: "--font-tajawal",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic"],
  weight: ["600", "700", "800"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: STORE.fullName,
    template: `%s | ${STORE.name}`,
  },
  description: STORE.description,
  applicationName: STORE.fullName,
  keywords: [
    "عبايات",
    "عباية",
    "دروع",
    "دروع يمنية",
    "درع عدني",
    "درع صنعاني",
    "اليمن",
    "تعز",
    "التربة",
    "الصيني للعبايات والدروع",
  ],
  authors: [{ name: STORE.name }],
  creator: STORE.name,
  openGraph: {
    type: "website",
    locale: "ar_YE",
    url: SITE_URL,
    siteName: STORE.name,
    title: STORE.fullName,
    description: STORE.description,
  },
  twitter: {
    card: "summary_large_image",
    title: STORE.fullName,
    description: STORE.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0f" },
  ],
  colorScheme: "light dark",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("alsini-theme");var d=s==="dark"||(s===null&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${tajawal.variable} ${cairo.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col bg-ivory-50 font-sans text-ink-900 antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[100] focus:rounded-full focus:bg-ink-950 focus:px-5 focus:py-2.5 focus:text-sm focus:text-ivory-50"
        >
          تجاوز إلى المحتوى الرئيسي
        </a>

        <CartProvider>
          <WishlistProvider>
            <AnnouncementBar />
            <SiteHeader
              adminLink={
                <Suspense fallback={null}>
                  <AdminHeaderLink />
                </Suspense>
              }
              adminMobileItem={
                <Suspense fallback={null}>
                  <AdminMobileMenuItem />
                </Suspense>
              }
            />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Suspense fallback={<SiteFooterView />}>
              <SiteFooter />
            </Suspense>
            <FloatingWhatsApp />
            <MobileBottomNav />
          </WishlistProvider>
        </CartProvider>

        <Toaster
          position="bottom-center"
          dir="rtl"
          closeButton
          visibleToasts={2}
          offset={{ bottom: 24 }}
          mobileOffset={{ bottom: 80 }}
          toastOptions={{
            classNames: {
              toast:
                "font-sans rounded-2xl! border border-ink-900/10 bg-ivory-50! text-ink-900! shadow-lift",
              description: "text-ink-500!",
              actionButton: "rounded-full! bg-ink-950! text-ivory-50! hover:bg-ink-800!",
              cancelButton: "rounded-full! bg-ink-900/5! text-ink-700!",
              closeButton: "rounded-full! border-ink-900/10! bg-ivory-100! text-ink-600!",
            },
          }}
        />
      </body>
    </html>
  );
}
