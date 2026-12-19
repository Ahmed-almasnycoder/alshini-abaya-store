import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import { mapProductRow } from "@/lib/catalog/mapper";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { logServerError } from "@/lib/supabase/errors";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type {
  CartItemRow,
  CategoryRow,
  Database,
  Json,
  ProductImageRow,
  ProductRow,
  ProductVariantRow,
} from "@/types/database";
import type { ProductCardData } from "@/types/domain";
import { EMPTY_CART_SNAPSHOT, type CartLine, type CartSnapshot, type CartVariant } from "./types";
import {
  MAX_CART_QUANTITY,
  buildVariantLabel,
  clampCartQuantity,
  isValidGuestTokenHash,
  isValidUuid,
  parseCartItemRef,
  parseCartQuantity,
} from "./validation";

type CartDbClient = SupabaseClient<Database>;

export type CartErrorCode =
  "unconfigured" | "invalid_input" | "not_found" | "unavailable" | "database";

export class CartError extends Error {
  readonly code: CartErrorCode;

  constructor(code: CartErrorCode, message: string) {
    super(message);
    this.name = "CartError";
    this.code = code;
  }
}

/**
 * هوية صاحب السلة:
 * - المستخدم: معرّف UUID من جلسة Supabase موثّقة، والقراءة/الكتابة عبر عميل السيرفر مع RLS.
 * - الزائر: بصمة SHA-256 فقط لرمز Cookie، والقراءة/الكتابة عبر Admin Client خادمياً حصراً.
 */
export type CartActor =
  | { readonly kind: "user"; readonly userId: string }
  | { readonly kind: "guest"; readonly guestTokenHash: string };

export type CartItemInput = {
  readonly productId: string;
  readonly variantId: string | null;
  readonly quantity: number;
};

export type CartItemRefInput = {
  readonly productId: string;
  readonly variantId: string | null;
};

export type CartMutationOutcome = {
  readonly snapshot: CartSnapshot;
  /** صحيح عندما حُصرت الكمية المطلوبة حسب المخزون أو سقف السلة (99). */
  readonly adjusted: boolean;
};

export type MergeGuestCartResult = {
  readonly mergedCount: number;
  readonly cappedCount: number;
  readonly skippedCount: number;
  readonly userCartId: string | null;
};

type CartAccess =
  | { readonly kind: "user"; readonly userId: string; readonly db: CartDbClient }
  | { readonly kind: "guest"; readonly guestTokenHash: string; readonly db: CartDbClient };

type ProductRowWithCategory = ProductRow & {
  categories: Pick<CategoryRow, "department" | "name" | "slug"> | null;
};

type CartItemQuantityRow = Pick<CartItemRow, "product_id" | "variant_id" | "quantity">;

type ExistingCartItem = Pick<CartItemRow, "id" | "quantity">;

const CART_PRODUCT_SELECT =
  "id, category_id, slug, name, subtitle, description, price, compare_at_price, rating, reviews_count, badge, stock_quantity, sku, is_featured, is_published, is_active, published_at, created_at, updated_at, categories(department, name, slug)";

const PRODUCT_IMAGES_SELECT =
  "id, product_id, storage_path, alt_text, sort_order, is_primary, created_at";
const PRODUCT_VARIANTS_SELECT =
  "id, product_id, size, color_name, color_hex, sku, price_delta, stock_quantity, is_active, created_at, updated_at";

const UNCONFIGURED_MESSAGE = "خدمة السلة غير مهيأة بعد. حاولي لاحقاً.";
const DATABASE_ERROR_MESSAGE = "تعذّر تحديث السلة. حاولي مجدداً بعد قليل.";
const INVALID_VARIANT_MESSAGE = "خيار المنتج غير صالح.";
const INVALID_QUANTITY_MESSAGE = "الكمية يجب أن تكون عدداً صحيحاً بين 1 و 99.";
const INVALID_GUEST_TOKEN_MESSAGE = "رمز سلة الزائر غير صالح.";
const PRODUCT_UNAVAILABLE_MESSAGE = "هذا المنتج غير متوفر للبيع حالياً.";
const VARIANT_UNAVAILABLE_MESSAGE = "الخيار المحدد غير متاح حالياً.";
const VARIANT_REQUIRED_MESSAGE = "يرجى اختيار المقاس أو اللون قبل الإضافة إلى السلة.";
const QUANTITY_UNAVAILABLE_MESSAGE = "الكمية المطلوبة غير متوفرة حالياً.";
const ITEM_NOT_FOUND_MESSAGE = "لم يعد هذا المنتج موجوداً في السلة.";

