import { Suspense } from "react";
import type { Metadata } from "next";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminProductFormSkeleton } from "@/components/admin/admin-skeletons";
import { ProductForm } from "@/components/admin/product-form";
import { FormAlert } from "@/components/auth/auth-field";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { listAdminCategories } from "@/lib/admin/service";

export const metadata: Metadata = {
  title: "إضافة منتج",
  description: "إضافة منتج جديد إلى الصيني للعبايات.",
  robots: { index: false, follow: false },
};

async function NewProductContent() {
  const guard = await guardAdminPage("/admin/products/new");

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const categories = await listAdminCategories();

  if (!categories.ok) {
    return <FormAlert tone="error">{categories.message}</FormAlert>;
  }

  return <ProductForm mode="create" categories={categories.items} />;
}

export default function NewProductPage() {
  return (
    <Suspense fallback={<AdminProductFormSkeleton />}>
      <NewProductContent />
    </Suspense>
  );
}
