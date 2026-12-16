"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import { useCart, type CartVariant } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import type { ProductCardData } from "@/types/domain";

type AddToCartButtonProps = {
  product: ProductCardData;
  variant?: CartVariant;
  className?: string;
  buttonVariant?: "gold" | "primary" | "outline" | "light";
  size?: "sm" | "md" | "lg";
  compact?: boolean;
  disabled?: boolean;
};

export function AddToCartButton({
  product,
  variant: cartVariant,
  className,
  buttonVariant = "gold",
  size = "sm",
  compact = false,
  disabled = false,
}: AddToCartButtonProps) {
  const { addItem, openCart } = useCart();

  function handleAdd() {
    if (disabled) {
      return;
    }

    addItem(product, 1, cartVariant);
    toast.success("أُضيفت إلى السلة", {
      description: cartVariant ? `${product.name} — ${cartVariant.label}` : product.name,
      action: { label: "عرض السلة", onClick: openCart },
    });
  }

  return (
    <Button
      type="button"
      disabled={disabled}
      size={size}
      variant={buttonVariant}
      onClick={handleAdd}
      className={className}
      aria-label={disabled ? `${product.name} غير متوفر حالياً` : `أضيفي ${product.name} إلى السلة`}
    >
      <Plus className="size-4" aria-hidden="true" />
      {compact ? (
        <span className="sr-only">أضيفي للسلة</span>
      ) : disabled ? (
        "غير متوفر حالياً"
      ) : (
        "أضيفي للسلة"
      )}
    </Button>
  );
}
