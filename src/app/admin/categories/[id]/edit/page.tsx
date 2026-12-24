import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FolderX } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { AdminProductFormSkeleton } from "@/components/admin/admin-skeletons";
import { CategoryForm } from "@/components/admin/category-form";
import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { getAdminCategory } from "@/lib/admin/service";

export const instant = false;

export const metadata: Metadata = {
  title: "تعديل قسم",
  description: "تعديل بيانات قسم في الصيني للعبايات.",
  robots: { index: false, follow: false },
};

type EditCategoryPageProps = { params: Promise<{ id: string }> };

async function EditCategoryContent({ params }: EditCategoryPageProps) {
  const { id } = await params;
  const guard = await guardAdminPage(`/admin/categories/${encodeURIComponent(id)}/edit`);
  if (!guard.ok) return <AdminAccessDenied kind={guard.kind} message={guard.message} />;

  const result = await getAdminCategory(id);
  if (!result.ok) {
    if (result.code === "not_found") {
      return (
        <div className="mx-auto max-w-lg rounded-[1.6rem] border border-ink-900/10 bg-white/85 p-8 text-center shadow-soft">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-ivory-100 text-ink-400">
            <FolderX className="size-6" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink-950">القسم غير موجود</h1>
          <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-ink-500">قد يكون القسم حُذف أو أن الرابط غير صحيح.</p>
          <Button asChild variant="primary" size="sm" className="mt-5">
            <Link href="/admin/categories">العودة إلى الأقسام</Link>
          </Button>
        </div>
      );
    }
    return <FormAlert tone="error">{result.message}</FormAlert>;
  }

  return <CategoryForm mode="edit" category={result.item} />;
}

export default function EditCategoryPage({ params }: EditCategoryPageProps) {
  return (
    <Suspense fallback={<AdminProductFormSkeleton />}>
      <EditCategoryContent params={params} />
    </Suspense>
  );
}
