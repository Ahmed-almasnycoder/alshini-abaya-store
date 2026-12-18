import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const MIGRATIONS_DIR = join(ROOT, "supabase", "migrations");
const MIGRATION_FILES = [
  "20261215120000_schema.sql",
  "20261215121000_rls.sql",
  "20261215122000_storage.sql",
  "20261218183000_grants.sql",
];

function readMigration(file: string): string {
  return readFileSync(join(MIGRATIONS_DIR, file), "utf8");
}

/**
 * PGlite قاعدة PostgreSQL حقيقية داخل العملية، لكنها لا تأتي ببيئة Supabase.
 * هذه التهيئة تحاكي الحد الأدنى الذي تعتمد عليه migrations: extensions وauth وstorage
 * والأدوار الافتراضية، حتى نختبر SQL نفسه بدلاً من افتراض وجود كائنات خاطئة.
 */
const SUPABASE_SHIM = `
  create schema if not exists extensions;
  create extension if not exists pgcrypto with schema extensions;
  create extension if not exists pg_trgm with schema extensions;

  create schema if not exists auth;
  create table auth.users (
    id uuid primary key,
    raw_user_meta_data jsonb not null default '{}'::jsonb
  );
  create or replace function auth.uid() returns uuid
    language sql stable
    as $$ select nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::uuid $$;

  do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then
      create role anon nologin;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then
      create role authenticated nologin;
    end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then
      create role service_role nologin bypassrls;
    end if;
  end $$;

  create schema if not exists storage;
  create table storage.buckets (
    id text primary key,
    name text not null,
    public boolean not null default false,
    file_size_limit bigint,
    allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(),
    bucket_id text references storage.buckets (id),
    name text,
    owner uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
  alter table storage.objects enable row level security;
  create or replace function storage.foldername(name text) returns text[]
    language sql immutable
    as $$ select string_to_array(name, '/') $$;

  grant usage on schema public, auth, storage to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated, service_role;
  grant execute on function storage.foldername(text) to anon, authenticated, service_role;
  grant select on storage.buckets to anon, authenticated, service_role;
  grant select, insert, update, delete on storage.objects to anon, authenticated, service_role;
  -- لا نمنح صلاحيات جداول افتراضية على public لمحاكاة Supabase PG17 حيث تلزم GRANTs صريحة.
  alter default privileges in schema public
    grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public
    grant all on routines to anon, authenticated, service_role;
`;

