"use client";

import * as React from "react";
import { usePathname } from "next/navigation";

import {
  addCartItemAction,
  clearCartAction,
  removeCartItemAction,
  updateCartItemAction,
} from "@/lib/cart/actions";
import {
  EMPTY_CART_SNAPSHOT,
  type CartActionResult,
  type CartLine,
  type CartSnapshot,
  type CartVariant,
} from "@/lib/cart/types";
import type { ProductCardData } from "@/types/domain";

export type { CartLine, CartVariant } from "@/lib/cart/types";

const PREVIEW_MAX_QUANTITY = 99;

type CartMode = "loading" | "server" | "local";

type CartContextValue = {
  lines: readonly CartLine[];
  count: number;
  subtotal: number;
  hasUnavailable: boolean;
  hasStockAdjusted: boolean;
  isLoading: boolean;
  isPending: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    product: ProductCardData,
    quantity?: number,
    variant?: CartVariant,
  ) => Promise<CartActionResult>;
  removeItem: (productId: string, variantId?: string) => Promise<CartActionResult>;
  setQuantity: (
    productId: string,
    quantity: number,
    variantId?: string,
  ) => Promise<CartActionResult>;
  clearCart: () => Promise<CartActionResult>;
};

const CartContext = React.createContext<CartContextValue | null>(null);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCartLine(value: unknown): value is CartLine {
  if (!isRecord(value) || !isRecord(value.product)) {
    return false;
  }

  const product = value.product;
  const variant = value.variant;

  if (
    typeof product.id !== "string" ||
    typeof product.name !== "string" ||
    typeof product.price !== "number" ||
    typeof value.quantity !== "number" ||
    typeof value.lineTotal !== "number" ||
    typeof value.maxQuantity !== "number" ||
    typeof value.available !== "boolean" ||
    typeof value.stockAdjusted !== "boolean"
  ) {
    return false;
  }

  if (variant === undefined) {
    return true;
  }

  return (
    isRecord(variant) &&
    typeof variant.id === "string" &&
    typeof variant.label === "string" &&
    typeof variant.priceDelta === "number"
  );
}

function isCartSnapshot(value: unknown): value is CartSnapshot {
  return (
    isRecord(value) &&
    Array.isArray(value.lines) &&
    value.lines.every(isCartLine) &&
    typeof value.count === "number" &&
    typeof value.subtotal === "number" &&
    typeof value.hasUnavailable === "boolean" &&
    typeof value.hasStockAdjusted === "boolean"
  );
}

function parseCartResponse(
  body: unknown,
): { readonly configured: boolean; readonly cart: CartSnapshot | null } | null {
  if (!isRecord(body) || typeof body.configured !== "boolean") {
    return null;
  }

  return {
    configured: body.configured,
    cart: isCartSnapshot(body.cart) ? body.cart : null,
  };
}

function snapshotFromLines(lines: readonly CartLine[]): CartSnapshot {
  let count = 0;
  let subtotal = 0;
  let hasUnavailable = false;
  let hasStockAdjusted = false;

  for (const line of lines) {
    if (line.available) {
      count += line.quantity;
      subtotal += line.lineTotal;
    } else {
      hasUnavailable = true;
    }

    if (line.stockAdjusted) {
      hasStockAdjusted = true;
    }
  }

  return { lines, count, subtotal, hasUnavailable, hasStockAdjusted };
}

function normalizePreviewQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 1;
  }

  return Math.max(1, Math.min(PREVIEW_MAX_QUANTITY, Math.floor(quantity)));
}

function buildLocalLine(
  product: ProductCardData,
  quantity: number,
  variant?: CartVariant,
): CartLine {
  const safeQuantity = normalizePreviewQuantity(quantity);
  const unitPrice = Math.max(0, product.price + (variant?.priceDelta ?? 0));
  const available = product.inStock !== false;

  return {
    product: { ...product, inStock: available },
    ...(variant ? { variant } : {}),
    quantity: safeQuantity,
    lineTotal: available ? unitPrice * safeQuantity : 0,
    maxQuantity: available ? PREVIEW_MAX_QUANTITY : 0,
    available,
    stockAdjusted: false,
  };
}

