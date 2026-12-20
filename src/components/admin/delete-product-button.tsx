"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { deleteProductAction } from "@/lib/admin/actions";
import { cn } from "@/lib/utils";

type DeleteProductButtonProps = {
  readonly productId: string;
  readonly productName: string;
  readonly redirectTo?: string;
  readonly className?: string;
  readonly label?: string;
};

export function DeleteProductButton({
  productId,
  productName,
  redirectTo,
  className,
  label = "حذف",
}: DeleteProductButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [, startTransition] = useTransition();

  const remove = () => {
    if (deleting) {
      return;
    }

    setDeleting(true);

    startTransition(async () => {
      try {
        const result = await deleteProductAction(productId);

        if (result.ok) {
          setOpen(false);
          toast.success(
            result.message,
            result.warning ? { description: result.warning } : undefined,
          );

          if (redirectTo) {
            router.push(redirectTo);
          }

          router.refresh();
        } else {
          toast.error(result.message);
        }
      } catch {
        toast.error("تعذّر الاتصال بالخادم أثناء الحذف. حاولي مجدداً.");
      } finally {
        setDeleting(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (!deleting ? setOpen(next) : undefined)}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={cn("text-rose-600 hover:bg-rose-50 hover:text-rose-700", className)}
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <div className="p-6 sm:p-7">
          <DialogTitle className="font-display text-lg font-bold text-ink-950">
            حذف المنتج نهائياً؟
          </DialogTitle>
          <DialogDescription className="mt-2.5 text-xs leading-6 text-ink-500">
            سيتم حذف المنتج «{productName}» وجميع صوره ومقاساته وألوانه نهائياً. لا يمكن التراجع عن
            هذه الخطوة. إذا كان المنتج مرتبطاً بطلبات سابقة فسيُرفض الحذف تلقائياً حفاظاً على سجل
            الطلبات، ويمكنك إخفاؤه من المتجر بدلاً من ذلك.
          </DialogDescription>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" size="sm" disabled={deleting}>
                إلغاء
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="rose"
              size="sm"
              onClick={remove}
              disabled={deleting}
              aria-busy={deleting}
            >
              {deleting ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 className="size-3.5" aria-hidden="true" />
              )}
              {deleting ? "جارٍ الحذف..." : "تأكيد الحذف"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
