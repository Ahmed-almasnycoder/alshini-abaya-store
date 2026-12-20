import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const TEXT_EXTENSIONS = /\.(ts|tsx|js|jsx|mjs|cjs|md|sql|json|css)$/i;

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

function walk(dir: string, accept: (filePath: string) => boolean): string[] {
  const absoluteDir = join(ROOT, dir);
  const files: string[] = [];

  for (const entry of readdirSync(absoluteDir, { withFileTypes: true })) {
    const absolutePath = join(absoluteDir, entry.name);

    if (entry.isDirectory()) {
      files.push(...walk(relative(ROOT, absolutePath), accept));
    } else if (entry.isFile() && accept(absolutePath)) {
      files.push(relative(ROOT, absolutePath).replaceAll("\\", "/"));
    }
  }

  return files;
}

function extractStatementBlocks(sql: string, prefix: RegExp): string[] {
  return sql
    .replaceAll("\r\n", "\n")
    .split(prefix)
    .slice(1)
    .map((part) => {
      const end = part.indexOf(";");
      return end === -1 ? part : part.slice(0, end + 1);
    });
}

function storagePolicies(sql: string): string[] {
  return extractStatementBlocks(sql, /create policy\s+/i).filter((block) =>
    /on\s+storage\.objects/i.test(block),
  );
}

function tablePolicies(sql: string, table: string): string[] {
  const tablePattern = new RegExp(`on\\s+public\\.${table}\\b`, "i");
  return extractStatementBlocks(sql, /create policy\s+/i).filter((block) =>
    tablePattern.test(block),
  );
}

test("migration التخزين يعرّف 3 buckets بالحدود الصحيحة", () => {
  const sql = read("supabase/migrations/20261215122000_storage.sql");

  function bucket(id: string) {
    const pattern = new RegExp(
      `\\(\\s*'${id}',\\s*'${id}',\\s*(true|false),\\s*(\\d+),\\s*array\\[([^\\]]+)\\]\\s*\\)`,
    );
    const match = sql.match(pattern);
    assert.ok(match, `تعريف bucket ${id} غير موجود`);

    return {
      isPublic: match[1] === "true",
      fileSizeLimit: Number(match[2]),
      mimeTypes: [...match[3].matchAll(/'([^']+)'/g)].map((item) => item[1]),
    };
  }

  const products = bucket("product-images");
  assert.equal(products.isPublic, true);
  assert.equal(products.fileSizeLimit, 5242880);
  assert.deepEqual(products.mimeTypes, ["image/jpeg", "image/png", "image/webp"]);

  const categories = bucket("category-images");
  assert.equal(categories.isPublic, true);
  assert.equal(categories.fileSizeLimit, 5242880);
  assert.deepEqual(categories.mimeTypes, ["image/jpeg", "image/png", "image/webp"]);

  const proofs = bucket("payment-proofs");
  assert.equal(proofs.isPublic, false);
  assert.equal(proofs.fileSizeLimit, 5242880);
  assert.deepEqual(proofs.mimeTypes, ["image/jpeg", "image/png", "image/webp", "application/pdf"]);
});

