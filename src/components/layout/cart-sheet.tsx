"use client";

import Link from "next/link";
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { openWhatsAppOrder } from "@/lib/cart/whatsapp";
import { STORE } from "@/lib/constants";
import { ProductImage } from "@/components/product/product-image";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn, formatItemCount, formatNumber, formatPrice } from "@/lib/utils";

function openInNewTab(url: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function CartSheet() {
  const {
    isOpen,
    openCart,
    closeCart,
    lines,
    subtotal,
    removeItem,
    setQuantity,
    count,
    hasUnavailable,
    hasStockAdjusted,
    isLoading,
    isPending,
  } = useCart();

  async function handleQuantityChange(productId: string, quantity: number, variantId?: string) {
    const result = await setQuantity(productId, quantity, variantId);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    if (result.notice) {
      toast.info(result.notice);
    }
  }

  async function handleRemove(productId: string, variantId?: string) {
    const result = await removeItem(productId, variantId);

    if (!result.ok) {
      toast.error(result.error);
    }
  }

  function handleCheckout() {
    const result = openWhatsAppOrder(lines, {
      whatsappUrl: STORE.whatsappUrl,
      openUrl: openInNewTab,
    });

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.info("راجعي رسالة الطلب وأرسليها بنفسك عبر واتساب", {
      description:
        "فتح واتساب لا يُرسل الطلب ولا يؤكده. أرسلي الرسالة بنفسك واتفقي مع التاجر على الدفع والتوصيل.",
    });
  }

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

        {isLoading ? (
          <div className="flex flex-1 items-center justify-center px-8 text-center">
            <p className="text-sm text-ink-500">جارٍ تحميل سلتك...</p>
          </div>
        ) : lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-8 text-center">
            <span className="grid size-20 place-items-center rounded-full bg-burgundy-50 text-burgundy-700">
              <ShoppingBag className="size-8" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold text-ink-900">سلتك فارغة</p>
              <p className="mt-2 text-sm leading-6 text-ink-500">ابدئي باختيار عباية تُشبهك.</p>
            </div>
            <SheetClose asChild>
              <Link href="/abayas" className={buttonVariants({ variant: "burgundy" })}>
                تصفّحي التشكيلة
              </Link>
            </SheetClose>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <ul className="divide-y divide-ink-900/10">
                {lines.map((line) => {
                  const {
                    product,
                    quantity,
                    variant,
                    available,
                    maxQuantity,
                    stockAdjusted,
                    lineTotal,
                  } = line;
                  const productHref = product.slug ? `/products/${product.slug}` : null;

                  return (
                    <li key={`${product.id}-${variant?.id ?? "base"}`} className="py-4">
                      <div className="flex gap-3.5">
                        {productHref ? (
                          <Link
                            href={productHref}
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
                        ) : (
                          <div className="size-20 shrink-0 overflow-hidden rounded-2xl opacity-60">
                            <ProductImage
                              art={product.art}
                              tone={product.tone}
                              imageUrl={product.imageUrl}
                              alt={product.name}
                              sizes="80px"
                            />
                          </div>
                        )}

                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <div className="flex items-start gap-2">
                            <p
                              className={cn(
                                "min-w-0 flex-1 text-sm leading-6 font-semibold",
                                available ? "text-ink-900" : "text-ink-500",
                              )}
                            >
                              {product.name}
                            </p>
                            <button
                              type="button"
                              onClick={() => void handleRemove(product.id, variant?.id)}
                              disabled={isPending}
                              className="-me-1 -mt-1 shrink-0 rounded-full p-1.5 text-ink-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                              aria-label={`إزالة ${product.name} من السلة`}
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
                            </button>
                          </div>

                          <p className="text-2xs text-ink-500">
                            {variant ? variant.label : product.subtitle}
                          </p>

                          {!available ? (
                            <p className="text-2xs font-semibold text-rose-600">
                              غير متاح حالياً — يمكنك إزالته من السلة.
                            </p>
                          ) : stockAdjusted ? (
                            <p className="text-2xs text-amber-700">
                              الكمية محدودة بالمخزون المتاح ({formatNumber(maxQuantity)}).
                            </p>
                          ) : null}

                          <div className="mt-1.5 flex items-center justify-between gap-2">
                            <p
                              className={cn(
                                "text-sm font-bold",
                                available ? "text-ink-950" : "text-ink-400 line-through",
                              )}
                            >
                              {available ? formatPrice(lineTotal) : "غير متاح"}
                            </p>

                            {available ? (
                              <div className="flex items-center gap-1 rounded-full border border-ink-900/15 p-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleQuantityChange(product.id, quantity - 1, variant?.id)
                                  }
                                  disabled={isPending || quantity <= 1}
                                  className="grid size-7 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-900/5 disabled:opacity-40"
                                  aria-label="تقليل الكمية"
                                >
                                  <Minus className="size-3" aria-hidden="true" />
                                </button>
                                <span className="w-5 text-center text-xs font-semibold">
                                  {formatNumber(quantity)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleQuantityChange(product.id, quantity + 1, variant?.id)
                                  }
                                  disabled={isPending || quantity >= maxQuantity}
                                  className="grid size-7 place-items-center rounded-full text-ink-700 transition-colors hover:bg-ink-900/5 disabled:opacity-40"
                                  aria-label="زيادة الكمية"
                                >
                                  <Plus className="size-3" aria-hidden="true" />
                                </button>
                              </div>
                            ) : (
                              <span className="rounded-full bg-rose-50 px-2.5 py-1 text-2xs font-semibold text-rose-600">
                                غير متاح
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="space-y-4 border-t border-ink-900/10 bg-ivory-100/60 p-6">
              {hasUnavailable ? (
                <p className="rounded-xl bg-rose-50 px-3 py-2 text-2xs leading-5 text-rose-700">
                  بعض المنتجات غير متاحة حالياً ولم تُحتسب في المجموع. يمكنك إزالتها لمتابعة الطلب.
                </p>
              ) : null}
              {hasStockAdjusted ? (
                <p className="rounded-xl bg-amber-50 px-3 py-2 text-2xs leading-5 text-amber-800">
                  عدّلنا بعض الكميات حسب المخزون المتاح.
                </p>
              ) : null}
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink-500">المجموع الفرعي</span>
                <span className="font-display text-lg font-bold text-ink-950">
                  {formatPrice(subtotal)}
                </span>
              </div>
              <p className="text-2xs leading-5 text-ink-400">
                راجعي طلبك؛ سيُفتح واتساب برسالة جاهزة ترسلينها بنفسك لتأكيد الطلب والاتفاق على
                الدفع والتوصيل.
              </p>
              <Button
                type="button"
                variant="primary"
                className="w-full rounded-sm bg-[#25D366] text-white hover:bg-[#1fb85a]"
                disabled={hasUnavailable || isPending}
                onClick={handleCheckout}
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                متابعة الطلب عبر واتساب
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
