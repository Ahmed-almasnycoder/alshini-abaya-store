"use client";

import Link from "next/link";
import { ArrowLeft, Eye, MessageCircle } from "lucide-react";

import { AddToCartButton } from "@/components/product/add-to-cart-button";
import { ProductImage } from "@/components/product/product-image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { openWhatsAppOrder } from "@/lib/cart/whatsapp";
import { STORE } from "@/lib/constants";
import { cn, formatPrice } from "@/lib/utils";
import type { ProductCardData } from "@/types/domain";
import { toast } from "sonner";

export function QuickViewDialog({
  product,
  className,
}: {
  product: ProductCardData;
  className?: string;
}) {
  function handleWhatsApp() {
    if (!product.inStock) {
      return;
    }

    const result = openWhatsAppOrder(
      [
        {
          product,
          quantity: 1,
          lineTotal: product.price,
          maxQuantity: 99,
          available: true,
          stockAdjusted: false,
        },
      ],
      {
        whatsappUrl: STORE.whatsappUrl,
        openUrl: (url) => {
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.target = "_blank";
          anchor.rel = "noopener noreferrer";
          anchor.style.display = "none";
          document.body.appendChild(anchor);
          anchor.click();
          anchor.remove();
        },
      },
    );

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.info("راجعي رسالة الطلب وأرسليها بنفسك عبر واتساب");
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label={`معاينة سريعة: ${product.name}`}
          title="معاينة سريعة"
          className={cn(
            "grid size-9 place-items-center rounded-full border border-ink-100 bg-white text-ink-700 shadow-soft transition-colors hover:border-ink-950 hover:text-ink-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900",
            className,
          )}
        >
          <Eye className="size-4" aria-hidden="true" />
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl overflow-hidden p-0">
        <div className="grid sm:grid-cols-[0.95fr_1.05fr]">
          <div className="relative aspect-[4/5] bg-media sm:aspect-auto sm:min-h-[340px]">
            <ProductImage
              art={product.art}
              tone={product.tone}
              imageUrl={product.imageUrl}
              alt={product.name}
            />
          </div>

          <div className="flex flex-col justify-between gap-5 p-6">
            <div>
              {product.subtitle ? (
                <p className="text-[11px] font-medium text-ink-500">{product.subtitle}</p>
              ) : null}
              <DialogTitle className="mt-1.5 font-display text-xl font-bold text-ink-950">
                {product.name}
              </DialogTitle>
              <DialogDescription className="sr-only">
                معاينة سريعة لتفاصيل المنتج وسعره وخيارات الطلب
              </DialogDescription>

              <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
                <span
                  className={cn(
                    "font-display text-2xl font-bold",
                    product.compareAtPrice ? "text-sale" : "text-ink-950",
                  )}
                >
                  {formatPrice(product.price)}
                </span>
                {product.compareAtPrice ? (
                  <s className="text-sm text-ink-400">{formatPrice(product.compareAtPrice)}</s>
                ) : null}
              </div>

              <p
                className={cn(
                  "mt-3 text-xs font-semibold",
                  product.inStock ? "text-sage-600" : "text-sale",
                )}
              >
                {product.inStock ? "متوفر للطلب" : "غير متوفر حالياً"}
              </p>
            </div>

            <div className="space-y-2.5">
              <AddToCartButton
                product={product}
                buttonVariant="primary"
                size="md"
                disabled={!product.inStock}
                className="w-full rounded-full bg-ink-950 text-ivory-50 hover:bg-ink-800"
              />
              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleWhatsApp}
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1fb85a] disabled:opacity-50"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                اطلبي عبر واتساب
              </button>
              <Link
                href={`/products/${product.slug}`}
                className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-full border border-ink-200 bg-white px-4 py-2 text-xs font-medium text-ink-900 transition-colors hover:border-ink-950 hover:text-ink-950"
              >
                عرض التفاصيل والمقاسات
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