function withLocalQuantity(line: CartLine, quantity: number): CartLine {
  const safeQuantity = normalizePreviewQuantity(quantity);
  const unitPrice = Math.max(0, line.product.price + (line.variant?.priceDelta ?? 0));

  return {
    ...line,
    quantity: safeQuantity,
    lineTotal: line.available ? unitPrice * safeQuantity : 0,
  };
}

const MUTATION_IN_PROGRESS_ERROR = "جارٍ تحديث السلة. حاولي بعد لحظة.";
const CART_LOADING_ERROR = "جارٍ تحميل السلة. حاولي بعد لحظة.";
const NETWORK_ERROR_MESSAGE = "تعذّر تحديث السلة. تحققي من الاتصال وحاولي مجدداً.";

/**
 * مزوّد السلة:
 * - عند إعداد Supabase: لقطة السلة تأتي من `GET /api/cart` وتُعدَّل عبر Server Actions
 *   (سلة المستخدم عبر RLS، وسلة الزائر عبر Cookie HttpOnly خادمياً).
 * - عند غياب Supabase: تبقى سلة المعاينة في الذاكرة كما هي دون أي اتصال شبكي.
 */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mode, setMode] = React.useState<CartMode>("loading");
  const [snapshot, setSnapshot] = React.useState<CartSnapshot>(EMPTY_CART_SNAPSHOT);
  const [isPending, setIsPending] = React.useState(false);
  const [isOpen, setIsOpen] = React.useState(false);

  const modeRef = React.useRef<CartMode>("loading");
  const snapshotRef = React.useRef<CartSnapshot>(EMPTY_CART_SNAPSHOT);
  const pendingRef = React.useRef(false);
  const mutationVersionRef = React.useRef(0);

  const setCartSnapshot = React.useCallback((next: CartSnapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadCart() {
      const startedVersion = mutationVersionRef.current;

      try {
        const response = await fetch("/api/cart", {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
          signal: controller.signal,
        });
        const body: unknown = await response.json().catch(() => null);

        if (!active) {
          return;
        }

        const parsed = parseCartResponse(body);

        if (!parsed) {
          if (modeRef.current === "loading") {
            modeRef.current = "local";
            setMode("local");
          }
          return;
        }

        if (!parsed.configured) {
          if (modeRef.current !== "local") {
            modeRef.current = "local";
            setMode("local");
            setCartSnapshot(EMPTY_CART_SNAPSHOT);
          }
          return;
        }

        if (modeRef.current !== "server") {
          modeRef.current = "server";
          setMode("server");
        }

        if (response.ok && parsed.cart && mutationVersionRef.current === startedVersion) {
          setCartSnapshot(parsed.cart);
        }
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === "AbortError")) {
          return;
        }

        if (modeRef.current === "loading") {
          modeRef.current = "local";
          setMode("local");
        }
      }
    }

    void loadCart();

    return () => {
      active = false;
      controller.abort();
    };
  }, [pathname, setCartSnapshot]);

  const runServerMutation = React.useCallback(
    async (action: () => Promise<CartActionResult>): Promise<CartActionResult> => {
      if (pendingRef.current) {
        return { ok: false, code: "invalid_input", error: MUTATION_IN_PROGRESS_ERROR };
      }

      pendingRef.current = true;
      mutationVersionRef.current += 1;
      setIsPending(true);

      try {
        const result = await action();

        if (result.ok) {
          setCartSnapshot(result.cart);
        }

        return result;
      } catch {
        return { ok: false, code: "database", error: NETWORK_ERROR_MESSAGE };
      } finally {
        pendingRef.current = false;
        setIsPending(false);
      }
    },
    [setCartSnapshot],
  );

  const addItem = React.useCallback(
    async (
      product: ProductCardData,
      quantity = 1,
      variant?: CartVariant,
    ): Promise<CartActionResult> => {
      if (modeRef.current === "loading") {
        return { ok: false, code: "database", error: CART_LOADING_ERROR };
      }

      if (modeRef.current === "local") {
        mutationVersionRef.current += 1;
        const currentLines = snapshotRef.current.lines;
        const existing = currentLines.find(
          (line) => line.product.id === product.id && line.variant?.id === variant?.id,
        );
        const safeQuantity = normalizePreviewQuantity(quantity);
        const nextLines = existing
          ? currentLines.map((line) =>
              line === existing ? withLocalQuantity(line, existing.quantity + safeQuantity) : line,
            )
          : [...currentLines, buildLocalLine(product, safeQuantity, variant)];
        const next = snapshotFromLines(nextLines);
        setCartSnapshot(next);
        return { ok: true, cart: next };
      }

      return runServerMutation(() =>
        addCartItemAction({
          productId: product.id,
          variantId: variant?.id ?? null,
          quantity,
        }),
      );
    },
    [runServerMutation, setCartSnapshot],
  );

  const setQuantity = React.useCallback(
    async (productId: string, quantity: number, variantId?: string): Promise<CartActionResult> => {
      if (modeRef.current === "loading") {
        return { ok: false, code: "database", error: CART_LOADING_ERROR };
      }

      if (modeRef.current === "local") {
        mutationVersionRef.current += 1;
        const nextLines = snapshotRef.current.lines.map((line) =>
          line.product.id === productId && line.variant?.id === variantId
            ? withLocalQuantity(line, quantity)
            : line,
        );
        const next = snapshotFromLines(nextLines);
        setCartSnapshot(next);
        return { ok: true, cart: next };
      }

      return runServerMutation(() =>
        updateCartItemAction({
          productId,
          variantId: variantId ?? null,
          quantity,
        }),
      );
    },
    [runServerMutation, setCartSnapshot],
  );

  const removeItem = React.useCallback(
    async (productId: string, variantId?: string): Promise<CartActionResult> => {
      if (modeRef.current === "loading") {
        return { ok: false, code: "database", error: CART_LOADING_ERROR };
      }

      if (modeRef.current === "local") {
        mutationVersionRef.current += 1;
        const nextLines = snapshotRef.current.lines.filter(
          (line) => !(line.product.id === productId && line.variant?.id === variantId),
        );
        const next = snapshotFromLines(nextLines);
        setCartSnapshot(next);
        return { ok: true, cart: next };
      }

      return runServerMutation(() =>
        removeCartItemAction({ productId, variantId: variantId ?? null }),
      );
    },
    [runServerMutation, setCartSnapshot],
  );

  const clearCart = React.useCallback(async (): Promise<CartActionResult> => {
    if (modeRef.current === "loading") {
      return { ok: false, code: "database", error: CART_LOADING_ERROR };
    }

    if (modeRef.current === "local") {
      mutationVersionRef.current += 1;
      setCartSnapshot(EMPTY_CART_SNAPSHOT);
      return { ok: true, cart: EMPTY_CART_SNAPSHOT };
    }

    return runServerMutation(() => clearCartAction());
  }, [runServerMutation, setCartSnapshot]);

  const openCart = React.useCallback(() => setIsOpen(true), []);
  const closeCart = React.useCallback(() => setIsOpen(false), []);

  const value = React.useMemo<CartContextValue>(
    () => ({
      lines: snapshot.lines,
      count: snapshot.count,
      subtotal: snapshot.subtotal,
      hasUnavailable: snapshot.hasUnavailable,
      hasStockAdjusted: snapshot.hasStockAdjusted,
      isLoading: mode === "loading",
      isPending,
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      setQuantity,
      clearCart,
    }),
    [
      snapshot,
      mode,
      isPending,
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