test("migrations تُنشئ قاعدة نظيفة كاملة بالترتيب الصحيح", async () => {
  const db = new PGlite({ extensions: { pgcrypto, pg_trgm } });

  try {
    await db.exec(SUPABASE_SHIM);

    for (const file of MIGRATION_FILES) {
      await db.exec(`begin;\n${readMigration(file)}\ncommit;`);
    }

    const tables = await db.query<{ tablename: string; rowsecurity: boolean }>(`
      select tablename, rowsecurity
      from pg_tables
      where schemaname = 'public'
      order by tablename
    `);
    assert.deepEqual(
      tables.rows.map((row) => row.tablename),
      [
        "categories",
        "order_items",
        "order_status_history",
        "orders",
        "payment_proofs",
        "product_images",
        "product_variants",
        "products",
        "profiles",
        "store_settings",
        "wishlist_items",
      ],
    );
    assert.ok(
      tables.rows.every((row) => row.rowsecurity),
      "يجب تفعيل RLS على كل جداول public",
    );

    const enums = await db.query<{ typname: string }>(`
      select t.typname
      from pg_type t
      join pg_namespace n on n.oid = t.typnamespace
      where n.nspname = 'public' and t.typtype = 'e'
      order by t.typname
    `);
    assert.deepEqual(
      enums.rows.map((row) => row.typname),
      [
        "order_status",
        "payment_method",
        "payment_proof_status",
        "payment_status",
        "product_badge",
        "user_role",
      ],
    );

    const functions = await db.query<{ proname: string }>(`
      select p.proname
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
      order by p.proname
    `);
    assert.deepEqual(
      functions.rows.map((row) => row.proname),
      [
        "enforce_order_totals",
        "handle_new_user",
        "is_admin",
        "prepare_payment_proof_insert",
        "prevent_order_audit_delete",
        "prevent_profile_role_escalation",
        "record_order_status_change",
        "set_updated_at",
      ],
    );

    const triggers = await db.query<{ tgname: string }>(`
      select t.tgname
      from pg_trigger t
      join pg_class c on c.oid = t.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and not t.tgisinternal
      order by t.tgname
    `);
    assert.equal(triggers.rows.length, 14);
    assert.ok(triggers.rows.some((row) => row.tgname === "orders_enforce_totals"));
    assert.ok(triggers.rows.some((row) => row.tgname === "payment_proofs_prepare_insert"));
    assert.ok(triggers.rows.some((row) => row.tgname === "profiles_prevent_role_escalation"));

    const authTrigger = await db.query<{ tgname: string }>(`
      select t.tgname
      from pg_trigger t
      join pg_class c on c.oid = t.tgrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'auth' and c.relname = 'users' and not t.tgisinternal
    `);
    assert.deepEqual(
      authTrigger.rows.map((row) => row.tgname),
      ["on_auth_user_created"],
    );

    const policies = await db.query<{ count: number }>(`
      select count(*)::int as count
      from pg_policies
      where schemaname = 'public'
    `);
    assert.equal(policies.rows[0].count, 23);

    const itemPolicies = await db.query<{ policyname: string; cmd: string }>(`
      select policyname, cmd
      from pg_policies
      where schemaname = 'public' and tablename = 'order_items'
      order by policyname
    `);
    assert.deepEqual(
      itemPolicies.rows.map((row) => [row.policyname, row.cmd]),
      [
        ["order_items_admin_update", "UPDATE"],
        ["order_items_select_own_or_admin", "SELECT"],
      ],
    );

    const itemGrants = await db.query<{ grantee: string; privilege_type: string }>(`
      select grantee, privilege_type
      from information_schema.role_table_grants
      where table_schema = 'public'
        and table_name = 'order_items'
        and grantee in ('anon', 'authenticated')
      order by grantee, privilege_type
    `);
    assert.equal(
      itemGrants.rows.some(
        (row) => row.privilege_type === "INSERT" || row.privilege_type === "DELETE",
      ),
      false,
      "INSERT/DELETE على order_items يجب أن تكون مسحوبة من anon وauthenticated",
    );

    const forbiddenGrants = await db.query<{
      table_name: string;
      privilege_type: string;
      grantee: string;
    }>(`
      select table_name, privilege_type, grantee
      from information_schema.role_table_grants
      where table_schema = 'public'
        and table_name in (
          'orders',
          'order_items',
          'order_status_history',
          'payment_proofs',
          'profiles',
          'wishlist_items',
          'store_settings'
        )
        and grantee in ('anon', 'authenticated')
        and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
      order by table_name, privilege_type
    `);
    const forbiddenByTable: Record<string, string[]> = {
      orders: ["INSERT", "DELETE"],
      order_items: ["INSERT", "DELETE"],
      order_status_history: ["INSERT", "UPDATE", "DELETE"],
      payment_proofs: ["INSERT", "DELETE"],
      profiles: ["INSERT", "DELETE"],
      wishlist_items: ["UPDATE"],
      store_settings: ["INSERT", "DELETE"],
    };
    for (const row of forbiddenGrants.rows) {
      assert.equal(
        forbiddenByTable[row.table_name]?.includes(row.privilege_type),
        false,
        `صلاحية ${row.privilege_type} غير مسموحة على ${row.table_name} لـ${row.grantee}`,
      );
      if (row.grantee === "anon") {
        assert.fail(`صلاحية ${row.privilege_type} غير مسموحة لـ anon على ${row.table_name}`);
      }
    }
    const itemUpdateGrant = await db.query<{ privilege_type: string }>(`
      select privilege_type
      from information_schema.role_table_grants
      where table_schema = 'public'
        and table_name = 'order_items'
        and grantee = 'authenticated'
        and privilege_type = 'UPDATE'
    `);
    assert.equal(itemUpdateGrant.rows.length, 1, "الإدارة تحتاج UPDATE على order_items");

    const buckets = await db.query<{
      id: string;
      public: boolean;
      file_size_limit: string;
      allowed_mime_types: string[];
    }>(`
      select id, public, file_size_limit::text, allowed_mime_types
      from storage.buckets
      order by id
    `);
    assert.deepEqual(
      buckets.rows.map((row) => [row.id, row.public, Number(row.file_size_limit)]),
      [
        ["category-images", true, 5242880],
        ["payment-proofs", false, 5242880],
        ["product-images", true, 5242880],
      ],
    );
    assert.deepEqual(buckets.rows.find((row) => row.id === "payment-proofs")?.allowed_mime_types, [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ]);

    const storagePolicies = await db.query<{ policyname: string; cmd: string }>(`
      select policyname, cmd
      from pg_policies
      where schemaname = 'storage'
      order by policyname
    `);
    assert.equal(storagePolicies.rows.length, 10);
    assert.equal(
      storagePolicies.rows.some(
        (row) => row.policyname === "payment_proofs_storage_insert_own_order",
      ),
      false,
    );
    assert.equal(
      storagePolicies.rows.some((row) => row.policyname === "payment_proofs_storage_admin_delete"),
      false,
    );

    const seeds = await db.query<{ categories: number; settings: number }>(`
      select
        (select count(*)::int from public.categories) as categories,
        (select count(*)::int from public.store_settings) as settings
    `);
    assert.deepEqual(seeds.rows[0], { categories: 3, settings: 1 });
  } finally {
    await db.close();
  }
});

