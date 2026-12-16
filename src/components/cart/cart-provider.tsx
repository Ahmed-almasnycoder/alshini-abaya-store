"use client";

import * as React from "react";

import type { ProductCardData } from "@/types/domain";

export type CartVariant = {
  id: string;
  label: string;
  priceDelta?: number;
};

export type CartLine = {
  product: ProductCardData;
  quantity: number;
  variant?: CartVariant;
};

type CartContextValue = {
  lines: readonly CartLine[];
  count: number;
  subtotal: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: ProductCardData, quantity?: number, variant?: CartVariant) => void;
  removeItem: (productId: string, variantId?: string) => void;
  setQuantity: (productId: string, quantity: number, variantId?: string) => void;
  clearCart: () => void;
};

const CartContext = React.createContext<CartContextValue | null>(null);

/**
 * سلة العرض التجريبي للمرحلة 1 — حالة في الذاكرة فقط.
 * ستُستبدل بسلة Supabase/Zustand مع تحقق السيرفر في المرحلة 4.
 */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = React.useState<CartLine[]>([]);
  const [isOpen, setIsOpen] = React.useState(false);

  const addItem = React.useCallback(
    (product: ProductCardData, quantity = 1, variant?: CartVariant) => {
      setLines((current) => {
        const existing = current.find(
          (line) => line.product.id === product.id && line.variant?.id === variant?.id,
        );

        if (existing) {
          return current.map((line) =>
            line.product.id === product.id && line.variant?.id === variant?.id
              ? { ...line, quantity: line.quantity + quantity }
              : line,
          );
        }

        return [...current, { product, quantity, variant }];
      });
    },
    [],
  );

  const removeItem = React.useCallback((productId: string, variantId?: string) => {
    setLines((current) =>
      current.filter((line) => !(line.product.id === productId && line.variant?.id === variantId)),
    );
  }, []);

  const setQuantity = React.useCallback(
    (productId: string, quantity: number, variantId?: string) => {
      setLines((current) =>
        current.map((line) =>
          line.product.id === productId && line.variant?.id === variantId
            ? { ...line, quantity: Math.max(1, quantity) }
            : line,
        ),
      );
    },
    [],
  );

  const clearCart = React.useCallback(() => setLines([]), []);
  const openCart = React.useCallback(() => setIsOpen(true), []);
  const closeCart = React.useCallback(() => setIsOpen(false), []);

  const count = lines.reduce((total, line) => total + line.quantity, 0);
  const subtotal = lines.reduce(
    (total, line) => total + (line.product.price + (line.variant?.priceDelta ?? 0)) * line.quantity,
    0,
  );

  const value = React.useMemo<CartContextValue>(
    () => ({
      lines,
      count,
      subtotal,
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
    }),
    [
      lines,
      count,
      subtotal,
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = React.useContext(CartContext);

  if (!context) {
    throw new Error("useCart يجب أن يُستخدم داخل CartProvider");
  }

  return context;
}
