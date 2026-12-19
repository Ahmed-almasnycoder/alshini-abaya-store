import type { ProductCardData } from "@/types/domain";

/** خيار المنتج داخل سطر السلة — بيانات العرض فقط. */
export type CartVariant = {
  readonly id: string;
  readonly label: string;
  readonly priceDelta: number;
};

/** سطر سلة محسوب من الخادم — لا يعتمد على أي سعر أو كمية مرسلة من العميل. */
export type CartLine = {
  readonly product: ProductCardData;
  readonly variant?: CartVariant;
  /** الكمية المعروضة بعد حصرها في المخزون المتاح (إن كان المنتج متاحاً). */
  readonly quantity: number;
  readonly lineTotal: number;
  readonly maxQuantity: number;
  readonly available: boolean;
  /** صحيح عندما تكون الكمية المخزّنة أكبر من المخزون الحالي فتُعرض محصورة. */
  readonly stockAdjusted: boolean;
};

/** لقطة السلة التي يعاد إرسالها للعميل — بلا معرفات داخلية أو رموز زائر. */
export type CartSnapshot = {
  readonly lines: readonly CartLine[];
  readonly count: number;
  readonly subtotal: number;
  readonly hasUnavailable: boolean;
  readonly hasStockAdjusted: boolean;
};

export const EMPTY_CART_SNAPSHOT: CartSnapshot = {
  lines: [],
  count: 0,
  subtotal: 0,
  hasUnavailable: false,
  hasStockAdjusted: false,
};

export type AddCartItemPayload = {
  readonly productId: string;
  readonly variantId?: string | null;
  readonly quantity?: number;
};

export type UpdateCartItemPayload = {
  readonly productId: string;
  readonly variantId?: string | null;
  readonly quantity: number;
};

export type RemoveCartItemPayload = {
  readonly productId: string;
  readonly variantId?: string | null;
};

export type CartActionSuccess = {
  readonly ok: true;
  readonly cart: CartSnapshot;
  readonly notice?: string;
};

export type CartActionFailure = {
  readonly ok: false;
  readonly error: string;
  readonly code?:
    "unconfigured" | "unauthenticated" | "invalid_input" | "not_found" | "unavailable" | "database";
};

export type CartActionResult = CartActionSuccess | CartActionFailure;
