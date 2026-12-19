import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("Phase 6.2: طبقة السلة الخادمية server-only والعميل لا يستورد الأسرار أو التحقق الخادمي", () => {
  for (const file of [
    "src/lib/cart/queries.ts",
    "src/lib/cart/cookies.ts",
    "src/lib/cart/merge.ts",
  ]) {
    assert.match(
      read(file),
      /^\s*import\s+["']server-only["']/m,
      `${file} يجب أن يبدأ بـ server-only`,
    );
  }

  const clientFiles = [
    "src/components/cart/cart-provider.tsx",
    "src/components/product/add-to-cart-button.tsx",
    "src/components/layout/cart-sheet.tsx",
    "src/components/layout/wishlist-sheet.tsx",
  ];
  const forbiddenInCartClient = [
    "@/lib/cart/queries",
    "@/lib/cart/cookies",
    "@/lib/cart/merge",
    "@/lib/cart/validation",
    "@/lib/supabase/admin",
    "@/lib/supabase/server",
    "@/lib/env.server",
    "SUPABASE_SECRET_KEY",
    "guest_token_hash",
    "GUEST_CART_COOKIE",
  ];

  for (const file of clientFiles) {
    const content = read(file);
    assert.match(content, /^\s*["']use client["']/, `${file} ليس مكوّن عميل`);
    for (const token of forbiddenInCartClient) {
      assert.equal(content.includes(token), false, `${file}: رمز سيرفري غير مسموح (${token})`);
    }
  }

  const provider = read("src/components/cart/cart-provider.tsx");
  assert.doesNotMatch(provider, /getSupabaseAdminClient|getSupabaseServerClient/);
  assert.match(provider, /fetch\("\/api\/cart"/);
  assert.match(provider, /cache:\s*"no-store"/);
  assert.match(provider, /!parsed\.configured/);
  assert.match(provider, /addCartItemAction/);
  assert.match(provider, /updateCartItemAction/);
  assert.match(provider, /removeCartItemAction/);
  assert.match(provider, /clearCartAction/);
});

test("Phase 6.2: Server Actions تتحقق من المدخلات ولا تُصدّر رموز الزائر", () => {
  const actions = read("src/lib/cart/actions.ts");

  assert.match(actions, /^\s*["']use server["']/);
  for (const name of [
    "addCartItemAction",
    "updateCartItemAction",
    "removeCartItemAction",
    "clearCartAction",
  ]) {
    assert.match(actions, new RegExp(`export async function ${name}\\(`));
  }

  for (const match of actions.matchAll(/^export\s+(?!async\s+function\b)(.+)$/gm)) {
    assert.fail(`تصدير غير مسموح في ملف Server Actions: ${match[0]}`);
  }

  assert.match(actions, /parseCartItemRef\(/);
  assert.match(actions, /parseCartQuantity\(/);
  assert.match(actions, /generateGuestCartToken\(\)/);
  assert.match(actions, /hashGuestCartToken\(/);
  assert.match(actions, /getCurrentUser\(\)/);
  assert.match(actions, /setGuestCartCookie\(resolved\.newGuestToken\)/);
  assert.doesNotMatch(actions, /console\.(log|error|warn|debug)/);
  assert.doesNotMatch(actions, /SUPABASE_SECRET_KEY|getSupabaseAdminClient/);
  assert.doesNotMatch(actions, /return\s*\{[^}]*newGuestToken/);
});

test("Phase 6.2: Cookie الزائر HttpOnly وتحمل رمزاً عشوائياً وبصمة SHA-256 فقط", () => {
  const validation = read("src/lib/cart/validation.ts");

  assert.match(validation, /GUEST_TOKEN_BYTES\s*=\s*32/);
  assert.match(validation, /randomBytes\(GUEST_TOKEN_BYTES\)/);
  assert.match(validation, /createHash\(["']sha256["']\)/);
  assert.match(validation, /httpOnly:\s*true/);
  assert.match(validation, /sameSite:\s*["']lax["']/);
  assert.match(validation, /secure/);

  const cookies = read("src/lib/cart/cookies.ts");
  assert.match(
    cookies,
    /cookieStore\.set\(GUEST_CART_COOKIE,\s*token,\s*guestCartCookieOptions\(\)\)/,
  );
  assert.match(cookies, /cookieStore\.delete\(GUEST_CART_COOKIE\)/);
  assert.match(cookies, /isValidGuestCartToken/);
  assert.doesNotMatch(cookies, /console\./);
});

test("Phase 6.2: استعلامات السلة تفصل بين المستخدم والزائر ولا تُرجع الرمز", () => {
  const queries = read("src/lib/cart/queries.ts");

  assert.match(queries, /getSupabaseServerClient/);
  assert.match(queries, /getSupabaseAdminClient/);
  assert.match(queries, /eq\("guest_token_hash",\s*access\.guestTokenHash\)/);
  assert.match(queries, /\.is\("user_id",\s*null\)/);
  assert.match(queries, /eq\("user_id",\s*access\.userId\)/);
  assert.match(queries, /merge_guest_cart_atomic/);
  assert.match(queries, /p_user_id:\s*userId/);
  assert.match(queries, /p_guest_token_hash:\s*guestTokenHash/);
  assert.doesNotMatch(queries, /GUEST_CART_COOKIE|next\/headers/);
  assert.doesNotMatch(queries, /console\./);

  const types = read("src/lib/cart/types.ts");
  assert.doesNotMatch(types, /guest[_-]?token/i);
  assert.doesNotMatch(types, /guestTokenHash/);
});

test("Phase 6.2: Route Handler للقراءة فقط بلا تخزين ولا أسرار", () => {
  const route = read("src/app/api/cart/route.ts");

  assert.match(route, /export async function GET\(/);
  assert.match(route, /await connection\(\)/);
  assert.doesNotMatch(route, /export async function (POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\(/);
  assert.match(route, /Cache-Control["']?:\s*["']private, no-store["']/);
  assert.match(route, /getCurrentUser\(\)/);
  assert.match(route, /readGuestCartTokenHash\(\)/);
  assert.match(route, /jsonResponse\(\{ configured: true, cart \}\)/);
  assert.doesNotMatch(route, /getSupabaseAdminClient|SUPABASE_SECRET_KEY|GUEST_CART_COOKIE/);
  assert.doesNotMatch(route, /console\./);
});

test("Phase 6.2: دمج سلة الزائر مربوط بنجاح الدخول والتسجيل وتبديل الرمز فقط", () => {
  const authActions = read("src/lib/auth/actions.ts");
  const callback = read("src/app/auth/callback/route.ts");
  const merge = read("src/lib/cart/merge.ts");

  assert.match(merge, /readGuestCartTokenHash\(\)/);
  assert.match(merge, /mergeGuestCartForUser\(/);
  assert.match(merge, /clearGuestCartCookie\(\)/);
  assert.match(merge, /logServerError\(/);

  assert.match(
    authActions,
    /signInWithPassword[\s\S]*mergeGuestCartAfterAuth\(data\.user\?\.id\)[\s\S]*redirect\(next\)/,
  );
  assert.match(authActions, /if \(data\.session\)\s*\{\s*await mergeGuestCartAfterAuth\(/);
  assert.match(
    callback,
    /exchangeCodeForSession\(code\)[\s\S]*mergeGuestCartAfterAuth\(data\.user\?\.id \?\? data\.session\?\.user\?\.id\)[\s\S]*redirectTo\(next\)/,
  );
  assert.doesNotMatch(authActions, /mergeGuestCartAfterAuth\([^)]*formData/);
  assert.doesNotMatch(callback, /mergeGuestCartAfterAuth\([^)]*searchParams/);
});

test("Phase 6.2: سياسات carts/cart_items تقصر الوصول على authenticated وservice_role فقط", () => {
  const sql = read("supabase/migrations/20261218230000_phase6_cart_orders.sql");
  const blocks = [
    ...sql.matchAll(/create policy\s+"([^"]+)"\s+on\s+public\.(carts|cart_items)\b[\s\S]*?;/gi),
  ].map((match) => ({ name: match[1], table: match[2], sql: match[0] }));

  assert.equal(blocks.length, 8);
  for (const block of blocks) {
    assert.match(block.sql, /\bto authenticated\b/i, `${block.name} بلا authenticated`);
    assert.doesNotMatch(block.sql, /\bto\b[^;]*\banon\b/i, `${block.name} تسمح لـ anon`);
  }

  assert.match(sql, /revoke all on table public\.carts from public, anon;/i);
  assert.match(sql, /revoke all on table public\.cart_items from public, anon;/i);
  assert.match(
    sql,
    /revoke all on function public\.merge_guest_cart_atomic\(uuid, text\) from public, anon, authenticated;/i,
  );
  assert.match(
    sql,
    /grant execute on function public\.merge_guest_cart_atomic\(uuid, text\) to service_role;/i,
  );
  assert.match(
    sql,
    /revoke all on function public\.validate_cart_item\(\) from public, anon, authenticated;/i,
  );
});