test("سياسات Storage: العامة قراءة/كتابة إدارية، والإيصالات بلا كتابة مباشرة من العميل", () => {
  const sql = read("supabase/migrations/20261215122000_storage.sql");
  const policies = storagePolicies(sql);
  assert.equal(policies.length, 10, "يجب أن تكون كل سياسات storage.objects معرّفة");

  for (const bucketId of ["product-images", "category-images"]) {
    const blocks = policies.filter((block) => block.includes(`'${bucketId}'`));
    assert.equal(blocks.length, 4, `سياسات ${bucketId} يجب أن تكون 4`);

    for (const block of blocks) {
      const isPublicRead =
        /\bfor select\b/i.test(block) && /\bto anon, authenticated\b/i.test(block);

      if (isPublicRead) {
        assert.doesNotMatch(block, /is_admin/i);
        continue;
      }

      assert.match(block, /\bto authenticated\b/i);
      assert.match(block, /public\.is_admin\(\)/i);
    }
  }

  const proofPolicies = policies.filter((block) => block.includes("'payment-proofs'"));
  assert.equal(
    proofPolicies.length,
    2,
    "سياسات payment-proofs يجب أن تكون SELECT وUPDATE إداري فقط",
  );
  assert.equal(
    proofPolicies.some((block) => /\bto\b[^;]*\banon\b/i.test(block)),
    false,
    "لا يُسمح للزائر بأي سياسة على الإيصالات",
  );
  assert.equal(
    proofPolicies.some((block) => /\bfor insert\b/i.test(block)),
    false,
    "لا يُسمح برفع مباشر إلى payment-proofs من جلسة العميل",
  );
  assert.equal(
    proofPolicies.some((block) => /\bfor delete\b/i.test(block)),
    false,
    "لا يُسمح بحذف كائنات الإيصالات من جلسة العميل أو الإدارة",
  );

  for (const block of proofPolicies) {
    assert.match(block, /\bto authenticated\b/i);
  }

  const selectPolicy = proofPolicies.find((block) => /\bfor select\b/i.test(block));
  assert.ok(selectPolicy);
  assert.match(selectPolicy, /\(storage\.foldername\(name\)\)\[1\]\s*=\s*auth\.uid\(\)::text/);
  assert.match(selectPolicy, /public\.is_admin\(\)/);

  const updatePolicy = proofPolicies.find((block) => /\bfor update\b/i.test(block));
  assert.ok(updatePolicy);
  assert.match(updatePolicy, /bucket_id = 'payment-proofs' and public\.is_admin\(\)/);
  assert.match(
    updatePolicy,
    /with check \(bucket_id = 'payment-proofs' and public\.is_admin\(\)\)/i,
  );

  assert.match(
    sql,
    /drop policy if exists "payment_proofs_storage_insert_own_order" on storage\.objects;/i,
  );
  assert.match(
    sql,
    /drop policy if exists "payment_proofs_storage_admin_delete" on storage\.objects;/i,
  );
  assert.doesNotMatch(sql, /create policy "payment_proofs_storage_insert_own_order"/i);
  assert.doesNotMatch(sql, /create policy "payment_proofs_storage_admin_delete"/i);
});

