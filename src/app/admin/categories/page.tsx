import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { FolderTree, Plus } from "lucide-react";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { CategoryRowActions } from "@/components/admin/category-row-actions";
import { FormAlert } from "@/components/auth/auth-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { listAdminCategories } from "@/lib/admin/service";
import { defaultCategoryHref } from "@/lib/catalog/category-link";
import { cn, formatNumber } from "@/lib/utils";

export const metadata: Metadata = {
  title: "إدارة الأقسام",
  description: "إدارة أقسام الصيني للعبايات والدروع وربطها بالكتالوج.",
  robots: { index: false, follow: false },
};

const ROOT_SLUGS = new Set(["abayas", "daraa"]);

function departmentLabel(department: string): string {
  return department === "daraa" ? "الدروع" : "العبايات";
}

async function CategoriesContent() {
  const guard = await guardAdminPage("/admin/categories");
  if (!guard.ok) return <AdminAccessDenied kind={guard.kind} message={guard.message} />;

  const categories = await listAdminCategories();
  if (!categories.ok) return <FormAlert tone="error">{categories.message}</FormAlert>;

  const items = categories.items.filter((c) => !ROOT_SLUGS.has(c.slug));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold tracking-[0.26em] text-gold-700">الأقسام</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-ink-950 sm:text-3xl">إدارة الأقسام</h1>
          <p className="mt-2 max-w-2xl text-xs leading-6 text-ink-500">
            الأقسام الفرعية المعتمدة للعبايات والدروع. يمكنك تعديل الاسم والوصف والترتيب والصورة وإظهار القسم أو إخفائه دون حذف المنتجات.
          </p>
        </div>
        <Button asChild variant="primary" size="sm" className="gap-2">
          <Link href="/admin/categories/new">
            <Plus className="size-3.5" aria-hidden="true" />
            قسم جديد
          </Link>
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-ink-900/10 bg-white/75 p-4 shadow-soft sm:p-5">
          <p className="text-[10px] tracking-[0.2em] text-ink-400">إجمالي الأقسام الفرعية</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-950">{formatNumber(items.length)}</p>
        </div>
        <div className="rounded-2xl border border-ink-900/10 bg-white/75 p-4 shadow-soft sm:p-5">
          <p className="text-[10px] tracking-[0.2em] text-ink-400">أقسام العبايات</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-950">
            {formatNumber(items.filter((c) => c.department === "abayas").length)}
          </p>
        </div>
        <div className="rounded-2xl border border-ink-900/10 bg-white/75 p-4 shadow-soft sm:p-5">
          <p className="text-[10px] tracking-[0.2em] text-ink-400">أقسام الدروع</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink-950">
            {formatNumber(items.filter((c) => c.department === "daraa").length)}
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[1.6rem] border border-dashed border-ink-900/15 bg-ivory-100/60 px-6 py-14 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-full bg-white/70 text-gold-700">
            <FolderTree className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-display text-xl font-bold text-ink-950">لا توجد أقسام فرعية بعد</h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-ink-500">أضيفي الأقسام المعتمدة لربط المنتجات بالكتالوج.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[1.5rem] border border-ink-900/10 bg-white/80 shadow-soft">
          <table className="min-w-[920px] w-full text-right text-xs">
            <thead className="bg-ivory-100/80 text-[10px] tracking-[0.14em] text-ink-500">
              <tr>
                <th className="px-4 py-3 font-semibold">القسم</th>
                <th className="px-4 py-3 font-semibold">القسم الرئيسي</th>
                <th className="px-4 py-3 font-semibold">الرابط</th>
                <th className="px-4 py-3 font-semibold">الترتيب</th>
                <th className="px-4 py-3 font-semibold">الحالة</th>
                <th className="px-4 py-3 font-semibold">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((category) => (
                <tr key={category.id} className="border-t border-ink-900/8 align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-ink-900/10 bg-ivory-100 media-frame">
                        {category.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={category.imageUrl} alt={category.name} className="h-full w-full object-contain" loading="lazy" />
                        ) : (
                          <span className="grid h-full place-items-center text-ink-300"><FolderTree className="size-5" aria-hidden="true" /></span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink-900">{category.name}</p>
                        <p className="mt-0.5 line-clamp-1 text-[10px] text-ink-400">{category.description || "بدون وصف"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="text-[10px]">
                      {departmentLabel(category.department)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[10px] text-ink-500" dir="ltr">
                    {defaultCategoryHref(category.slug, category.department)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-ink-700">{formatNumber(category.sortOrder)}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={category.isActive ? "gold" : "outline"}
                      className={cn(!category.isActive && "bg-ink-900/6 text-ink-500")}
                    >
                      {category.isActive ? "ظاهر" : "مخفي"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <CategoryRowActions categoryId={category.id} categoryName={category.name} isActive={category.isActive} slug={category.slug} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-ivory-100" />}>
      <CategoriesContent />
    </Suspense>
  );
}
