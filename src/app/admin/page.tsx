import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, ClipboardList, FolderTree, Package, Plus } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { formatNumber } from "@/lib/utils";

async function AdminDashboardContent() {
  const guard = await guardAdminPage("/admin");

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const { supabase } = guard.context;

  const [productsRes, categoriesRes, pendingOrdersRes, processingOrdersRes] = await Promise.all([
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("is_published", true)
      .eq("is_active", true),
    supabase
      .from("categories")
      .select("id", { count: "exact", head: true })
      .in("department", ["abayas", "daraa"])
      .eq("is_active", true)
      .not("slug", "in", "(abayas,daraa)"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "processing"),
  ]);

  const stats = [
    {
      label: "المنتجات المنشورة",
      value: productsRes.count ?? 0,
      href: "/admin/products",
      icon: Package,
    },
    {
      label: "الأقسام الظاهرة",
      value: categoriesRes.count ?? 0,
      href: "/admin/categories",
      icon: FolderTree,
    },
    {
      label: "طلبات بانتظار التأكيد",
      value: pendingOrdersRes.count ?? 0,
      href: "/admin/orders?status=pending",
      icon: ClipboardList,
    },
    {
      label: "طلبات قيد التجهيز",
      value: processingOrdersRes.count ?? 0,
      href: "/admin/orders?status=processing",
      icon: ClipboardList,
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-champagne-dark">
            نظرة عامة
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink-950">
            لوحة تحكم الصيني للعبايات والدروع
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="primary" size="sm" className="gap-1.5 rounded-full bg-ink-950 text-ivory-50 hover:bg-ink-800">
            <Link href="/admin/products/new">
              <Plus className="size-3.5" aria-hidden="true" />
              إضافة منتج
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="gap-1.5 rounded-full border-ink-900 bg-white text-ink-950 hover:bg-ink-950 hover:text-ivory-50">
            <Link href="/admin/orders/new">
              <Plus className="size-3.5" aria-hidden="true" />
              طلب يدوي جديد
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, href, icon: Icon }) => (
          <Link
            key={label}
            href={href}
            className="group rounded-2xl border border-ink-100 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-ink-900 hover:shadow-soft"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-ink-50 text-ink-900">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <ArrowLeft
                className="size-3.5 text-ink-400 transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-ink-950"
                aria-hidden="true"
              />
            </div>
            <p className="mt-5 font-display text-3xl font-bold text-ink-950 tabular-nums">
              {formatNumber(value)}
            </p>
            <p className="mt-1 text-xs text-ink-500">{label}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function AdminIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-ink-100" />
          ))}
        </div>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}
