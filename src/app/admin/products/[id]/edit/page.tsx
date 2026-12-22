import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { PackageX } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminProductFormSkeleton } from "@/components/admin/admin-skeletons";
import { ProductForm } from "@/components/admin/product-form";
import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { getAdminProduct, listAdminCategories } from "@/lib/admin/service";

// صفحة الإدارة ديناميكية بالكامل (تعتمد على جلسة الأدمن وبيانات المنتج من القاعدة).
// تعطيل Instant Navigation يمنع فحص استخدام `usePathname` في مزوّد السلة الجذري أثناء البناء.
export const instant = false;

export const metadata: Metadata = {
  title: "تعديل منتج",
  description: "تعديل بيانات منتج وصوره في الصيني للعبايات.",
  robots: { index: false, follow: false },
};

type EditProductPageProps = {
  params: Promise<{ id: string }>;
};

async function EditProductContent({ params }: EditProductPageProps) {
  const { id } = await params;
  const guard = await guardAdminPage(`/admin/products/${encodeURIComponent(id)}/edit`);

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const [categories, product] = await Promise.all([listAdminCategories(), getAdminProduct(id)]);

  if (!categories.ok) {
    return <FormAlert tone="error">{categories.message}</FormAlert>;
  }

  if (!product.ok) {
    if (product.code === "not_found") {
      return (
        <section className="mx-auto max-w-lg rounded-[1.6rem] border border-ink-900/10 bg-white/85 px-6 py-12 text-center shadow-soft">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-ivory-200 text-ink-500">
            <PackageX className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink-950">المنتج غير موجود</h1>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-ink-500">
            ربما حُذف هذا المنتج أو أن الرابط غير صحيح. عودي إلى قائمة المنتجات لمتابعة الإدارة.
          </p>
          <div className="mt-5">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/products">العودة إلى قائمة المنتجات</Link>
            </Button>
          </div>
        </section>
      );
    }

    return <FormAlert tone="error">{product.message}</FormAlert>;
  }

  return (
    <ProductForm
      key={product.item.id}
      mode="edit"
      categories={categories.items}
      product={product.item}
    />
  );
}

export default function EditProductPage({ params }: EditProductPageProps) {
  return (
    <Suspense fallback={<AdminProductFormSkeleton />}>
      <EditProductContent params={params} />
    </Suspense>
  );
}
