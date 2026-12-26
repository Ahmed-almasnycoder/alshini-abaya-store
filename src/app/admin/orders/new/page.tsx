import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PackageOpen } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminProductFormSkeleton } from "@/components/admin/admin-skeletons";
import { ManualOrderForm } from "@/components/admin/manual-order-form";
import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { listManualOrderProductOptions } from "@/lib/admin/orders";

export const metadata: Metadata = {
  title: "إنشاء طلب يدوي",
  description: "تسجيل طلب جديد للعميلة من لوحة إدارة الصيني للعبايات.",
  robots: { index: false, follow: false },
};

async function NewManualOrderContent() {
  const guard = await guardAdminPage("/admin/orders/new");

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const products = await listManualOrderProductOptions();

  if (!products.ok) {
    return <FormAlert tone="error">{products.message}</FormAlert>;
  }

  if (products.items.length === 0) {
    return (
      <section className="mx-auto max-w-lg rounded-[1.6rem] border border-ink-900/10 bg-white/85 px-6 py-12 text-center shadow-soft">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-ivory-200 text-ink-500">
          <PackageOpen className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold text-ink-950">
          لا توجد منتجات متاحة للطلب
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-ink-500">
          أضيفي منتجاً منشوراً ونشطاً إلى الكتالوج أولاً، ثم عودي لإنشاء طلب يدوي.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button asChild variant="primary" size="sm">
            <Link href="/admin/products/new">إضافة منتج</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/orders">العودة إلى الطلبات</Link>
          </Button>
        </div>
      </section>
    );
  }

  return <ManualOrderForm products={products.items} />;
}

export default function NewManualOrderPage() {
  return (
    <Suspense fallback={<AdminProductFormSkeleton />}>
      <NewManualOrderContent />
    </Suspense>
  );
}
