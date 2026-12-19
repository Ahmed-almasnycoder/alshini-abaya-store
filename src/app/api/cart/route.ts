import { connection, NextResponse } from "next/server";

import { readGuestCartTokenHash } from "@/lib/cart/cookies";
import { CartError, fetchCart } from "@/lib/cart/queries";
import { EMPTY_CART_SNAPSHOT, type CartSnapshot } from "@/lib/cart/types";
import { publicEnv } from "@/lib/env";
import { logServerError } from "@/lib/supabase/errors";
import { getCurrentUser } from "@/lib/supabase/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store",
} as const;

type CartResponseBody = {
  readonly configured: boolean;
  readonly cart: CartSnapshot;
  readonly error?: string;
};

function jsonResponse(body: CartResponseBody, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE_HEADERS });
}

/**
 * قراءة السلة الحالية للعميل:
 * - مسجّل الدخول: عميل السيرفر مع RLS.
 * - زائر: بصمة Cookie الزائر عبر Admin Client خادمياً.
 * - بلا إعداد Supabase: configured=false لتبقى معاينة المتصفح عاملة.
 * لا يُعاد أي رمز زائر أو بصمة أو معرّف داخلي في الاستجابة.
 */
export async function GET() {
  await connection();

  if (!publicEnv.supabase) {
    return jsonResponse({ configured: false, cart: EMPTY_CART_SNAPSHOT });
  }

  try {
    const user = await getCurrentUser();

    if (user) {
      const cart = await fetchCart({ kind: "user", userId: user.id });
      return jsonResponse({ configured: true, cart });
    }

    const guestTokenHash = await readGuestCartTokenHash();

    if (!guestTokenHash) {
      return jsonResponse({ configured: true, cart: EMPTY_CART_SNAPSHOT });
    }

    const cart = await fetchCart({ kind: "guest", guestTokenHash });
    return jsonResponse({ configured: true, cart });
  } catch (error) {
    if (error instanceof CartError && error.code === "unconfigured") {
      return jsonResponse({ configured: false, cart: EMPTY_CART_SNAPSHOT });
    }

    logServerError("cart:route-get", error);
    return jsonResponse(
      { configured: true, cart: EMPTY_CART_SNAPSHOT, error: "CART_UNAVAILABLE" },
      503,
    );
  }
}
