"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Eye, EyeOff, LoaderCircle, Pencil } from "lucide-react";
import { toast } from "sonner";

import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { QuickEditProductDialog } from "@/components/admin/quick-edit-product-dialog";
import { Button } from "@/components/ui/button";
import { setProductPublishedAction } from "@/lib/admin/actions";
import type { AdminCategory, AdminProductListItem } from "@/lib/admin/types";

type ProductRowActionsProps = {
  readonly productId: string;
  readonly productName: string;
  readonly isPublished: boolean;
  readonly product?: AdminProductListItem;
  readonly categories?: readonly AdminCategory[];
};

export function ProductRowActions({
  productId,
  productName,
  isPublished,
  product,
  categories,
}: ProductRowActionsProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const togglePublished = () => {
    startTransition(async () => {
      try {
        const result = await setProductPublishedAction(productId, !isPublished);

        if (result.ok) {
          toast.success(
            result.message,
            result.warning ? { description: result.warning } : undefined,
          );
          router.refresh();
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("تعذّر تحديث حالة النشر. حاولي مجدداً.");
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {product && categories ? (
        <QuickEditProductDialog product={product} categories={categories} />
      ) : null}

      <Button asChild variant="outline" size="sm">
        <Link href={`/admin/products/${productId}/edit`}>
          <Pencil className="size-3.5" aria-hidden="true" />
          تعديل
        </Link>
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={togglePublished}
        disabled={pending}
        aria-busy={pending}
      >
        {pending ? (
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        ) : isPublished ? (
          <EyeOff className="size-3.5" aria-hidden="true" />
        ) : (
          <Eye className="size-3.5" aria-hidden="true" />
        )}
        {isPublished ? "إخفاء" : "نشر"}
      </Button>

      <DeleteProductButton productId={productId} productName={productName} />
    </div>
  );
}
