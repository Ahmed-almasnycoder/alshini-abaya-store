"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Save, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

import {
  AdminField,
  adminErrorInputClass,
  adminInputClass,
  adminSelectClass,
} from "@/components/admin/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { quickUpdateProductAction } from "@/lib/admin/actions";
import type { AdminCategory, AdminProductListItem } from "@/lib/admin/types";
import { cn } from "@/lib/utils";

type QuickEditProductDialogProps = {
  readonly product: AdminProductListItem;
  readonly categories: readonly AdminCategory[];
};

const ROOT_SLUGS = new Set(["abayas", "daraa"]);

export function QuickEditProductDialog({ product, categories }: QuickEditProductDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState(product.name);
  const [categoryId, setCategoryId] = useState(product.categoryId);
  const [price, setPrice] = useState(String(product.price));
  const [compareAtPrice, setCompareAtPrice] = useState(
    product.compareAtPrice !== null ? String(product.compareAtPrice) : "",
  );
  const [stockQuantity, setStockQuantity] = useState(String(product.stockQuantity));
  const [sortOrder, setSortOrder] = useState(String(product.sortOrder));
  const [isPublished, setIsPublished] = useState(product.isPublished);
  const [fieldErrors, setFieldErrors] = useState<Readonly<Record<string, string>>>({});

  const selectableCategories = categories.filter((c) => !ROOT_SLUGS.has(c.slug));

  const resetForm = () => {
    setName(product.name);
    setCategoryId(product.categoryId);
    setPrice(String(product.price));
    setCompareAtPrice(product.compareAtPrice !== null ? String(product.compareAtPrice) : "");
    setStockQuantity(String(product.stockQuantity));
    setSortOrder(String(product.sortOrder));
    setIsPublished(product.isPublished);
    setFieldErrors({});
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    setFieldErrors({});
    startTransition(async () => {
      try {
        const result = await quickUpdateProductAction({
          id: product.id,
          name,
          categoryId,
          price,
          compareAtPrice: compareAtPrice.trim() === "" ? null : compareAtPrice,
          stockQuantity,
          sortOrder,
          isPublished,
        });

        if (!result.ok) {
          if (result.fieldErrors) setFieldErrors(result.fieldErrors);
          toast.error(result.message);
          return;
        }

        toast.success(result.message);
        setOpen(false);
        router.refresh();
      } catch {
        toast.error("تعذّر حفظ التعديل السريع. حاولي مجدداً.");
      }
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) resetForm();
        if (!pending) setOpen(nextOpen);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="gap-1 text-gold-700 hover:bg-gold-100/60">
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          تعديل سريع
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-7">
          <div>
            <DialogTitle className="font-display text-lg font-bold text-ink-950">
              تعديل سريع للمنتج
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs leading-6 text-ink-500">
              عدّلي الاسم والسعر والتصنيف والمخزون وحالة النشر مباشرةً دون مغادرة القائمة.
            </DialogDescription>
          </div>

          <AdminField id={`qe-name-${product.id}`} label="اسم المنتج" error={fieldErrors.name} required>
            <input
              id={`qe-name-${product.id}`}
              type="text"
              value={name}
              maxLength={120}
              disabled={pending}
              onChange={(e) => setName(e.target.value)}
              className={cn(adminInputClass, "h-10 text-xs", fieldErrors.name && adminErrorInputClass)}
              required
            />
          </AdminField>

          <AdminField
            id={`qe-cat-${product.id}`}
            label="التصنيف"
            error={fieldErrors.categoryId}
            required
          >
            <select
              id={`qe-cat-${product.id}`}
              value={categoryId}
              disabled={pending}
              onChange={(e) => setCategoryId(e.target.value)}
              className={cn(adminSelectClass, "h-10 text-xs", fieldErrors.categoryId && adminErrorInputClass)}
            >
              {selectableCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.department === "daraa" ? "الدروع" : "العبايات"} — {cat.name}
                </option>
              ))}
            </select>
          </AdminField>

          <div className="grid gap-3 sm:grid-cols-2">
            <AdminField id={`qe-price-${product.id}`} label="السعر (ر.ي)" error={fieldErrors.price} required>
              <input
                id={`qe-price-${product.id}`}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={price}
                disabled={pending}
                onChange={(e) => setPrice(e.target.value)}
                className={cn(adminInputClass, "h-10 text-xs", fieldErrors.price && adminErrorInputClass)}
                required
              />
            </AdminField>

            <AdminField
              id={`qe-compare-${product.id}`}
              label="السعر السابق"
              optional
              error={fieldErrors.compareAtPrice}
            >
              <input
                id={`qe-compare-${product.id}`}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={compareAtPrice}
                placeholder="اختياري"
                disabled={pending}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className={cn(
                  adminInputClass,
                  "h-10 text-xs",
                  fieldErrors.compareAtPrice && adminErrorInputClass,
                )}
              />
            </AdminField>

            <AdminField
              id={`qe-stock-${product.id}`}
              label="المخزون"
              error={fieldErrors.stockQuantity}
              required
            >
              <input
                id={`qe-stock-${product.id}`}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={stockQuantity}
                disabled={pending}
                onChange={(e) => setStockQuantity(e.target.value)}
                className={cn(
                  adminInputClass,
                  "h-10 text-xs",
                  fieldErrors.stockQuantity && adminErrorInputClass,
                )}
                required
              />
            </AdminField>

            <AdminField id={`qe-sort-${product.id}`} label="ترتيب الظهور" error={fieldErrors.sortOrder}>
              <input
                id={`qe-sort-${product.id}`}
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={sortOrder}
                disabled={pending}
                onChange={(e) => setSortOrder(e.target.value)}
                className={cn(adminInputClass, "h-10 text-xs", fieldErrors.sortOrder && adminErrorInputClass)}
              />
            </AdminField>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-ink-900/10 bg-ivory-50/70 px-3.5 py-2.5 text-xs font-semibold text-ink-800">
            <input
              type="checkbox"
              checked={isPublished}
              disabled={pending}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="size-4 accent-gold-600"
            />
            منشور وظاهر في المتجر
          </label>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" size="sm" disabled={pending}>
                إلغاء
              </Button>
            </DialogClose>
            <Button type="submit" variant="gold" size="sm" disabled={pending} aria-busy={pending}>
              {pending ? (
                <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-3.5" aria-hidden="true" />
              )}
              حفظ التعديل
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
