"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Eye, EyeOff, LoaderCircle, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { setCategoryActiveAction } from "@/lib/admin/actions";

type Props = {
  readonly categoryId: string;
  readonly categoryName: string;
  readonly isActive: boolean;
  readonly slug: string;
};

export function CategoryRowActions({ categoryId, categoryName, isActive }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const toggle = () => {
    startTransition(async () => {
      try {
        const result = await setCategoryActiveAction(categoryId, !isActive);
        if (result.ok) {
          toast.success(result.message, result.warning ? { description: result.warning } : undefined);
          router.refresh();
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("تعذّر تغيير حالة القسم.");
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button asChild type="button" variant="ghost" size="sm" className="h-8 gap-1.5 px-3 text-[11px]">
        <Link href={`/admin/categories/${categoryId}/edit`}>
          <Pencil className="size-3.5" aria-hidden="true" />
          تعديل
        </Link>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-8 gap-1.5 px-3 text-[11px]"
        disabled={pending}
        onClick={toggle}
      >
        {pending ? (
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        ) : isActive ? (
          <EyeOff className="size-3.5" aria-hidden="true" />
        ) : (
          <Eye className="size-3.5" aria-hidden="true" />
        )}
        {isActive ? "إخفاء" : "إظهار"}
      </Button>
      <span className="sr-only">{categoryName}</span>
    </div>
  );
}