test("RLS: لا إنشاء طلب أو ملف شخصي من العميل ولا ترقية دور أو تعديل إيصال", () => {
  const rls = read("supabase/migrations/20261215121000_rls.sql");
  const schema = read("supabase/migrations/20261215120000_schema.sql");

  const orderPolicies = tablePolicies(rls, "orders");
  assert.ok(orderPolicies.length >= 2);
  assert.equal(
    orderPolicies.some((block) => /\bfor insert\b/i.test(block)),
    false,
    "orders لا تقبل INSERT من anon/authenticated",
  );
  assert.equal(
    orderPolicies.some((block) => /\bfor delete\b/i.test(block)),
    false,
    "orders لا تُحذف؛ الإلغاء عبر الحالة",
  );

  const profilePolicies = tablePolicies(rls, "profiles");
  assert.equal(
    profilePolicies.some((block) => /\bfor insert\b/i.test(block)),
    false,
    "profiles تُنشأ عبر trigger فقط",
  );

  const proofPolicies = tablePolicies(rls, "payment_proofs");
  assert.equal(
    proofPolicies.some((block) => /\bfor insert\b/i.test(block)),
    false,
    "إيصال بحالة approved من العميل مرفوض: لا توجد سياسة INSERT على payment_proofs",
  );
  assert.equal(
    proofPolicies.some((block) => /\bfor delete\b/i.test(block)),
    false,
    "payment_proofs لا تُحذف؛ الرفض عبر status = 'rejected'",
  );

  const itemPolicies = tablePolicies(rls, "order_items");
  assert.equal(
    itemPolicies.some((block) => /\bfor insert\b/i.test(block)),
    false,
    "order_items لا تقبل INSERT من جلسة العميل أو الإدارة؛ الإنشاء عبر الخادم الموثوق فقط",
  );
  assert.doesNotMatch(rls, /create policy\s+"order_items_admin_insert"/i);

  const proofWrites = proofPolicies.filter(
    (block) => /\bfor update\b/i.test(block) || /\bfor delete\b/i.test(block),
  );
  assert.equal(proofWrites.length, 1, "الكتابة الوحيدة المتبقية للإدارة هي UPDATE");
  for (const block of proofWrites) {
    assert.match(block, /public\.is_admin\(\)/);
  }

  const wishlistInsert = tablePolicies(rls, "wishlist_items").find((block) =>
    /\bfor insert\b/i.test(block),
  );
  assert.ok(wishlistInsert);
  assert.match(wishlistInsert, /user_id = auth\.uid\(\)/);
  assert.match(wishlistInsert, /p\.is_published/);
  assert.match(wishlistInsert, /p\.is_active/);

  for (const table of ["orders", "order_items", "order_status_history", "payment_proofs"]) {
    assert.doesNotMatch(
      rls,
      new RegExp(`create policy[^;]*\\bon\\s+public\\.${table}\\b[^;]*\\bfor delete\\b`, "i"),
      `${table} لا تقبل الحذف`,
    );
  }

  assert.match(rls, /revoke insert, delete on table public\.orders from anon, authenticated;/i);
  assert.match(
    rls,
    /revoke insert, delete on table public\.order_items from anon, authenticated;/i,
  );
  assert.match(
    rls,
    /revoke insert, update, delete on table public\.order_status_history from anon, authenticated;/i,
  );
  assert.match(
    rls,
    /revoke insert, delete on table public\.payment_proofs from anon, authenticated;/i,
  );

  assert.match(schema, /create trigger profiles_prevent_role_escalation/);
  assert.match(schema, /if auth\.uid\(\) is not null and not public\.is_admin\(\) then/);
  assert.match(schema, /if new\.created_at is distinct from old\.created_at then/);
  assert.match(schema, /check \(total = subtotal \+ shipping_fee - discount_total\)/);

  for (const table of ["orders", "order_items", "order_status_history", "payment_proofs"]) {
    assert.match(
      schema,
      new RegExp(
        `create trigger ${table}_prevent_delete\\s+before delete on public\\.${table}\\b[\\s\\S]*?execute function public\\.prevent_order_audit_delete\\(\\);`,
        "i",
      ),
      `trigger منع الحذف مفقود على ${table}`,
    );
  }
});

test("C1: trigger الإيصال يفرض pending ويمنع حقول المراجعة ويطابق المسار بالطلب والمستخدم", () => {
  const schema = read("supabase/migrations/20261215120000_schema.sql");
  const prepareBlock =
    schema.match(
      /create or replace function public\.prepare_payment_proof_insert\(\)[\s\S]*?\$\$;/,
    )?.[0] ?? "";

  assert.ok(prepareBlock, "دالة prepare_payment_proof_insert مفقودة");
  assert.match(prepareBlock, /new\.status\s*:=\s*'pending';/);
  assert.match(prepareBlock, /new\.reviewed_by\s*:=\s*null;/);
  assert.match(prepareBlock, /new\.reviewed_at\s*:=\s*null;/);
  assert.match(prepareBlock, /new\.review_note\s*:=\s*null;/);
  assert.match(
    prepareBlock,
    /split_part\(new\.storage_path, '\/', 1\) is distinct from new\.uploaded_by::text/,
  );
  assert.match(
    prepareBlock,
    /split_part\(new\.storage_path, '\/', 2\) is distinct from new\.order_id::text/,
  );
  assert.match(
    prepareBlock,
    /new\.file_name is distinct from split_part\(new\.storage_path, '\/', 3\)/,
  );
  assert.match(prepareBlock, /from public\.orders o/);
  assert.match(prepareBlock, /o\.user_id = new\.uploaded_by/);
  assert.match(prepareBlock, /o\.status <> 'cancelled'/);

  assert.match(
    schema,
    /create trigger payment_proofs_prepare_insert\s+before insert on public\.payment_proofs[\s\S]*?execute function public\.prepare_payment_proof_insert\(\);/i,
  );
});

