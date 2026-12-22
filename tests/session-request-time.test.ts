import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("getCurrentUser ينتظر الطلب الفعلي عبر connection() قبل قراءة الجلسة", () => {
  const serverModule = read("src/lib/supabase/server.ts");

  assert.match(serverModule, /import\s*\{\s*connection\s*\}\s*from\s*["']next\/server["']/);

  const start = serverModule.indexOf("export async function getCurrentUser");
  assert.notEqual(start, -1, "getCurrentUser يجب أن يبقى معرّفاً في وحدة السيرفر");

  const body = serverModule.slice(start);
  const connectionIndex = body.indexOf("await connection()");
  const clientIndex = body.indexOf("getSupabaseServerClient()");
  const getUserIndex = body.indexOf("supabase.auth.getUser()");

  assert.notEqual(connectionIndex, -1, "getCurrentUser يجب أن يستدعي await connection()");
  assert.ok(clientIndex > connectionIndex, "connection() يجب أن يُستدعى قبل إنشاء عميل Supabase");
  assert.ok(
    getUserIndex > connectionIndex,
    "connection() يجب أن يُستدعى قبل supabase.auth.getUser()",
  );
  assert.doesNotMatch(serverModule, /["']use cache/);
});

test("صفحة الحساب تُبقي المحتوى الديناميكي داخل Suspense بلا تخزين أو وقت غير مستقر", () => {
  const accountPage = read("src/app/account/page.tsx");

  assert.match(
    accountPage,
    /<Suspense\s+fallback=\{<AccountSkeleton\s*\/>\}>\s*<AccountContent\s*\/>\s*<\/Suspense>/,
  );
  assert.doesNotMatch(accountPage, /["']use cache/);
  assert.doesNotMatch(accountPage, /\bDate\.now\s*\(/);
  assert.doesNotMatch(accountPage, /\bnew\s+Date\s*\(\s*\)/);
});