function databaseError(context: string, error: unknown): CartError {
  logServerError(context, error);
  return new CartError("database", DATABASE_ERROR_MESSAGE);
}

function translateWriteError(
  context: string,
  error: { code?: string; message?: string },
): CartError {
  logServerError(context, error);

  if (error.code === "P0001" || error.code === "23503" || error.code === "23514") {
    return new CartError("unavailable", "لم يعد المنتج أو الخيار متاحاً بهذه الكمية.");
  }

  return new CartError("database", DATABASE_ERROR_MESSAGE);
}

function unavailableProductStub(productId: string): ProductCardData {
  return {
    id: productId,
    slug: "",
    name: "منتج غير متاح حالياً",
    subtitle: "لم يعد هذا المنتج متوفراً للعرض",
    category: "abayas",
    price: 0,
    rating: 0,
    reviews: 0,
    inStock: false,
    art: "abaya",
    tone: "sand",
  };
}

async function resolveActorAccess(actor: CartActor): Promise<CartAccess> {
  if (actor.kind === "user") {
    if (!isValidUuid(actor.userId)) {
      throw new CartError("invalid_input", "جلسة المستخدم غير صالحة.");
    }

    const db = await getSupabaseServerClient();

    if (!db) {
      throw new CartError("unconfigured", UNCONFIGURED_MESSAGE);
    }

    return { kind: "user", userId: actor.userId, db };
  }

  if (!isValidGuestTokenHash(actor.guestTokenHash)) {
    throw new CartError("invalid_input", INVALID_GUEST_TOKEN_MESSAGE);
  }

  let db: CartDbClient;

  try {
    db = getSupabaseAdminClient();
  } catch (error) {
    logServerError("cart:admin-client", error);
    throw new CartError("unconfigured", UNCONFIGURED_MESSAGE);
  }

  return { kind: "guest", guestTokenHash: actor.guestTokenHash, db };
}

async function findCartId(access: CartAccess): Promise<string | null> {
  let query = access.db.from("carts").select("id");

  query =
    access.kind === "user"
      ? query.eq("user_id", access.userId)
      : query.eq("guest_token_hash", access.guestTokenHash).is("user_id", null);

  const { data, error } = await query.maybeSingle();

  if (error) {
    throw databaseError("cart:find-cart", error);
  }

  return data?.id ?? null;
}

async function ensureCartId(access: CartAccess): Promise<string> {
  const existing = await findCartId(access);

  if (existing) {
    return existing;
  }

  const result =
    access.kind === "user"
      ? await access.db.from("carts").insert({ user_id: access.userId }).select("id").single()
      : await access.db
          .from("carts")
          .insert({ guest_token_hash: access.guestTokenHash })
          .select("id")
          .single();

  if (!result.error && result.data) {
    return result.data.id;
  }

  if (result.error?.code === "23505") {
    const raced = await findCartId(access);

    if (raced) {
      return raced;
    }
  }

  throw databaseError("cart:create", result.error);
}

async function resolveSellableUnit(
  db: CartDbClient,
  productId: string,
  variantId: string | null,
): Promise<{ maxQuantity: number }> {
  const { data: productData, error: productError } = await db
    .from("products")
    .select(CART_PRODUCT_SELECT)
    .eq("id", productId)
    .maybeSingle();

  if (productError) {
    throw databaseError("cart:product", productError);
  }

  const product = productData as unknown as ProductRowWithCategory | null;

  if (!product || !product.is_published || !product.is_active) {
    throw new CartError("unavailable", PRODUCT_UNAVAILABLE_MESSAGE);
  }

  const { data: variantData, error: variantError } = await db
    .from("product_variants")
    .select(PRODUCT_VARIANTS_SELECT)
    .eq("product_id", productId);

  if (variantError) {
    throw databaseError("cart:variants", variantError);
  }

  const activeVariants = ((variantData ?? []) as ProductVariantRow[]).filter(
    (variant) => variant.is_active,
  );

  let available = product.stock_quantity;

  if (variantId) {
    const variant = activeVariants.find((candidate) => candidate.id === variantId);

    if (!variant) {
      throw new CartError("unavailable", VARIANT_UNAVAILABLE_MESSAGE);
    }

    available = variant.stock_quantity;
  } else if (activeVariants.length > 0) {
    throw new CartError("invalid_input", VARIANT_REQUIRED_MESSAGE);
  }

  if (!Number.isFinite(available) || available <= 0) {
    throw new CartError("unavailable", QUANTITY_UNAVAILABLE_MESSAGE);
  }

  return { maxQuantity: clampCartQuantity(MAX_CART_QUANTITY, available) };
}

