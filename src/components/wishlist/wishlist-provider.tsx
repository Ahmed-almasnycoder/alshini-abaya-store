"use client";

import * as React from "react";

import type { ProductCardData } from "@/types/domain";

type WishlistContextValue = {
  items: readonly ProductCardData[];
  count: number;
  isSaved: (productId: string) => boolean;
  toggle: (product: ProductCardData) => void;
  remove: (productId: string) => void;
  isOpen: boolean;
  openWishlist: () => void;
  closeWishlist: () => void;
};

const WishlistContext = React.createContext<WishlistContextValue | null>(null);

/**
 * مفضلة العرض التجريبي للمرحلة 1 — حالة في الذاكرة فقط.
 * ستُربط بحساب العميلة في قاعدة البيانات لاحقاً.
 */
export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ProductCardData[]>([]);
  const [isOpen, setIsOpen] = React.useState(false);

  const isSaved = React.useCallback(
    (productId: string) => items.some((item) => item.id === productId),
    [items],
  );

  const toggle = React.useCallback((product: ProductCardData) => {
    setItems((current) =>
      current.some((item) => item.id === product.id)
        ? current.filter((item) => item.id !== product.id)
        : [...current, product],
    );
  }, []);

  const remove = React.useCallback((productId: string) => {
    setItems((current) => current.filter((item) => item.id !== productId));
  }, []);

  const openWishlist = React.useCallback(() => setIsOpen(true), []);
  const closeWishlist = React.useCallback(() => setIsOpen(false), []);

  const value = React.useMemo<WishlistContextValue>(
    () => ({
      items,
      count: items.length,
      isSaved,
      toggle,
      remove,
      isOpen,
      openWishlist,
      closeWishlist,
    }),
    [items, isSaved, toggle, remove, isOpen, openWishlist, closeWishlist],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = React.useContext(WishlistContext);

  if (!context) {
    throw new Error("useWishlist يجب أن يُستخدم داخل WishlistProvider");
  }

  return context;
}
