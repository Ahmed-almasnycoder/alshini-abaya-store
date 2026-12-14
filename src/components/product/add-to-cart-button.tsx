"use client";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import { useCart } from "@/components/cart/cart-provider";
import { Button } from "@/components/ui/button";
import type { ProductCardData } from "@/types/domain";

type AddToCartButtonProps = {
  product: ProductCardData;
  className?: string;
  variant?: "gold" | "primary" | "outline" | "light";
  size?: "sm" | "md" | "lg";
  compact?: boolean;
};

export function AddToCartButton({
  product,
  className,
  variant = "gold",
  size = "sm",
  compact = false,
}: AddToCartButtonProps) {
  const { addItem, openCart } = useCart();

  function handleAdd() {
    addItem(product);
    toast.success("أُضيفت إلى السلة", {
      description: product.name,
      action: { label: "عرض السلة", onClick: openCart },
    });
  }

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      onClick={handleAdd}
      className={className}
      aria-label={`أضيفي ${product.name} إلى السلة`}
    >
      <Plus className="size-4" aria-hidden="true" />
      {compact ? <span className="sr-only">أضيفي للسلة</span> : "أضيفي للسلة"}
    </Button>
  );
}