async function findCartItem(
  db: CartDbClient,
  cartId: string,
  productId: string,
  variantId: string | null,
): Promise<ExistingCartItem | null> {
  let query = db
    .from("cart_items")
    .select("id, quantity")
    .eq("cart_id", cartId)
    .eq("product_id", productId);

  query = variantId ? query.eq("variant_id", variantId) : query.is("variant_id", null);

  const { data, error } = await query.maybeSingle();

  if (error) {
    throw databaseError("cart:find-item", error);
  }

  return (data as ExistingCartItem | null) ?? null;
}

function buildCartLine(
  item: CartItemQuantityRow,
  productRow: ProductRowWithCategory | undefined,
  media: {
    readonly images: readonly ProductImageRow[];
    readonly allVariants: readonly ProductVariantRow[];
  },
): CartLine {
  const activeVariants = media.allVariants.filter((variant) => variant.is_active);
  const productSellable = Boolean(productRow && productRow.is_published && productRow.is_active);

  let selectedVariant: ProductVariantRow | undefined;
  let variantUnavailable = false;

  if (item.variant_id) {
    selectedVariant = activeVariants.find((variant) => variant.id === item.variant_id);

    if (!selectedVariant) {
      variantUnavailable = true;
    }
  } else if (activeVariants.length > 0) {
    variantUnavailable = true;
  }

  const availableStock = item.variant_id
    ? (selectedVariant?.stock_quantity ?? 0)
    : (productRow?.stock_quantity ?? 0);
  const available = productSellable && !variantUnavailable && availableStock > 0;
  const maxQuantity = available ? clampCartQuantity(MAX_CART_QUANTITY, availableStock) : 0;
  const quantity = available
    ? Math.max(1, clampCartQuantity(item.quantity, availableStock))
    : item.quantity;
  const stockAdjusted = available && quantity !== item.quantity;

  const product: ProductCardData = productRow
    ? {
        ...mapProductRow(productRow, {
          images: media.images,
          variants: activeVariants,
        }),
        inStock: available,
      }
    : unavailableProductStub(item.product_id);

  let variant: CartVariant | undefined;

  if (item.variant_id) {
    const variantRow = media.allVariants.find((candidate) => candidate.id === item.variant_id);
    const label = variantRow ? buildVariantLabel(variantRow.size, variantRow.color_name) : "";

    variant = {
      id: item.variant_id,
      label: variantRow ? label || "خيار المنتج" : "خيار غير متاح",
      priceDelta: variantRow?.price_delta ?? 0,
    };
  }

  const unitPrice = Math.max(0, product.price + (variant?.priceDelta ?? 0));
  const lineTotal = available ? unitPrice * quantity : 0;

  return {
    product,
    ...(variant ? { variant } : {}),
    quantity,
    lineTotal,
    maxQuantity,
    available,
    stockAdjusted,
  };
}

async function loadSnapshotForCart(
  access: CartAccess,
  cartId: string | null,
): Promise<CartSnapshot> {
  if (!cartId) {
    return EMPTY_CART_SNAPSHOT;
  }

  const db = access.db;
  const { data: itemData, error: itemsError } = await db
    .from("cart_items")
    .select("product_id, variant_id, quantity")
    .eq("cart_id", cartId)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true });

  if (itemsError) {
    throw databaseError("cart:items", itemsError);
  }

  const items = (itemData ?? []) as CartItemQuantityRow[];

  if (items.length === 0) {
    return EMPTY_CART_SNAPSHOT;
  }

  const productIds = [...new Set(items.map((item) => item.product_id))];

  const [productsResult, imagesResult, variantsResult] = await Promise.all([
    db.from("products").select(CART_PRODUCT_SELECT).in("id", productIds),
    db
      .from("product_images")
      .select(PRODUCT_IMAGES_SELECT)
      .in("product_id", productIds)
      .order("sort_order", { ascending: true }),
    db.from("product_variants").select(PRODUCT_VARIANTS_SELECT).in("product_id", productIds),
  ]);

  if (productsResult.error) {
    throw databaseError("cart:snapshot-products", productsResult.error);
  }

  if (imagesResult.error) {
    throw databaseError("cart:snapshot-images", imagesResult.error);
  }

  if (variantsResult.error) {
    throw databaseError("cart:snapshot-variants", variantsResult.error);
  }

  const productMap = new Map<string, ProductRowWithCategory>();

  for (const row of (productsResult.data ?? []) as unknown as ProductRowWithCategory[]) {
    productMap.set(row.id, row);
  }

  const imagesMap = new Map<string, ProductImageRow[]>();

  for (const image of (imagesResult.data ?? []) as ProductImageRow[]) {
    const list = imagesMap.get(image.product_id) ?? [];
    list.push(image);
    imagesMap.set(image.product_id, list);
  }

  const variantsMap = new Map<string, ProductVariantRow[]>();

  for (const variant of (variantsResult.data ?? []) as ProductVariantRow[]) {
    const list = variantsMap.get(variant.product_id) ?? [];
    list.push(variant);
    variantsMap.set(variant.product_id, list);
  }

  const lines = items.map((item) =>
    buildCartLine(item, productMap.get(item.product_id), {
      images: imagesMap.get(item.product_id) ?? [],
      allVariants: variantsMap.get(item.product_id) ?? [],
    }),
  );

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

  return {
    lines,
    count,
    subtotal,
    hasUnavailable,
    hasStockAdjusted,
  };
}

