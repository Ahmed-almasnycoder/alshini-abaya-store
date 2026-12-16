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

test("سياسات Storage: العامة قراءة فقط والإدارة تكتب، والإيصالات خاصة", () => {
  const sql = read("supabase/migrations/20261215122000_storage.sql");
  const policies = storagePolicies(sql);
  assert.equal(policies.length, 12, "يجب أن تكون كل سياسات storage.objects معرّفة");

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
  assert.equal(proofPolicies.length, 4, "سياسات payment-proofs يجب أن تكون 4");
  assert.equal(
    proofPolicies.some((block) => /\bto\b[^;]*\banon\b/i.test(block)),
    false,
    "لا يُسمح للزائر بأي سياسة على الإيصالات",
  );

  for (const block of proofPolicies) {
    assert.match(block, /\bto authenticated\b/i);
  }

  const selectPolicy = proofPolicies.find((block) => /\bfor select\b/i.test(block));
  assert.ok(selectPolicy);
  assert.match(selectPolicy, /\(storage\.foldername\(name\)\)\[1\]\s*=\s*auth\.uid\(\)::text/);
  assert.match(selectPolicy, /public\.is_admin\(\)/);

  const insertPolicy = proofPolicies.find((block) => /\bfor insert\b/i.test(block));
  assert.ok(insertPolicy);
  assert.match(insertPolicy, /array_length\(storage\.foldername\(name\), 1\)\s*=\s*2/);
  assert.match(insertPolicy, /\(storage\.foldername\(name\)\)\[1\]\s*=\s*auth\.uid\(\)::text/);
  assert.match(insertPolicy, /from public\.orders o/);
  assert.match(insertPolicy, /o\.user_id\s*=\s*auth\.uid\(\)/);
  assert.match(insertPolicy, /o\.status\s*<>\s*'cancelled'/);

  const updatePolicy = proofPolicies.find((block) => /\bfor update\b/i.test(block));
  const deletePolicy = proofPolicies.find((block) => /\bfor delete\b/i.test(block));
  assert.ok(updatePolicy && deletePolicy);
  assert.match(updatePolicy, /public\.is_admin\(\)/);
  assert.match(deletePolicy, /public\.is_admin\(\)/);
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

  const profilePolicies = tablePolicies(rls, "profiles");
  assert.equal(
    profilePolicies.some((block) => /\bfor insert\b/i.test(block)),
    false,
    "profiles تُنشأ عبر trigger فقط",
  );

  const proofPolicies = tablePolicies(rls, "payment_proofs");
  const proofWrites = proofPolicies.filter(
    (block) => /\bfor update\b/i.test(block) || /\bfor delete\b/i.test(block),
  );
  assert.ok(proofWrites.length >= 2);
  for (const block of proofWrites) {
    assert.match(block, /public\.is_admin\(\)/);
  }

  const proofUpdateOrDeleteForCustomers = proofPolicies.filter(
    (block) =>
      (/\bfor update\b/i.test(block) || /\bfor delete\b/i.test(block)) &&
      !/public\.is_admin\(\)/i.test(block),
  );
  assert.equal(proofUpdateOrDeleteForCustomers.length, 0);

  assert.match(schema, /create trigger profiles_prevent_role_escalation/);
  assert.match(schema, /if auth\.uid\(\) is not null and not public\.is_admin\(\) then/);
  assert.match(schema, /check \(total = subtotal \+ shipping_fee - discount_total\)/);
});

test("حدود الأمان: لا أسرار في الملفات المصدرية والوحدات الحساسة على السيرفر فقط", () => {
  const scannedRoots = ["src", "supabase", "docs", "tests"];
  const extraFiles = ["HANDOFF.md", "PROJECT_CHANGELOG.md", "README.md", "next.config.ts"].filter(
    (file) => {
      try {
        read(file);
        return true;
      } catch {
        return false;
      }
    },
  );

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
});
