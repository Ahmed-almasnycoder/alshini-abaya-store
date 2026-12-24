"use client";

import Link from "next/link";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { ProductImage } from "@/components/product/product-image";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { useWishlist } from "@/components/wishlist/wishlist-provider";
import { formatItemCount, formatPrice } from "@/lib/utils";

export function WishlistSheet() {
  const { isOpen, openWishlist, closeWishlist, items, count, remove } = useWishlist();
  const { addItem, openCart, isLoading, isPending } = useCart();

  async function handleAdd(productId: string) {
    const product = items.find((item) => item.id === productId);

    if (!product || isLoading || isPending) return;

    const result = await addItem(product);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    closeWishlist();
    toast.success("أُضيفت إلى السلة", {
      description: product.name,
      action: { label: "عرض السلة", onClick: openCart },
    });

    if (result.notice) {
      toast.info(result.notice);
    }
  }

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (open ? openWishlist() : closeWishlist())}>
      <SheetContent className="gap-0" aria-describedby="wishlist-description">
        <div className="border-b border-ink-900/10 p-6 pe-14">
          <SheetTitle className="font-display text-xl font-bold text-ink-950">المفضلة</SheetTitle>
          <SheetDescription id="wishlist-description" className="mt-1 text-xs text-ink-500">
            {count > 0 ? `${formatItemCount(count)} محفوظة في مفضلتك` : "لم تحفظي أي قطعة بعد"}
          </SheetDescription>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-burgundy-50 text-burgundy-700">
              <Heart className="size-8" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-ink-900">مفضلتك فارغة</p>
              <p className="mt-2 text-sm leading-6 text-ink-500">
                اضغطي على القلب في أي بطاقة منتج لتحفظيها هنا وتعودي إليها لاحقاً.
              </p>
            </div>
            <SheetClose asChild>
              <Link href="/abayas" className={buttonVariants({ variant: "burgundy" })}>
                تصفّحي التشكيلة
              </Link>
            </SheetClose>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <ul className="divide-y divide-ink-900/10">
              {items.map((product) => (
                <li key={product.id} className="py-4">
                  <div className="flex gap-3.5">
                    <Link
                      href={`/products/${product.slug}`}
                      onClick={closeWishlist}
                      className="size-20 shrink-0 overflow-hidden rounded-2xl transition-opacity hover:opacity-80"
                      aria-label={`عرض ${product.name}`}
                    >
                      <ProductImage
                        art={product.art}
                        tone={product.tone}
                        imageUrl={product.imageUrl}
                        alt={product.name}
                        sizes="80px"
                      />
                    </Link>

                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex items-start gap-2">
                        <p className="min-w-0 flex-1 text-sm leading-6 font-semibold text-ink-900">
                          {product.name}
                        </p>
                        <button
                          type="button"
                          onClick={() => remove(product.id)}
                          className="-me-1 -mt-1 shrink-0 rounded-full p-1.5 text-ink-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`إزالة ${product.name} من المفضلة`}
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>

                      <p className="text-2xs text-ink-500">{product.subtitle}</p>

                      <div className="mt-1.5 flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-ink-950">
                          {formatPrice(product.price)}
                        </p>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => void handleAdd(product.id)}
                          disabled={isLoading || isPending}
                          className="h-8 px-3 text-2xs"
                        >
                          <ShoppingBag className="size-3.5" aria-hidden="true" />
                          أضيفي للسلة
                        </Button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
