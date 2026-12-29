"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { useCart, type CartVariant } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import type { ProductCardData } from "@/types/domain";

type AddToCartButtonProps = {
  product: ProductCardData;
  variant?: CartVariant;
  quantity?: number;
  className?: string;
  buttonVariant?: "gold" | "primary" | "burgundy" | "outline" | "light";
  size?: "sm" | "md" | "lg";
  compact?: boolean;
  disabled?: boolean;
};

export function AddToCartButton({
  product,
  variant: cartVariant,
  quantity = 1,
  className,
  buttonVariant = "gold",
  size = "sm",
  compact = false,
  disabled = false,
}: AddToCartButtonProps) {
  const { addItem, openCart, isLoading, isPending } = useCart();
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const isDisabled = disabled || isSubmitting || isLoading || isPending;

  async function handleAdd() {
    if (isDisabled) {
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await addItem(product, quantity, cartVariant);

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("أُضيفت إلى السلة", {
        description: cartVariant ? `${product.name} — ${cartVariant.label}` : product.name,
        action: { label: "عرض السلة", onClick: openCart },
      });

      if (result.notice) {
        toast.info(result.notice);
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Button
      type="button"
      disabled={isDisabled}
      size={size}
      variant={buttonVariant}
      onClick={() => void handleAdd()}
      className={className}
      aria-label={disabled ? `${product.name} غير متوفر حالياً` : `أضيفي ${product.name} إلى السلة`}
    >
      <Plus className="size-4" aria-hidden="true" />
      {compact ? (
        <span className="sr-only">أضيفي للسلة</span>
      ) : disabled ? (
        "غير متوفر حالياً"
      ) : isSubmitting ? (
        "جارٍ الإضافة..."
      ) : (
        "أضيفي للسلة"
      )}
    </Button>
  );
}