test("M2: تحديث إجمالي الطلب يجب أن يطابق مجموع البنود والشحن والخصم", () => {
  const schema = read("supabase/migrations/20261215120000_schema.sql");
  const enforceBlock =
    schema.match(/create or replace function public\.enforce_order_totals\(\)[\s\S]*?\$\$;/)?.[0] ??
    "";

  assert.ok(enforceBlock, "دالة enforce_order_totals مفقودة");
  assert.match(enforceBlock, /select coalesce\(sum\(oi\.line_total\), 0\)/);
  assert.match(enforceBlock, /from public\.order_items oi/);
  assert.match(enforceBlock, /if new\.subtotal::bigint is distinct from items_subtotal then/);
  assert.match(
    enforceBlock,
    /if new\.total::bigint is distinct from\s+\(items_subtotal \+ new\.shipping_fee - new\.discount_total\) then/,
  );
  assert.match(
    schema,
    /create trigger orders_enforce_totals\s+before update of subtotal, shipping_fee, discount_total, total on public\.orders[\s\S]*?execute function public\.enforce_order_totals\(\);/i,
  );
});

test("M12/M13: search_path فارغ لكل دوال security definer وحدود metadata مفروضة", () => {
  const schema = read("supabase/migrations/20261215120000_schema.sql");
  assert.doesNotMatch(schema, /set search_path\s*=\s*public/i);

  const functions = [...schema.matchAll(/create or replace function[\s\S]*?\$\$;/g)].map(
    (match) => match[0],
  );
  const definerFunctions = functions.filter((block) => /security definer/i.test(block));
  assert.ok(definerFunctions.length >= 6, "يجب فحص جميع دوال security definer");

  for (const block of definerFunctions) {
    assert.match(block, /set search_path = ''/, "دالة security definer بلا search_path فارغ");
  }

  const handleNewUser =
    schema.match(/create or replace function public\.handle_new_user\(\)[\s\S]*?\$\$;/)?.[0] ?? "";
  assert.match(handleNewUser, /pg_catalog\.left\([\s\S]*?120\s*\)/);
  assert.match(handleNewUser, /pg_catalog\.left\([\s\S]*?20\s*\)/);
  assert.match(handleNewUser, /pg_catalog\.btrim\(new\.raw_user_meta_data ->> 'full_name'\)/);
  assert.match(handleNewUser, /pg_catalog\.btrim\(new\.raw_user_meta_data ->> 'phone'\)/);
});

