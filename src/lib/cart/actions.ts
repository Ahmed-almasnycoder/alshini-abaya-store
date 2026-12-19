"use server";

import { publicEnv } from "@/lib/env";
import { logServerError } from "@/lib/supabase/errors";
import { getCurrentUser } from "@/lib/supabase/server";
import {
  CartError,
  addCartItem,
  clearCart,
  removeCartItem,
  setCartItemQuantity,
  type CartActor,
} from "./queries";
import { readGuestCartTokenHash, setGuestCartCookie } from "./cookies";
import {
  EMPTY_CART_SNAPSHOT,
  type AddCartItemPayload,
  type CartActionFailure,
  type CartActionResult,
  type CartActionSuccess,
  type CartSnapshot,
  type RemoveCartItemPayload,
  type UpdateCartItemPayload,
} from "./types";
import {
  generateGuestCartToken,
  hashGuestCartToken,
  parseCartItemRef,
  parseCartQuantity,
} from "./validation";

const UNCONFIGURED_MESSAGE = "خدمة السلة غير مهيأة بعد. حاولي لاحقاً.";
const INVALID_QUANTITY_MESSAGE = "الكمية يجب أن تكون عدداً صحيحاً بين 1 و 99.";
const GENERIC_ERROR_MESSAGE = "تعذّر تحديث السلة. حاولي مجدداً بعد قليل.";
const STOCK_ADJUSTED_MESSAGE = "تم تعديل الكمية حسب المخزون المتاح.";

type ResolvedActor =
  | {
      readonly ok: true;
      readonly actor: CartActor | null;
      readonly newGuestToken?: string;
    }
  | { readonly ok: false; readonly result: CartActionFailure };

function readField(input: unknown, key: string): unknown {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return undefined;
  }

  return (input as Record<string, unknown>)[key];
}

function failure(code: NonNullable<CartActionFailure["code"]>, error: string): CartActionFailure {
  return { ok: false, code, error };
}

function successResult(snapshot: CartSnapshot, adjusted: boolean): CartActionSuccess {
  return adjusted
    ? { ok: true, cart: snapshot, notice: STOCK_ADJUSTED_MESSAGE }
    : { ok: true, cart: snapshot };
}

function errorResult(error: unknown, context: string): CartActionFailure {
  if (error instanceof CartError) {
    return failure(error.code, error.message);
  }

  logServerError(context, error);
  return failure("database", GENERIC_ERROR_MESSAGE);
}

/**
 * تحديد صاحب السلة من الجلسة الموثّقة أو Cookie الزائر:
 * - المستخدم المسجّل له الأولوية دائماً (لا تُستخدم سلة الزائر أثناء وجود جلسة).
 * - الزائر يحتاج رمز Cookie صالحاً؛ عند الإضافة الأولى يُولَّد رمز جديد.
 */
async function resolveActorForAction(options: {
  createGuestToken: boolean;
}): Promise<ResolvedActor> {
  if (!publicEnv.supabase) {
    return { ok: false, result: failure("unconfigured", UNCONFIGURED_MESSAGE) };
  }

  const user = await getCurrentUser();

  if (user) {
    return { ok: true, actor: { kind: "user", userId: user.id } };
  }

  const existingHash = await readGuestCartTokenHash();

  if (existingHash) {
    return { ok: true, actor: { kind: "guest", guestTokenHash: existingHash } };
  }

  if (!options.createGuestToken) {
    return { ok: true, actor: null };
  }

  const token = generateGuestCartToken();

  return {
    ok: true,
    actor: { kind: "guest", guestTokenHash: hashGuestCartToken(token) },
    newGuestToken: token,
  };
}

export async function addCartItemAction(input: AddCartItemPayload): Promise<CartActionResult> {
  try {
    const ref = parseCartItemRef({
      productId: readField(input, "productId"),
      variantId: readField(input, "variantId"),
    });

    if (!ref.ok) {
      return failure("invalid_input", ref.error);
    }

    const rawQuantity = readField(input, "quantity");
    const quantity = rawQuantity === undefined ? 1 : parseCartQuantity(rawQuantity);

    if (quantity === null) {
      return failure("invalid_input", INVALID_QUANTITY_MESSAGE);
    }

    const resolved = await resolveActorForAction({ createGuestToken: true });

    if (!resolved.ok) {
      return resolved.result;
    }

    if (!resolved.actor) {
      return failure("invalid_input", "تعذّر تحديد هوية السلة.");
    }

    const outcome = await addCartItem(resolved.actor, {
      productId: ref.productId,
      variantId: ref.variantId,
      quantity,
    });

    if (resolved.newGuestToken) {
      await setGuestCartCookie(resolved.newGuestToken);
    }

    return successResult(outcome.snapshot, outcome.adjusted);
  } catch (error) {
    return errorResult(error, "cart:action-add");
  }
}

export async function updateCartItemAction(
  input: UpdateCartItemPayload,
): Promise<CartActionResult> {
  try {
    const ref = parseCartItemRef({
      productId: readField(input, "productId"),
      variantId: readField(input, "variantId"),
    });

    if (!ref.ok) {
      return failure("invalid_input", ref.error);
    }

    const quantity = parseCartQuantity(readField(input, "quantity"));

    if (quantity === null) {
      return failure("invalid_input", INVALID_QUANTITY_MESSAGE);
    }

    const resolved = await resolveActorForAction({ createGuestToken: false });

    if (!resolved.ok) {
      return resolved.result;
    }

    if (!resolved.actor) {
      return { ok: true, cart: EMPTY_CART_SNAPSHOT };
    }

    const outcome = await setCartItemQuantity(resolved.actor, {
      productId: ref.productId,
      variantId: ref.variantId,
      quantity,
    });

    return successResult(outcome.snapshot, outcome.adjusted);
  } catch (error) {
    return errorResult(error, "cart:action-update");
  }
}

export async function removeCartItemAction(
  input: RemoveCartItemPayload,
): Promise<CartActionResult> {
  try {
    const ref = parseCartItemRef({
      productId: readField(input, "productId"),
      variantId: readField(input, "variantId"),
    });

    if (!ref.ok) {
      return failure("invalid_input", ref.error);
    }

    const resolved = await resolveActorForAction({ createGuestToken: false });

    if (!resolved.ok) {
      return resolved.result;
    }

    if (!resolved.actor) {
      return { ok: true, cart: EMPTY_CART_SNAPSHOT };
    }

    const outcome = await removeCartItem(resolved.actor, {
      productId: ref.productId,
      variantId: ref.variantId,
    });

    return successResult(outcome.snapshot, outcome.adjusted);
  } catch (error) {
    return errorResult(error, "cart:action-remove");
  }
}

export async function clearCartAction(): Promise<CartActionResult> {
  try {
    const resolved = await resolveActorForAction({ createGuestToken: false });

    if (!resolved.ok) {
      return resolved.result;
    }

    if (!resolved.actor) {
      return { ok: true, cart: EMPTY_CART_SNAPSHOT };
    }

    const outcome = await clearCart(resolved.actor);

    return successResult(outcome.snapshot, outcome.adjusted);
  } catch (error) {
    return errorResult(error, "cart:action-clear");
  }
}
