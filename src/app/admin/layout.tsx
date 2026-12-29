import { ArrowRight, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

import { AdminNavLinks } from "@/components/admin/admin-nav-links";

export const metadata: Metadata = {
  title: {
    default: "لوحة الإدارة",
    template: "%s | لوحة إدارة الصيني للعبايات",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="bg-ivory-50">
      <section className="border-b border-white/10 bg-[#101011] text-white">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-[#dccdb7]/15 text-[#dccdb7]">
              <LayoutDashboard className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-semibold tracking-[0.26em] text-[#dccdb7]">
                مساحة الإدارة
              </p>
              <p className="mt-0.5 font-display text-base font-bold text-white">
                إدارة منتجات الصيني للعبايات
              </p>
            </div>
          </div>

          <AdminNavLinks />
        </div>
      </section>

      <div className="container-page py-8 sm:py-10">{children}</div>

      <div className="container-page pb-10">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-[11px] text-ink-500 transition-colors hover:text-gold-700"
        >
          <ArrowRight className="size-3.5" aria-hidden="true" />
          العودة إلى قائمة المنتجات
        </Link>
      </div>
    </div>
  );
}
