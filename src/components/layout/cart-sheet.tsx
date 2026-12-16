"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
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
import { formatItemCount, formatPrice } from "@/lib/utils";

export function CartSheet() {
  const { isOpen, openCart, closeCart, lines, subtotal, removeItem, setQuantity, count } =
    useCart();

  return (
    <Sheet open={isOpen} onOpenChange={(open) => (open ? openCart() : closeCart())}>
      <SheetContent className="gap-0" aria-describedby="cart-description">
        <div className="border-b border-ink-900/10 p-6 pe-14">
          <SheetTitle className="font-display text-xl font-bold text-ink-950">
            سلة التسوق
          </SheetTitle>
          <SheetDescription id="cart-description" className="mt-1 text-xs text-ink-500">
            {count > 0 ? `${formatItemCount(count)} في سلتك` : "لا توجد قطع بعد"}
          </SheetDescription>
        </div>

        {lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-ivory-200 text-gold-700">
              <ShoppingBag className="size-8" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-ink-900">سلتك فارغة</p>
              <p className="mt-2 text-sm leading-6 text-ink-500">
                ابدئي باختيار عباية أو لمسة تجميل تُشبهك.
              </p>
            </div>
            <SheetClose asChild>
              <Link href="/abayas" className={buttonVariants({ variant: "gold" })}>
                تصفّحي التشكيلة
              </Link>
            </SheetClose>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <ul className="divide-y divide-ink-900/10">
                {lines.map(({ product, quantity, variant }) => (
                  <li key={`${product.id}-${variant?.id ?? "base"}`} className="py-4">
                    <div className="flex gap-3.5">
                      <Link
                        href={`/products/${product.slug}`}
                        onClick={closeCart}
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
                            onClick={() => removeItem(product.id, variant?.id)}
                            className="-me-1 -mt-1 shrink-0 rounded-full p-1.5 text-ink-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`إزالة ${product.name} من السلة`}
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>

                        <p className="text-[11px] text-ink-500">
                          {variant ? variant.label : product.subtitle}
                        </p>

                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-ink-950">
                            {formatPrice((product.price + (variant?.priceDelta ?? 0)) * quantity)}
                          </p>

                          <div className="flex items-center gap-1 rounded-full border border-ink-900/15 p-1">
                            <button
                              type="button"
                              onClick={() => setQuantity(product.id, quantity - 1, variant?.id)}
                              disabled={quantity <= 1}
                              className="grid size-7 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-900/5 disabled:opacity-40"
                              aria-label="تقليل الكمية"
                            >
                              <Minus className="size-3" aria-hidden="true" />
                            </button>
                            <span className="w-5 text-center text-xs font-semibold">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => setQuantity(product.id, quantity + 1, variant?.id)}
                              className="grid size-7 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-900/5"
                              aria-label="زيادة الكمية"
                            >
                              <Plus className="size-3" aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4 border-t border-ink-900/10 bg-ivory-100/60 p-6">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-500">المجموع الفرعي</span>
                <span className="font-display text-lg font-bold text-ink-950">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <p className="text-[11px] leading-5 text-ink-400">
                سلة تجريبية للمعاينة — يتم تفعيل إتمام الطلب والدفع في مرحلة لاحقة.
              </p>
              <Button
                type="button"
                variant="gold"
                className="w-full"
                onClick={() =>
                  toast.info("إتمام الطلب قيد التفعيل", {
                    description: "هذه واجهة تجريبية للمرحلة الأولى.",
                  })
                }
              >
                إتمام الطلب
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
