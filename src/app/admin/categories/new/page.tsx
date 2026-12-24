import { Suspense } from "react";
import type { Metadata } from "next";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminProductFormSkeleton } from "@/components/admin/admin-skeletons";
import { CategoryForm } from "@/components/admin/category-form";
import { guardAdminPage } from "@/lib/admin/page-guard";

export const metadata: Metadata = {
  title: "إضافة قسم",
  description: "إضافة قسم جديد إلى الصيني للعبايات.",
  robots: { index: false, follow: false },
};

async function NewCategoryContent() {
  const guard = await guardAdminPage("/admin/categories/new");
  if (!guard.ok) return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  return <CategoryForm mode="create" />;
}

export default function NewCategoryPage() {
  return (
    <Suspense fallback={<AdminProductFormSkeleton />}>
      <NewCategoryContent />
    </Suspense>
  );
}