test("ملفات migration مرتبة، وكل دالة تشير إلى جداول أُنشئت قبلها", () => {
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  assert.deepEqual(files, MIGRATION_FILES);

  const schema = readMigration("20261215120000_schema.sql");
  const tablePositions = new Map<string, number>();
  for (const match of schema.matchAll(/create table public\.([a-z_]+)/gi)) {
    tablePositions.set(match[1], match.index ?? -1);
  }

  const profilesPosition = tablePositions.get("profiles");
  const isAdminPosition = schema.search(/create or replace function public\.is_admin\s*\(/i);
  assert.ok(profilesPosition !== undefined);
  assert.ok(isAdminPosition > profilesPosition, "is_admin يجب أن تُعرَّف بعد جدول profiles");

  for (const match of schema.matchAll(
    /create or replace function public\.([a-z_]+)\s*\([\s\S]*?\$\$;/gi,
  )) {
    const functionName = match[1];
    const functionPosition = match.index ?? -1;
    const body = match[0];

    for (const reference of body.matchAll(/public\.([a-z_]+)/gi)) {
      const referencedName = reference[1];
      const referencedPosition = tablePositions.get(referencedName);
      if (referencedPosition === undefined) continue;

      assert.ok(
        referencedPosition < functionPosition,
        `الدالة ${functionName} تشير إلى الجدول ${referencedName} قبل إنشائه`,
      );
    }
  }
});

test("سلوك RLS والـtriggers والصلاحيات يعمل فعلياً عبر أدوار anon وauthenticated والمدير", async () => {
  const db = new PGlite({ extensions: { pgcrypto, pg_trgm } });

  async function expectReject(sql: string, params?: unknown[]) {
    await db.exec("savepoint sp;");
    try {
      await assert.rejects(db.query(sql, params));
    } finally {
      await db.exec("rollback to savepoint sp; release savepoint sp;");
    }
  }

  try {
    await db.exec(SUPABASE_SHIM);
    for (const file of MIGRATION_FILES) {
      await db.exec(`begin;\n${readMigration(file)}\ncommit;`);
    }

    const customerA = "11111111-1111-4111-8111-111111111111";
    const customerB = "22222222-2222-4222-8222-222222222222";
    const adminId = "33333333-3333-4333-8333-333333333333";

    // 1. on_auth_user_created + قصّ metadata في handle_new_user
    const longName = `  ${"أ".repeat(130)}  `;
    await db.query(
      `insert into auth.users (id, raw_user_meta_data) values ($1, $2), ($3, $4), ($5, $6)`,
      [
        customerA,
        JSON.stringify({ full_name: longName, phone: "  77712345678901234567890  " }),
        customerB,
        JSON.stringify({ full_name: "سارة" }),
        adminId,
        JSON.stringify({ full_name: "المديرة" }),
      ],
    );
    await db.query(`update public.profiles set role = 'admin' where id = $1`, [adminId]);

    const profiles = await db.query<{
      id: string;
      full_name: string;
      phone: string | null;
      role: string;
    }>(`select id, full_name, phone, role::text from public.profiles order by id`);
    assert.equal(profiles.rows.length, 3);
    assert.equal(profiles.rows[0].full_name.length, 120);
    assert.equal(profiles.rows[0].phone?.length, 20);
    assert.equal(profiles.rows[0].role, "customer");
    assert.equal(profiles.rows[2].role, "admin");

    // إعداد كتالوج وطلب وإيصال عبر الخادم (postgres / service_role)
    const catRes = await db.query<{ id: string }>(
      `select id from public.categories where slug = 'abayas' limit 1`,
    );
    const categoryId = catRes.rows[0].id;

    const prodPub = await db.query<{ id: string }>(
      `insert into public.products (category_id, slug, name, price, stock_quantity, is_published, is_active)
       values ($1, 'abaya-silk', 'عباية حرير', 25000, 5, true, true)
       returning id`,
      [categoryId],
    );
    const prodDraft = await db.query<{ id: string }>(
      `insert into public.products (category_id, slug, name, price, stock_quantity, is_published, is_active)
       values ($1, 'abaya-draft', 'عباية مسودة', 30000, 3, false, true)
       returning id`,
      [categoryId],
    );
    const publishedProductId = prodPub.rows[0].id;
    const draftProductId = prodDraft.rows[0].id;

    const orderA = await db.query<{ id: string }>(
      `insert into public.orders (
         user_id, customer_name, customer_phone, shipping_address,
         subtotal, shipping_fee, discount_total, total, payment_method
       ) values ($1, 'أمل', '777000111', 'صنعاء', 50000, 2000, 0, 52000, 'bank_transfer')
       returning id`,
      [customerA],
    );
    const orderAId = orderA.rows[0].id;

    await db.query(
      `insert into public.order_items (order_id, product_id, product_name, unit_price, quantity)
       values ($1, $2, 'عباية حرير', 25000, 2)`,
      [orderAId, publishedProductId],
    );

    const orderCancelled = await db.query<{ id: string }>(
      `insert into public.orders (
         user_id, customer_name, customer_phone, shipping_address,
         subtotal, shipping_fee, discount_total, total, payment_method, status
       ) values ($1, 'أمل', '777000111', 'صنعاء', 25000, 0, 0, 25000, 'bank_transfer', 'cancelled')
       returning id`,
      [customerA],
    );

    // 2. prepare_payment_proof_insert يفرض pending ويصفر حقول المراجعة ويرفض الطلب الملغى أو المسار المخالف
    const proofPathA = `${customerA}/${orderAId}/receipt-1.png`;
    await db.query(
      `insert into storage.objects (bucket_id, name, owner) values
       ('payment-proofs', $1, $2),
       ('payment-proofs', $3, $4)`,
      [proofPathA, customerA, `${customerB}/${orderAId}/other.png`, customerB],
    );

    const insertedProof = await db.query<{
      id: string;
      status: string;
      reviewed_by: string | null;
      reviewed_at: string | null;
      review_note: string | null;
    }>(
      `insert into public.payment_proofs (
         order_id, uploaded_by, storage_path, file_name, mime_type, file_size,
         status, reviewed_by, reviewed_at, review_note
       ) values ($1, $2, $3, 'receipt-1.png', 'image/png', 1024, 'approved', $4, now(), 'مزوّر')
       returning id, status::text, reviewed_by, reviewed_at::text, review_note`,
      [orderAId, customerA, proofPathA, adminId],
    );
    assert.equal(insertedProof.rows[0].status, "pending");
    assert.equal(insertedProof.rows[0].reviewed_by, null);
    assert.equal(insertedProof.rows[0].reviewed_at, null);
    assert.equal(insertedProof.rows[0].review_note, null);

    await db.exec("begin;");
    await expectReject(
      `insert into public.payment_proofs (order_id, uploaded_by, storage_path, file_name, mime_type, file_size)
       values ($1, $2, $3, 'receipt.png', 'image/png', 1024)`,
      [
        orderCancelled.rows[0].id,
        customerA,
        `${customerA}/${orderCancelled.rows[0].id}/receipt.png`,
      ],
    );
    await expectReject(
      `insert into public.payment_proofs (order_id, uploaded_by, storage_path, file_name, mime_type, file_size)
       values ($1, $2, $3, 'receipt.png', 'image/png', 1024)`,
      [orderAId, customerB, `${customerB}/${orderAId}/receipt.png`],
    );
    await expectReject(`delete from public.orders where id = $1`, [orderAId]);
    await expectReject(`delete from public.order_items where order_id = $1`, [orderAId]);
    await expectReject(`delete from public.order_status_history where order_id = $1`, [orderAId]);
    await expectReject(`delete from public.payment_proofs where order_id = $1`, [orderAId]);
    await db.exec("rollback;");

    // 3. دور anon: يقرأ المنشور النشط فقط ويُمنع من أي قراءة خاصة أو كتابة
    await db.exec("begin; set local role anon;");
    const anonProducts = await db.query<{ slug: string }>(`select slug from public.products`);
    assert.deepEqual(
      anonProducts.rows.map((r) => r.slug),
      ["abaya-silk"],
    );
    await expectReject(`select id from public.orders`);
    await expectReject(`select id from public.profiles`);
    await expectReject(
      `insert into public.categories (department, slug, name) values ('abayas', 'x', 'x')`,
    );
    await expectReject(
      `insert into public.orders (customer_name, customer_phone, shipping_address, subtotal, total, payment_method) values ('x', '1', 'x', 0, 0, 'cod')`,
    );
    const anonStorage = await db.query(
      `select id from storage.objects where bucket_id = 'payment-proofs'`,
    );
    assert.equal(anonStorage.rows.length, 0);
    await db.exec("rollback;");

    // 4. دور authenticated (customerA): صلاحياته وحدود عزله
    await db.exec(`begin; set local role authenticated;`);
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [customerA]);

    const ownProfile = await db.query<{ id: string }>(`select id from public.profiles`);
    assert.deepEqual(
      ownProfile.rows.map((r) => r.id),
      [customerA],
    );

    await db.query(`update public.profiles set full_name = 'أمل المحدثة' where id = $1`, [
      customerA,
    ]);
    await expectReject(`update public.profiles set role = 'admin' where id = $1`, [customerA]);
    await expectReject(`update public.profiles set created_at = now() where id = $1`, [customerA]);
    const crossUpdate = await db.query(
      `update public.profiles set full_name = 'اختراق' where id = $1 returning id`,
      [customerB],
    );
    assert.equal(crossUpdate.rows.length, 0);

    await db.query(`insert into public.wishlist_items (user_id, product_id) values ($1, $2)`, [
      customerA,
      publishedProductId,
    ]);
    await expectReject(`insert into public.wishlist_items (user_id, product_id) values ($1, $2)`, [
      customerA,
      draftProductId,
    ]);
    await expectReject(
      `insert into public.orders (user_id, customer_name, customer_phone, shipping_address, subtotal, total, payment_method) values ($1, 'a', '1', 'x', 0, 0, 'cod')`,
      [customerA],
    );
    await expectReject(
      `insert into public.order_items (order_id, product_name, unit_price, quantity) values ($1, 'x', 100, 1)`,
      [orderAId],
    );
    await expectReject(
      `insert into public.payment_proofs (order_id, uploaded_by, storage_path, file_name, mime_type, file_size) values ($1, $2, $3, 'x.png', 'image/png', 100)`,
      [orderAId, customerA, `${customerA}/${orderAId}/x.png`],
    );
    await expectReject(
      `insert into storage.objects (bucket_id, name, owner) values ('payment-proofs', $1, $2)`,
      [`${customerA}/${orderAId}/direct.png`, customerA],
    );

    const visibleProofObjects = await db.query<{ name: string }>(
      `select name from storage.objects where bucket_id = 'payment-proofs'`,
    );
    assert.deepEqual(
      visibleProofObjects.rows.map((r) => r.name),
      [proofPathA],
    );
    await db.exec("rollback;");

    // 5. دور authenticated (customerB): لا يرى طلبات أو إيصالات customerA
    await db.exec(`begin; set local role authenticated;`);
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [customerB]);
    assert.equal((await db.query(`select id from public.orders`)).rows.length, 0);
    assert.equal((await db.query(`select id from public.order_items`)).rows.length, 0);
    assert.equal((await db.query(`select id from public.payment_proofs`)).rows.length, 0);
    await db.exec("rollback;");

    // 6. دور authenticated (admin): إدارة الكتالوج، التحقق من orders_enforce_totals، واعتماد الإيصال
    await db.exec(`begin; set local role authenticated;`);
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);

    assert.equal((await db.query(`select id from public.products`)).rows.length, 2);
    await db.query(`update public.orders set status = 'confirmed' where id = $1`, [orderAId]);
    const history = await db.query<{ status: string; changed_by: string | null }>(
      `select status::text, changed_by from public.order_status_history where order_id = $1 order by created_at asc`,
      [orderAId],
    );
    assert.equal(history.rows.length, 2);
    assert.equal(history.rows[1].status, "confirmed");
    assert.equal(history.rows[1].changed_by, adminId);

    // تحديث الإجمالي بقيمة لا تطابق order_items (50000) يُرفض، والقيمة المطابقة تُقبل
    await expectReject(`update public.orders set subtotal = 1000, total = 3000 where id = $1`, [
      orderAId,
    ]);
    await db.query(`update public.orders set discount_total = 5000, total = 47000 where id = $1`, [
      orderAId,
    ]);
    await db.query(
      `update public.payment_proofs set status = 'approved', reviewed_by = $1 where id = $2`,
      [adminId, insertedProof.rows[0].id],
    );

    // حتى الإدارة لا تستطيع إدراج order_items مباشرة أو حذف الطلبات أو رفع payment-proofs مباشرة
    await expectReject(
      `insert into public.order_items (order_id, product_name, unit_price, quantity) values ($1, 'x', 100, 1)`,
      [orderAId],
    );
    await expectReject(`delete from public.orders where id = $1`, [orderAId]);
    await expectReject(
      `insert into storage.objects (bucket_id, name, owner) values ('payment-proofs', $1, $2)`,
      [`${adminId}/${orderAId}/admin.png`, adminId],
    );
    await db.query(
      `insert into storage.objects (bucket_id, name, owner) values ('product-images', 'abaya-1.webp', $1)`,
      [adminId],
    );
    await db.exec("rollback;");
  } finally {
    await db.close();
  }
});