function parseItemRef(input: CartItemRefInput): {
  readonly productId: string;
  readonly variantId: string | null;
} {
  const parsed = parseCartItemRef({
    productId: input.productId,
    variantId: input.variantId,
  });

  if (!parsed.ok) {
    throw new CartError("invalid_input", parsed.error || INVALID_VARIANT_MESSAGE);
  }

  return { productId: parsed.productId, variantId: parsed.variantId };
}

function parseQuantity(quantity: unknown): number {
  const parsed = parseCartQuantity(quantity);

  if (parsed === null) {
    throw new CartError("invalid_input", INVALID_QUANTITY_MESSAGE);
  }

  return parsed;
}

/** قراءة سلة الصاحب المحدد (مستخدم عبر RLS أو زائر عبر Admin Client). */
export async function fetchCart(actor: CartActor): Promise<CartSnapshot> {
  const access = await resolveActorAccess(actor);
  const cartId = await findCartId(access);

  return loadSnapshotForCart(access, cartId);
}

/**
 * إضافة منتج/خيار إلى السلة مع حصر الكمية في المخزون المتاح وسقف 99.
 * لا يُقبل أي سعر أو كمية مخزّنة من العميل خارج التحقق هنا وفي قيود القاعدة.
 */
export async function addCartItem(
  actor: CartActor,
  input: CartItemInput,
): Promise<CartMutationOutcome> {
  const ref = parseItemRef(input);
  const quantity = parseQuantity(input.quantity);
  const access = await resolveActorAccess(actor);
  const unit = await resolveSellableUnit(access.db, ref.productId, ref.variantId);
  const cartId = await ensureCartId(access);
  const db = access.db;
  const existing = await findCartItem(db, cartId, ref.productId, ref.variantId);
  let adjusted = false;

  if (existing) {
    const desired = existing.quantity + quantity;
    const nextQuantity = clampCartQuantity(desired, unit.maxQuantity);
    adjusted = nextQuantity < desired;

    const { error } = await db
      .from("cart_items")
      .update({ quantity: nextQuantity })
      .eq("id", existing.id)
      .eq("cart_id", cartId);

    if (error) {
      throw translateWriteError("cart:add-update", error);
    }
  } else {
    const nextQuantity = clampCartQuantity(quantity, unit.maxQuantity);
    adjusted = nextQuantity < quantity;

    const { error } = await db.from("cart_items").insert({
      cart_id: cartId,
      product_id: ref.productId,
      variant_id: ref.variantId,
      quantity: nextQuantity,
    });

    if (error?.code === "23505") {
      const raced = await findCartItem(db, cartId, ref.productId, ref.variantId);

      if (!raced) {
        throw translateWriteError("cart:add-race", error);
      }

      const desired = raced.quantity + quantity;
      const mergedQuantity = clampCartQuantity(desired, unit.maxQuantity);
      adjusted = mergedQuantity < desired;

      const updateResult = await db
        .from("cart_items")
        .update({ quantity: mergedQuantity })
        .eq("id", raced.id)
        .eq("cart_id", cartId);

      if (updateResult.error) {
        throw translateWriteError("cart:add-race-update", updateResult.error);
      }
    } else if (error) {
      throw translateWriteError("cart:add-insert", error);
    }
  }

  return { snapshot: await loadSnapshotForCart(access, cartId), adjusted };
}

