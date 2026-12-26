import { ArrowRight, ClipboardList, FolderTree, LayoutDashboard, Package, Store } from "lucide-react";
import Link from "next/link";
import type { Metadata } from "next";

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
      <section className="border-b border-gold-500/20 bg-ink-950 text-ivory-50">
        <div className="container-page flex flex-wrap items-center justify-between gap-4 py-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-gold-500/15 text-gold-300">
              <LayoutDashboard className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-semibold tracking-[0.26em] text-gold-300">
                مساحة الإدارة
              </p>
              <p className="mt-0.5 font-display text-base font-bold text-ivory-50">
                إدارة منتجات الصيني للعبايات
              </p>
            </div>
          </div>

          <nav aria-label="تنقل الإدارة" className="flex items-center gap-1.5 text-[11px]">
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-2 font-semibold text-ivory-50 transition-colors hover:bg-white/15"
            >
              <Package className="size-3.5 text-gold-300" aria-hidden="true" />
              المنتجات
            </Link>
            <Link
              href="/admin/categories"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-ivory-100/80 transition-colors hover:bg-white/10 hover:text-ivory-50"
            >
              <FolderTree className="size-3.5" aria-hidden="true" />
              الأقسام
            </Link>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-ivory-100/80 transition-colors hover:bg-white/10 hover:text-ivory-50"
            >
              <ClipboardList className="size-3.5" aria-hidden="true" />
              الطلبات
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-ivory-100/80 transition-colors hover:bg-white/10 hover:text-ivory-50"
            >
              <Store className="size-3.5" aria-hidden="true" />
              عرض المتجر
            </Link>
          </nav>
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