test("C2: خدمة رفع الإيصالات خادمية فقط وبمفتاح service role ولا تكشف الأسرار", () => {
  const uploadService = read("src/lib/storage/payment-proof-upload.ts");

  assert.match(uploadService, /^\s*import\s+["']server-only["']/m);
  assert.match(uploadService, /getSupabaseAdminClient/);
  assert.match(uploadService, /getCurrentUser/);
  assert.match(uploadService, /validatePaymentProofFile\(/);
  assert.match(uploadService, /canUserUploadPaymentProof\(/);
  assert.match(uploadService, /buildPaymentProofStoragePath\(/);
  assert.match(uploadService, /status:\s*"pending"/);
  assert.match(uploadService, /upsert:\s*false/);
  assert.match(uploadService, /\.remove\(\[storagePath\]\)/);
  assert.doesNotMatch(uploadService, /getSupabaseBrowserClient|getSupabaseServerClient/);
  assert.doesNotMatch(uploadService, /SUPABASE_SECRET_KEY|secretKey/);
  assert.doesNotMatch(uploadService, /console\.log/);
});

test("حدود الأمان: لا أسرار في الملفات المصدرية والوحدات الحساسة على السيرفر فقط", () => {
  const scannedRoots = ["src", "supabase", "docs", "tests"];
  const extraFiles = [
    "HANDOFF.md",
    "PROJECT_CHANGELOG.md",
    "README.md",
    "next.config.ts",
    ".env.example",
  ].filter((file) => {
    try {
      read(file);
      return true;
    } catch {
      return false;
    }
  });

  const files = [
    ...scannedRoots.flatMap((dir) => walk(dir, (file) => TEXT_EXTENSIONS.test(file))),
    ...extraFiles,
  ];

  const secretPatterns: ReadonlyArray<{ label: string; pattern: RegExp }> = [
    { label: "مفتاح Supabase سري", pattern: /\bsb_secret_[A-Za-z0-9_-]{16,}/ },
    {
      label: "JWT",
      pattern: /\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/,
    },
    {
      label: "قيمة SUPABASE_SECRET_KEY",
      pattern: /SUPABASE_SECRET_KEY\s*=\s*["']?[A-Za-z0-9._-]{8,}/,
    },
  ];

  for (const file of files) {
    const content = read(file);
    for (const { label, pattern } of secretPatterns) {
      assert.doesNotMatch(content, pattern, `${label} ظاهر في ${file}`);
    }
  }

  const sourceFiles = walk("src", (file) => /\.(ts|tsx)$/.test(file));
  const clientFiles = sourceFiles.filter((file) =>
    /^\s*["']use client["']/.test(readFileSync(join(ROOT, file), "utf8")),
  );
  assert.ok(clientFiles.length > 0, "يجب العثور على مكوّنات عميل للفحص");

  const forbiddenInClient = [
    "SUPABASE_SECRET_KEY",
    "@/lib/env.server",
    "@/lib/supabase/admin",
    "@/lib/supabase/server",
    "@/lib/storage/payment-proof-url",
    "@/lib/storage/payment-proof-upload",
    "@/lib/admin/auth",
    "@/lib/admin/cache",
    "@/lib/admin/page-guard",
    "@/lib/admin/service",
    '"server-only"',
    "'server-only'",
  ];

  for (const file of clientFiles) {
    const content = read(file);
    for (const token of forbiddenInClient) {
      assert.equal(content.includes(token), false, `${file}: رمز سيرفري في ملف عميل (${token})`);
    }
  }

  const serverOnlyModules = [
    "src/lib/env.server.ts",
    "src/lib/supabase/admin.ts",
    "src/lib/supabase/server.ts",
    "src/lib/storage/payment-proof-url.ts",
    "src/lib/storage/payment-proof-upload.ts",
    "src/lib/admin/auth.ts",
    "src/lib/admin/cache.ts",
    "src/lib/admin/page-guard.ts",
    "src/lib/admin/service.ts",
    "src/app/api/admin/products/[id]/images/route.ts",
  ];

  for (const file of serverOnlyModules) {
    assert.match(
      read(file),
      /^\s*import\s+["']server-only["']/m,
      `${file} يجب أن يبدأ بـ server-only`,
    );
  }

  const signedUrlHelper = read("src/lib/storage/payment-proof-url.ts");
  assert.match(signedUrlHelper, /getSupabaseServerClient/);
  assert.match(signedUrlHelper, /createSignedUrl/);
  assert.doesNotMatch(signedUrlHelper, /getSupabaseAdminClient|getPublicUrl/);

  const publicStorageHelper = read("src/lib/supabase/storage.ts");
  assert.doesNotMatch(publicStorageHelper, /payment-proofs/);

  const publicEnvModule = read("src/lib/env.ts");
  assert.doesNotMatch(publicEnvModule, /SUPABASE_SECRET_KEY/);

  const envExample = read(".env.example");
  assert.match(envExample, /^SUPABASE_SECRET_KEY=\s*$/m);
  assert.match(envExample, /^NEXT_PUBLIC_SITE_URL=\S+/m);
});