/** تعيين كمية سطر موجود (1..99) بعد حصرها في المخزون المتاح. */
export async function setCartItemQuantity(
  actor: CartActor,
  input: CartItemInput,
): Promise<CartMutationOutcome> {
  const ref = parseItemRef(input);
  const quantity = parseQuantity(input.quantity);
  const access = await resolveActorAccess(actor);
  const cartId = await findCartId(access);

  if (!cartId) {
    return { snapshot: EMPTY_CART_SNAPSHOT, adjusted: false };
  }

  const unit = await resolveSellableUnit(access.db, ref.productId, ref.variantId);
  const existing = await findCartItem(access.db, cartId, ref.productId, ref.variantId);

  if (!existing) {
    throw new CartError("not_found", ITEM_NOT_FOUND_MESSAGE);
  }

  const nextQuantity = clampCartQuantity(quantity, unit.maxQuantity);
  const adjusted = nextQuantity < quantity;

  const { error } = await access.db
    .from("cart_items")
    .update({ quantity: nextQuantity })
    .eq("id", existing.id)
    .eq("cart_id", cartId);

  if (error) {
    throw translateWriteError("cart:set-quantity", error);
  }

  return { snapshot: await loadSnapshotForCart(access, cartId), adjusted };
}

/** إزالة سطر محدد من السلة (بلا حذف أي بيانات أخرى). */
export async function removeCartItem(
  actor: CartActor,
  input: CartItemRefInput,
): Promise<CartMutationOutcome> {
  const ref = parseItemRef(input);
  const access = await resolveActorAccess(actor);
  const cartId = await findCartId(access);

  if (!cartId) {
    return { snapshot: EMPTY_CART_SNAPSHOT, adjusted: false };
  }

  let query = access.db
    .from("cart_items")
    .delete()
    .eq("cart_id", cartId)
    .eq("product_id", ref.productId);

  query = ref.variantId ? query.eq("variant_id", ref.variantId) : query.is("variant_id", null);

  const { error } = await query;

  if (error) {
    throw translateWriteError("cart:remove", error);
  }

  return { snapshot: await loadSnapshotForCart(access, cartId), adjusted: false };
}

/** إفراغ بنود السلة الحالية فقط. */
export async function clearCart(actor: CartActor): Promise<CartMutationOutcome> {
  const access = await resolveActorAccess(actor);
  const cartId = await findCartId(access);

  if (!cartId) {
    return { snapshot: EMPTY_CART_SNAPSHOT, adjusted: false };
  }

  const { error } = await access.db.from("cart_items").delete().eq("cart_id", cartId);

  if (error) {
    throw translateWriteError("cart:clear", error);
  }

  return { snapshot: EMPTY_CART_SNAPSHOT, adjusted: false };
}

function readCount(value: unknown): number {
  const numeric = typeof value === "number" ? value : typeof value === "string" ? Number(value) : 0;

  return Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
}

function parseMergeResult(raw: Json | null): MergeGuestCartResult {
  const record =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? raw
      : ({} as { [key: string]: Json | undefined });

  return {
    mergedCount: readCount(record.merged_count),
    cappedCount: readCount(record.capped_count),
    skippedCount: readCount(record.skipped_count),
    userCartId: typeof record.user_cart_id === "string" ? record.user_cart_id : null,
  };
}

/**
 * دمج سلة الزائر في سلة المستخدم عبر RPC ذرية (service_role فقط).
 * يجب تمرير `userId` من نتيجة مصادقة Supabase موثوقة (signIn/signUp/exchangeCode)،
 * وليس من أي مدخل عميل. يُعيد null إذا كانت البصمة أو المعرّف غير صالحين.
 */
export async function mergeGuestCartForUser(
  userId: string | null | undefined,
  guestTokenHash: string | null | undefined,
): Promise<MergeGuestCartResult | null> {
  if (!isValidUuid(userId) || !isValidGuestTokenHash(guestTokenHash)) {
    return null;
  }

  let admin: CartDbClient;

  try {
    admin = getSupabaseAdminClient();
  } catch (error) {
    logServerError("cart:merge-admin-client", error);
    throw new CartError("unconfigured", UNCONFIGURED_MESSAGE);
  }

  const { data, error } = await admin.rpc("merge_guest_cart_atomic", {
    p_user_id: userId,
    p_guest_token_hash: guestTokenHash,
  });

  if (error) {
    logServerError("cart:merge", error);
    throw new CartError("database", "تعذّر دمج سلة الزائر. يمكنك متابعة التسوق من سلتك الحالية.");
  }

  return parseMergeResult(data as Json | null);
}
