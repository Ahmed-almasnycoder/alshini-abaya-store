import "server-only";

import Link from "next/link";
import { ArrowLeft, LayoutDashboard } from "lucide-react";

import { getAdminContext } from "@/lib/admin/auth";

/**
 * روابط الوصول إلى لوحة الإدارة — تُقرَّر في الخادم فقط عبر `profiles.role`.
 *
 * إخفاء الرابط في الواجهة ليس وسيلة حماية؛ صفحات `/admin/*` وكل العمليات
 * الخادمية تبقى محمية عبر `guardAdminPage()` و`getAdminContext()`.
 */
export async function AdminHeaderLink() {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return null;
  }

  return (
    <Link
      href="/admin/products"
      className="hidden h-9 items-center gap-1.5 rounded-full border border-burgundy-500/30 bg-burgundy-50 px-3.5 text-xs font-semibold text-burgundy-700 transition-colors hover:bg-burgundy-100 lg:inline-flex"
    >
      <LayoutDashboard className="size-3.5" aria-hidden="true" />
      إدارة المتجر
    </Link>
  );
}

export async function AdminMobileMenuItem() {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return null;
  }

  return (
    <li>
      <Link
        href="/admin/products"
        className="group flex items-center justify-between rounded-2xl bg-burgundy-50 px-4 py-3.5 transition-colors hover:bg-burgundy-100"
      >
        <span className="flex items-baseline gap-3">
          <LayoutDashboard className="size-4 text-burgundy-700" aria-hidden="true" />
          <span className="font-display text-lg font-semibold text-ink-950">إدارة المتجر</span>
        </span>
        <ArrowLeft
          className="size-4 text-burgundy-600 transition-all duration-300 group-hover:-translate-x-1"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}
