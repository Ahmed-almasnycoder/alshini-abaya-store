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
  "20261218230000_phase6_cart_orders.sql",
  "20261220120000_admin_product_sort_order.sql",
  "20261222100000_catalog_redesign_phase1.sql",
  "20261226120000_admin_orders.sql",
  "20261226210000_category_link_url.sql",
  "20261228210000_add_wide_abayas_category.sql",
  "20261229170000_store_settings_links.sql",
  "20261230120000_add_daraa_department.sql",
  "20261230190000_product_image_color.sql",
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
        "cart_items",
        "carts",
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
        "create_manual_order_atomic",
        "create_order_atomic",
        "enforce_guest_cod_only",
        "enforce_order_totals",
        "guard_order_writes",
        "handle_new_user",
        "is_admin",
        "merge_guest_cart_atomic",
        "prepare_payment_proof_insert",
        "prevent_order_audit_delete",
        "prevent_profile_role_escalation",
        "record_order_status_change",
        "set_updated_at",
        "transition_order_status_atomic",
        "validate_cart_item",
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
    assert.equal(triggers.rows.length, 19);
    assert.ok(triggers.rows.some((row) => row.tgname === "orders_enforce_totals"));
    assert.ok(triggers.rows.some((row) => row.tgname === "orders_enforce_guest_cod_only"));
    assert.ok(triggers.rows.some((row) => row.tgname === "orders_guard_writes"));
    assert.ok(triggers.rows.some((row) => row.tgname === "cart_items_validate_product_variant"));
    assert.ok(triggers.rows.some((row) => row.tgname === "payment_proofs_prepare_insert"));
    assert.ok(triggers.rows.some((row) => row.tgname === "profiles_prevent_role_escalation"));

    const sortOrderColumn = await db.query<{
      data_type: string;
      is_nullable: string;
      column_default: string | null;
    }>(`
      select data_type, is_nullable, column_default
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'products'
        and column_name = 'sort_order'
    `);
    assert.deepEqual(sortOrderColumn.rows, [
      { data_type: "integer", is_nullable: "NO", column_default: "0" },
    ]);

    const sortOrderConstraint = await db.query<{ definition: string }>(`
      select pg_get_constraintdef(oid) as definition
      from pg_constraint
      where conname = 'products_sort_order_non_negative'
    `);
    assert.equal(sortOrderConstraint.rows.length, 1);
    assert.match(sortOrderConstraint.rows[0].definition, /sort_order >= 0/);

    const sortOrderIndex = await db.query<{ indexdef: string }>(`
      select indexdef
      from pg_indexes
      where schemaname = 'public'
        and tablename = 'products'
        and indexname = 'products_sort_order_idx'
    `);
    assert.equal(sortOrderIndex.rows.length, 1);
    assert.match(sortOrderIndex.rows[0].indexdef, /sort_order/);
    assert.match(sortOrderIndex.rows[0].indexdef, /created_at DESC/i);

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
    assert.equal(policies.rows[0].count, 31);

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
    assert.deepEqual(seeds.rows[0], { categories: 16, settings: 1 });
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
    // تغيير حالة الطلب مباشرة مرفوض؛ المسار المعتمد هو الإجراء الذري.
    await expectReject(`update public.orders set status = 'confirmed' where id = $1`, [orderAId]);
    await db.query(`select public.transition_order_status_atomic($1, 'confirmed')`, [orderAId]);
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

test("Phase 6.1: السلة المستمرة، حالة returned، خصم المخزون، منع التكرار، دمج السلال، وصلاحيات SECURITY DEFINER", async () => {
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

    // 1. التحقق من وجود قيمة returned في order_status
    const enumValues = await db.query<{ enumlabel: string }>(`
      select e.enumlabel
      from pg_enum e
      join pg_type t on t.oid = e.enumtypid
      join pg_namespace n on n.oid = t.typnamespace
      where n.nspname = 'public' and t.typname = 'order_status'
      order by e.enumsortorder
    `);
    assert.deepEqual(
      enumValues.rows.map((r) => r.enumlabel),
      ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"],
    );

    // 2. التحقق من أن كل دوال SECURITY DEFINER تملك search_path = ''
    const secDefFns = await db.query<{ proname: string; proconfig: string[] | null }>(`
      select p.proname, p.proconfig
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and p.prosecdef = true
      order by p.proname
    `);
    assert.ok(secDefFns.rows.length >= 8);
    for (const fn of secDefFns.rows) {
      assert.ok(
        fn.proconfig?.some((entry) => /^search_path=(""|''|)$/.test(entry)),
        `الدالة SECURITY DEFINER ${fn.proname} يجب أن تملك search_path = '' (الفعلي: ${JSON.stringify(fn.proconfig)})`,
      );
    }

    // 3. إعداد بيانات اختبار (مستخدمون، تصنيف، منتجات، متغيرات، إعدادات شحن)
    const userA = "11111111-1111-4111-8111-111111111111";
    const userB = "22222222-2222-4222-8222-222222222222";
    const userDel = "44444444-4444-4444-8444-444444444444";
    const adminId = "33333333-3333-4333-8333-333333333333";
    const guestHashA = "a".repeat(64);
    const guestHashB = "b".repeat(64);

    await db.query(
      `insert into auth.users (id, raw_user_meta_data) values ($1, '{}'::jsonb), ($2, '{}'::jsonb), ($3, '{}'::jsonb), ($4, '{}'::jsonb)`,
      [userA, userB, userDel, adminId],
    );
    await db.query(`update public.profiles set role = 'admin' where id = $1`, [adminId]);
    await db.query(
      `update public.store_settings set shipping_fee = 2000, free_shipping_threshold = 50000 where id = true`,
    );

    const cat = await db.query<{ id: string }>(
      `select id from public.categories where slug = 'abayas' limit 1`,
    );
    const categoryId = cat.rows[0].id;

    // منتج بسيط بلا متغيرات (مخزون 5)
    const prodSimple = (
      await db.query<{ id: string }>(
        `insert into public.products (category_id, slug, name, price, stock_quantity, is_published, is_active)
         values ($1, 'perfume-oud', 'عطر عود', 15000, 5, true, true) returning id`,
        [categoryId],
      )
    ).rows[0].id;

    // منتج بمتغيرات (مخزون المتغير 3، price_delta = 5000)
    const prodVar = (
      await db.query<{ id: string }>(
        `insert into public.products (category_id, slug, name, price, stock_quantity, is_published, is_active)
         values ($1, 'abaya-luxury', 'عباية فاخرة', 25000, 0, true, true) returning id`,
        [categoryId],
      )
    ).rows[0].id;
    const varM = (
      await db.query<{ id: string }>(
        `insert into public.product_variants (product_id, size, color_name, price_delta, stock_quantity, is_active)
         values ($1, 'M', 'أسود', 5000, 3, true) returning id`,
        [prodVar],
      )
    ).rows[0].id;

    // منتج غير منشور ومنتج نافد المخزون
    const prodDraft = (
      await db.query<{ id: string }>(
        `insert into public.products (category_id, slug, name, price, stock_quantity, is_published, is_active)
         values ($1, 'draft-item', 'مسودة', 10000, 5, false, true) returning id`,
        [categoryId],
      )
    ).rows[0].id;
    const prodZero = (
      await db.query<{ id: string }>(
        `insert into public.products (category_id, slug, name, price, stock_quantity, is_published, is_active)
         values ($1, 'sold-out', 'نافد', 10000, 0, true, true) returning id`,
        [categoryId],
      )
    ).rows[0].id;

    // 4. منع anon وauthenticated من تنفيذ دوال SECURITY DEFINER الحساسة أو وصول anon للسلة
    await db.exec("begin; set local role anon;");
    await expectReject(`select id from public.carts`);
    await expectReject(`select id from public.cart_items`);
    await expectReject(
      `select public.create_order_atomic(null, $1, 'idem-key-1234567890', 'زائر', '777', null, 'صنعاء', null, null, 'cod', '[]'::jsonb)`,
      [guestHashA],
    );
    await expectReject(`select public.merge_guest_cart_atomic($1, $2)`, [userA, guestHashA]);
    await db.exec("rollback;");

    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userA]);
    await expectReject(
      `select public.create_order_atomic($1, null, 'idem-key-1234567890', 'أمل', '777', null, 'صنعاء', null, null, 'cod', '[]'::jsonb)`,
      [userA],
    );
    await expectReject(`select public.merge_guest_cart_atomic($1, $2)`, [userA, guestHashA]);
    // العميل لا يستطيع إنشاء سلة لمستخدم آخر أو وضع guest_token_hash
    await expectReject(`insert into public.carts (user_id) values ($1)`, [userB]);
    await expectReject(`insert into public.carts (user_id, guest_token_hash) values ($1, $2)`, [
      userA,
      guestHashA,
    ]);
    await expectReject(`insert into public.carts (guest_token_hash) values ($1)`, [guestHashA]);
    // العميل ينشئ سلته ويدير بنودها فقط
    const ownCartId = (
      await db.query<{ id: string }>(
        `insert into public.carts (user_id) values ($1) returning id`,
        [userA],
      )
    ).rows[0].id;
    // validate_cart_item يرفض: منتج غير منشور، منتج بمتغيرات بدون variant_id، أو متغير لمنتج آخر
    await expectReject(
      `insert into public.cart_items (cart_id, product_id, quantity) values ($1, $2, 1)`,
      [ownCartId, prodDraft],
    );
    await expectReject(
      `insert into public.cart_items (cart_id, product_id, quantity) values ($1, $2, 1)`,
      [ownCartId, prodVar],
    );
    await expectReject(
      `insert into public.cart_items (cart_id, product_id, variant_id, quantity) values ($1, $2, $3, 1)`,
      [ownCartId, prodSimple, varM],
    );
    await db.query(
      `insert into public.cart_items (cart_id, product_id, variant_id, quantity) values ($1, $2, $3, 2)`,
      [ownCartId, prodVar, varM],
    );
    await db.exec("rollback;");

    // 5. اختبار دمج السلال (merge_guest_cart_atomic): جمع، قصّ حسب المخزون، تخطي نافد/غير متاح، حذف سلة الزائر
    await db.query(`insert into public.carts (user_id) values ($1)`, [userA]);
    const userACartId = (
      await db.query<{ id: string }>(`select id from public.carts where user_id = $1`, [userA])
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, product_id, variant_id, quantity) values ($1, $2, $3, 2)`,
      [userACartId, prodVar, varM],
    );

    const guestCartId = (
      await db.query<{ id: string }>(
        `insert into public.carts (guest_token_hash) values ($1) returning id`,
        [guestHashA],
      )
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, product_id, variant_id, quantity) values
       ($1, $2, $3, 2),
       ($1, $4, null, 2),
       ($1, $5, null, 1)`,
      [guestCartId, prodVar, varM, prodSimple, prodZero],
    );

    const mergeRes = (
      await db.query<{
        res: {
          merged_count: number;
          capped_count: number;
          skipped_count: number;
          user_cart_id: string;
        };
      }>(`select public.merge_guest_cart_atomic($1, $2) as res`, [userA, guestHashA])
    ).rows[0].res;
    assert.equal(mergeRes.merged_count, 2);
    assert.equal(mergeRes.capped_count, 1); // prodVar: 2 + 2 -> مقصوصة إلى مخزون 3
    assert.equal(mergeRes.skipped_count, 1); // prodZero: مخزون 0
    assert.equal(mergeRes.user_cart_id, userACartId);

    const mergedLines = await db.query<{ product_id: string; quantity: number }>(
      `select product_id, quantity from public.cart_items where cart_id = $1 order by quantity desc`,
      [userACartId],
    );
    assert.deepEqual(mergedLines.rows, [
      { product_id: prodVar, quantity: 3 },
      { product_id: prodSimple, quantity: 2 },
    ]);
    const guestCartAfter = await db.query(`select id from public.carts where id = $1`, [
      guestCartId,
    ]);
    assert.equal(guestCartAfter.rows.length, 0);

    // 6. اختبار create_order_atomic: الزائر COD فقط، رفض الكميات السالبة قبل التجميع، خصم المخزون، منع التكرار
    await db.exec("begin;");
    // زائر بتحويل بنكي -> مرفوض
    await expectReject(
      `select public.create_order_atomic(null, $1, 'guest-bank-123456', 'زائر', '777111222', null, 'صنعاء', null, null, 'bank_transfer', $2::jsonb)`,
      [guestHashB, JSON.stringify([{ product_id: prodSimple, quantity: 1 }])],
    );
    // كمية سالبة مع كمية موجبة لإخفائها بالتجميع -> مرفوضة!
    await expectReject(
      `select public.create_order_atomic(null, $1, 'guest-neg-1234567', 'زائر', '777111222', null, 'صنعاء', null, null, 'cod', $2::jsonb)`,
      [
        guestHashB,
        JSON.stringify([
          { product_id: prodSimple, quantity: -2 },
          { product_id: prodSimple, quantity: 3 },
        ]),
      ],
    );
    // كمية كسرية -> مرفوضة!
    await expectReject(
      `select public.create_order_atomic(null, $1, 'guest-flt-1234567', 'زائر', '777111222', null, 'صنعاء', null, null, 'cod', $2::jsonb)`,
      [guestHashB, JSON.stringify([{ product_id: prodSimple, quantity: 1.5 }])],
    );
    // نقص مخزون أحد البنود يتراجع عن خصم البند الأول بالكامل
    await expectReject(
      `select public.create_order_atomic(null, $1, 'guest-oos-1234567', 'زائر', '777111222', null, 'صنعاء', null, null, 'cod', $2::jsonb)`,
      [
        guestHashB,
        JSON.stringify([
          { product_id: prodSimple, quantity: 2 },
          { product_id: prodVar, variant_id: varM, quantity: 10 },
        ]),
      ],
    );
    const simpleStockUnchanged = (
      await db.query<{ stock_quantity: number }>(
        `select stock_quantity from public.products where id = $1`,
        [prodSimple],
      )
    ).rows[0].stock_quantity;
    assert.equal(simpleStockUnchanged, 5);
    await db.exec("rollback;");

    // طلب زائر ناجح مع حقن سعر وهمي في JSON (يُتجاهل كلياً) وبنود مكررة تُجمع
    const guestCartB = (
      await db.query<{ id: string }>(
        `insert into public.carts (guest_token_hash) values ($1) returning id`,
        [guestHashB],
      )
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, product_id, quantity) values ($1, $2, 2)`,
      [guestCartB, prodSimple],
    );

    const guestOrder = (
      await db.query<{
        res: {
          order_id: string;
          subtotal: number;
          shipping_fee: number;
          total: number;
          is_duplicate: boolean;
        };
      }>(
        `select public.create_order_atomic(null, $1, 'guest-ok-12345678', 'زائر كريم', '777111222', null, 'صنعاء', 'صنعاء', null, 'cod', $2::jsonb, $3, $1) as res`,
        [
          guestHashB,
          JSON.stringify([
            { product_id: prodSimple, quantity: 1, unit_price: 1 },
            { product_id: prodSimple, quantity: 1, price: 1 },
          ]),
          guestCartB,
        ],
      )
    ).rows[0].res;
    assert.equal(guestOrder.is_duplicate, false);
    assert.equal(guestOrder.subtotal, 30000); // 15000 * 2 (تجاهل السعر المزوّر)
    assert.equal(guestOrder.shipping_fee, 2000); // أقل من 50000
    assert.equal(guestOrder.total, 32000);

    // إعادة الإرسال بنفس idempotency_key -> يعيد نفس الطلب دون خصم مخزون إضافي
    const dupOrder = (
      await db.query<{ res: { order_id: string; is_duplicate: boolean } }>(
        `select public.create_order_atomic(null, $1, 'guest-ok-12345678', 'زائر كريم', '777111222', null, 'صنعاء', 'صنعاء', null, 'cod', $2::jsonb) as res`,
        [guestHashB, JSON.stringify([{ product_id: prodSimple, quantity: 1 }])],
      )
    ).rows[0].res;
    assert.equal(dupOrder.is_duplicate, true);
    assert.equal(dupOrder.order_id, guestOrder.order_id);

    // إعادة استخدام نفس المفتاح من مستخدم آخر -> مرفوضة!
    await db.exec("begin;");
    await expectReject(
      `select public.create_order_atomic($1, null, 'guest-ok-12345678', 'أمل', '777000000', null, 'عدن', null, null, 'cod', $2::jsonb)`,
      [userA, JSON.stringify([{ product_id: prodSimple, quantity: 1 }])],
    );
    await db.exec("rollback;");

    // التحقق من خصم المخزون وتفريغ سلة الزائر مرة واحدة فقط
    assert.equal(
      (
        await db.query<{ stock_quantity: number }>(
          `select stock_quantity from public.products where id = $1`,
          [prodSimple],
        )
      ).rows[0].stock_quantity,
      3,
    );
    assert.equal(
      (await db.query(`select id from public.cart_items where cart_id = $1`, [guestCartB])).rows
        .length,
      0,
    );

    // التحقق من أن orders_enforce_totals ينجح على الطلب المنشأ، وأن حالة returned مسموحة وتُسجَّل بالتدقيق
    await db.exec("begin;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);
    for (const nextStatus of ["confirmed", "processing", "shipped", "delivered", "returned"]) {
      await db.query(
        `select public.transition_order_status_atomic($1, $2::public.order_status)`,
        [guestOrder.order_id, nextStatus],
      );
    }
    await db.exec("commit;");
    await db.query(`update public.orders set discount_total = 1000, total = 31000 where id = $1`, [
      guestOrder.order_id,
    ]);
    const hist = await db.query<{ status: string }>(
      `select status::text from public.order_status_history where order_id = $1`,
      [guestOrder.order_id],
    );
    assert.deepEqual(
      hist.rows.map((r) => r.status).sort(),
      ["confirmed", "delivered", "pending", "processing", "returned", "shipped"],
    );
    // طلب المتجر خُصم عند الإنشاء؛ الانتقال إلى processing لم يخصم مرة ثانية، وreturned لا يعيد المخزون.
    assert.equal(
      (
        await db.query<{ stock_quantity: number }>(
          `select stock_quantity from public.products where id = $1`,
          [prodSimple],
        )
      ).rows[0].stock_quantity,
      3,
    );

    // 7. طلب تحويل بنكي للعميل المسجّل (شحن مجاني فوق 50000) ثم حذف المستخدم (ON DELETE SET NULL لا ينكسر!)
    const bankOrder = (
      await db.query<{
        res: { order_id: string; subtotal: number; shipping_fee: number; total: number };
      }>(
        `select public.create_order_atomic($1, null, 'user-bank-1234567', 'عميلة محذوفة', '777999888', null, 'تعز', null, null, 'bank_transfer', $2::jsonb) as res`,
        [userDel, JSON.stringify([{ product_id: prodVar, variant_id: varM, quantity: 2 }])],
      )
    ).rows[0].res;
    assert.equal(bankOrder.subtotal, 60000); // (25000 + 5000) * 2
    assert.equal(bankOrder.shipping_fee, 0); // >= 50000
    assert.equal(bankOrder.total, 60000);

    // محاولة تحويل طلب مستخدم موجود إلى طلب زائر مع بقاء bank_transfer -> مرفوضة!
    await db.exec("begin;");
    await expectReject(`update public.orders set user_id = null where id = $1`, [
      bankOrder.order_id,
    ]);
    await expectReject(`update public.orders set guest_access_token_hash = $1 where id = $2`, [
      guestHashA,
      bankOrder.order_id,
    ]);
    await db.exec("rollback;");

    // حذف المستخدم: يجب ألا يُفشله orders_enforce_guest_cod_only
    await db.query(`delete from auth.users where id = $1`, [userDel]);
    const orphanOrder = (
      await db.query<{ user_id: string | null; payment_method: string }>(
        `select user_id, payment_method::text from public.orders where id = $1`,
        [bankOrder.order_id],
      )
    ).rows[0];
    assert.equal(orphanOrder.user_id, null);
    assert.equal(orphanOrder.payment_method, "bank_transfer");
    // لكن تعديل طلب زائر لتحويل بنكي لاحقاً مرفوض!
    await db.exec("begin;");
    await expectReject(`update public.orders set payment_method = 'bank_transfer' where id = $1`, [
      guestOrder.order_id,
    ]);
    await db.exec("rollback;");
  } finally {
    await db.close();
  }
});

test("Phase 6.2: عزل RLS لسلات المستخدمين ومنع كتابة الزائر ودمج service_role", async () => {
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

    const userA = "11111111-1111-4111-8111-111111111111";
    const userB = "22222222-2222-4222-8222-222222222222";
    const guestHash = "c".repeat(64);

    await db.query(
      `insert into auth.users (id, raw_user_meta_data) values ($1, '{}'::jsonb), ($2, '{}'::jsonb)`,
      [userA, userB],
    );

    const categoryId = (
      await db.query<{ id: string }>(
        `select id from public.categories where slug = 'abayas' limit 1`,
      )
    ).rows[0].id;
    const productId = (
      await db.query<{ id: string }>(
        `insert into public.products (category_id, slug, name, price, stock_quantity, is_published, is_active)
         values ($1, 'cart-rls-item', 'منتج اختبار السلة', 10000, 20, true, true) returning id`,
        [categoryId],
      )
    ).rows[0].id;

    // 1. anon لا يقرأ ولا يكتب في carts أو cart_items
    await db.exec("begin; set local role anon;");
    await expectReject(`select id from public.carts`);
    await expectReject(`select id from public.cart_items`);
    await expectReject(`insert into public.carts (guest_token_hash) values ($1)`, [guestHash]);
    await expectReject(
      `insert into public.cart_items (cart_id, product_id, quantity) values (gen_random_uuid(), $1, 1)`,
      [productId],
    );
    await expectReject(`update public.carts set updated_at = now()`);
    await expectReject(`delete from public.cart_items`);
    await db.exec("rollback;");

    // 2. المستخدم A ينشئ سلته وبنداً
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userA]);
    const cartA = (
      await db.query<{ id: string }>(
        `insert into public.carts (user_id) values ($1) returning id`,
        [userA],
      )
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, product_id, quantity) values ($1, $2, 2)`,
      [cartA, productId],
    );
    await db.exec("commit;");

    // 3. المستخدم B لا يرى سلة A ولا يعدّلها ولا يستطيع الكتابة فيها
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [userB]);
    assert.equal((await db.query(`select id from public.carts`)).rows.length, 0);
    assert.equal((await db.query(`select id from public.cart_items`)).rows.length, 0);
    const updateA = await db.query(
      `update public.carts set updated_at = now() where id = $1 returning id`,
      [cartA],
    );
    assert.equal(updateA.rows.length, 0);
    const deleteA = await db.query(
      `delete from public.cart_items where cart_id = $1 returning id`,
      [cartA],
    );
    assert.equal(deleteA.rows.length, 0);
    await expectReject(`insert into public.carts (user_id) values ($1)`, [userA]);
    await expectReject(
      `insert into public.cart_items (cart_id, product_id, quantity) values ($1, $2, 1)`,
      [cartA, productId],
    );
    const cartB = (
      await db.query<{ id: string }>(
        `insert into public.carts (user_id) values ($1) returning id`,
        [userB],
      )
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, product_id, quantity) values ($1, $2, 5)`,
      [cartB, productId],
    );
    const visibleCarts = await db.query<{ id: string }>(`select id from public.carts order by id`);
    assert.deepEqual(
      visibleCarts.rows.map((row) => row.id),
      [cartB],
    );
    await db.exec("rollback;");

    // 4. service_role يدمج سلة الزائر في سلة A ثم لا يتكرر الدمج
    const guestCart = (
      await db.query<{ id: string }>(
        `insert into public.carts (guest_token_hash) values ($1) returning id`,
        [guestHash],
      )
    ).rows[0].id;
    await db.query(
      `insert into public.cart_items (cart_id, product_id, quantity) values ($1, $2, 1)`,
      [guestCart, productId],
    );

    await db.exec("begin; set local role service_role;");
    const mergeRes = (
      await db.query<{
        res: {
          merged_count: number;
          capped_count: number;
          skipped_count: number;
          user_cart_id: string | null;
        };
      }>(`select public.merge_guest_cart_atomic($1, $2) as res`, [userA, guestHash])
    ).rows[0].res;
    await db.exec("commit;");
    assert.equal(mergeRes.merged_count, 1);
    assert.equal(mergeRes.capped_count, 0);
    assert.equal(mergeRes.skipped_count, 0);
    assert.equal(mergeRes.user_cart_id, cartA);

    const mergedQty = await db.query<{ quantity: number }>(
      `select quantity from public.cart_items where cart_id = $1 and product_id = $2`,
      [cartA, productId],
    );
    assert.deepEqual(mergedQty.rows, [{ quantity: 3 }]);
    assert.equal(
      (await db.query(`select id from public.carts where id = $1`, [guestCart])).rows.length,
      0,
    );

    await db.exec("begin; set local role service_role;");
    const secondMerge = (
      await db.query<{
        res: { merged_count: number; user_cart_id: string | null };
      }>(`select public.merge_guest_cart_atomic($1, $2) as res`, [userA, guestHash])
    ).rows[0].res;
    await db.exec("commit;");
    assert.equal(secondMerge.merged_count, 0);
    assert.equal(secondMerge.user_cart_id, null);
  } finally {
    await db.close();
  }
});

test("لوحة إدارة المنتجات: RLS للكتالوج والصور وStorage تمنع الكتابة لغير الأدمن وتحمي القراءة العامة", async () => {
  const db = new PGlite({ extensions: { pgcrypto, pg_trgm } });

  async function expectReject(sql: string, params?: unknown[]) {
    await db.exec("savepoint sp;");
    try {
      await assert.rejects(db.query(sql, params));
    } finally {
      await db.exec("rollback to savepoint sp; release savepoint sp;");
    }
  }

  async function expectNoRowsAffected(sql: string, params?: unknown[]) {
    await db.exec("savepoint sp;");
    try {
      const result = await db.query(sql, params);
      assert.equal(result.rows.length, 0);
    } finally {
      await db.exec("rollback to savepoint sp; release savepoint sp;");
    }
  }

  try {
    await db.exec(SUPABASE_SHIM);
    for (const file of MIGRATION_FILES) {
      await db.exec(`begin;\n${readMigration(file)}\ncommit;`);
    }

    const customerId = "11111111-1111-4111-8111-111111111111";
    const adminId = "33333333-3333-4333-8333-333333333333";
    await db.query(
      `insert into auth.users (id, raw_user_meta_data) values ($1, '{}'::jsonb), ($2, '{}'::jsonb)`,
      [customerId, adminId],
    );
    await db.query(`update public.profiles set role = 'admin' where id = $1`, [adminId]);

    const categoryId = (
      await db.query<{ id: string }>(
        `select id from public.categories where slug = 'abayas' limit 1`,
      )
    ).rows[0].id;

    const publishedId = (
      await db.query<{ id: string }>(
        `insert into public.products
           (category_id, slug, name, price, stock_quantity, sort_order, is_published, is_active)
         values ($1, 'admin-pub', 'عباية منشورة', 20000, 5, 3, true, true)
         returning id`,
        [categoryId],
      )
    ).rows[0].id;
    const draftId = (
      await db.query<{ id: string }>(
        `insert into public.products
           (category_id, slug, name, price, stock_quantity, is_published, is_active)
         values ($1, 'admin-draft', 'عباية مسودة', 25000, 5, false, true)
         returning id`,
        [categoryId],
      )
    ).rows[0].id;
    const inactiveId = (
      await db.query<{ id: string }>(
        `insert into public.products
           (category_id, slug, name, price, stock_quantity, is_published, is_active)
         values ($1, 'admin-inactive', 'عباية غير نشطة', 25000, 5, true, false)
         returning id`,
        [categoryId],
      )
    ).rows[0].id;

    const pathPrefix = "22222222-2222-4222-8222-222222222222";
    await db.query(
      `insert into public.product_images (product_id, storage_path, sort_order, is_primary)
       values ($1, $2, 0, true), ($3, $4, 0, true)`,
      [publishedId, `${publishedId}/${pathPrefix}.jpg`, draftId, `${draftId}/${pathPrefix}.jpg`],
    );
    await db.query(
      `insert into public.product_variants (product_id, size, is_active)
       values ($1, 'M', true), ($1, 'L', false), ($2, 'M', true)`,
      [publishedId, draftId],
    );
    await db.query(
      `insert into storage.objects (bucket_id, name, owner)
       values ('product-images', $1, $2), ('product-images', $3, $2)`,
      [`${publishedId}/${pathPrefix}.jpg`, adminId, `${draftId}/${pathPrefix}.jpg`],
    );

    // 1. الزائر: يقرأ المنشور النشط فقط، ولا يكتب في المنتجات أو الصور أو Storage
    await db.exec("begin; set local role anon;");
    const anonProducts = await db.query<{ id: string }>(
      `select id from public.products order by id`,
    );
    assert.deepEqual(
      anonProducts.rows.map((row) => row.id),
      [publishedId],
    );
    const anonImages = await db.query<{ product_id: string }>(
      `select product_id from public.product_images`,
    );
    assert.deepEqual(
      anonImages.rows.map((row) => row.product_id),
      [publishedId],
    );
    const anonVariants = await db.query<{ size: string }>(
      `select size from public.product_variants order by size`,
    );
    assert.deepEqual(
      anonVariants.rows.map((row) => row.size),
      ["M"],
    );
    const anonStorage = await db.query<{ name: string }>(
      `select name from storage.objects where bucket_id = 'product-images' order by name`,
    );
    assert.equal(anonStorage.rows.length, 2);
    await expectReject(
      `insert into public.products (category_id, slug, name, price) values ($1, 'anon-item', 'x', 1)`,
      [categoryId],
    );
    await expectReject(
      `insert into public.product_images (product_id, storage_path, sort_order) values ($1, $2, 0)`,
      [publishedId, `${publishedId}/${pathPrefix}.png`],
    );
    await expectReject(
      `insert into storage.objects (bucket_id, name, owner) values ('product-images', $1, $2)`,
      [`${publishedId}/${pathPrefix}.png`, adminId],
    );
    assert.notEqual(
      anonProducts.rows.some((row) => row.id === inactiveId),
      true,
    );
    await db.exec("rollback;");

    // 2. مستخدم عادي: لا يستطيع الكتابة إطلاقاً في الكتالوج أو صوره أو Storage رغم ملكيته لجلسة authenticated
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [customerId]);
    const customerProducts = await db.query<{ id: string }>(
      `select id from public.products order by id`,
    );
    assert.deepEqual(
      customerProducts.rows.map((row) => row.id),
      [publishedId],
    );
    await expectReject(
      `insert into public.products (category_id, slug, name, price) values ($1, 'customer-item', 'x', 1)`,
      [categoryId],
    );
    await expectNoRowsAffected(`update public.products set price = 1 where id = $1 returning id`, [
      publishedId,
    ]);
    await expectNoRowsAffected(`delete from public.products where id = $1 returning id`, [
      publishedId,
    ]);
    await expectReject(
      `insert into public.product_images (product_id, storage_path, sort_order) values ($1, $2, 0)`,
      [publishedId, `${publishedId}/${pathPrefix}.webp`],
    );
    await expectNoRowsAffected(
      `delete from public.product_images where id is not null returning id`,
    );
    await expectReject(`insert into public.product_variants (product_id, size) values ($1, 'XL')`, [
      publishedId,
    ]);
    await expectNoRowsAffected(
      `delete from public.product_variants where id is not null returning id`,
    );
    await expectReject(
      `insert into storage.objects (bucket_id, name, owner) values ('product-images', $1, $2)`,
      [`${publishedId}/${pathPrefix}.webp`, customerId],
    );
    await expectNoRowsAffected(
      `update storage.objects set name = name where bucket_id = 'product-images' returning id`,
    );
    await expectNoRowsAffected(
      `delete from storage.objects where bucket_id = 'product-images' returning id`,
    );
    await db.exec("rollback;");

    // 3. الأدمن: يدير المنتجات (مع sort_order) والصور والمتغيرات وStorage، والقيود تعمل
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);

    const allProducts = await db.query<{ id: string }>(
      `select id from public.products order by id`,
    );
    assert.equal(allProducts.rows.length, 3);
    assert.equal((await db.query(`select id from public.product_images`)).rows.length, 2);

    const inserted = await db.query<{ id: string; sort_order: number }>(
      `insert into public.products
         (category_id, slug, name, price, stock_quantity, sort_order, is_published)
       values ($1, 'admin-created', 'منتج جديد', 12000, 2, 1, false)
       returning id, sort_order`,
      [categoryId],
    );
    assert.equal(inserted.rows[0].sort_order, 1);
    const createdId = inserted.rows[0].id;

    const defaultSort = await db.query<{ sort_order: number }>(
      `insert into public.products (category_id, slug, name, price)
       values ($1, 'admin-default-sort', 'افتراضي', 100) returning sort_order`,
      [categoryId],
    );
    assert.equal(defaultSort.rows[0].sort_order, 0);
    await db.query(`update public.products set sort_order = 4, is_published = true where id = $1`, [
      draftId,
    ]);
    await expectReject(`update public.products set sort_order = -1 where id = $1`, [draftId]);

    const insertedImage = await db.query<{ id: string }>(
      `insert into public.product_images (product_id, storage_path, sort_order, is_primary)
       values ($1, $2, 0, true) returning id`,
      [createdId, `${createdId}/${pathPrefix}.png`],
    );
    await expectReject(
      `insert into public.product_images (product_id, storage_path, sort_order, is_primary)
       values ($1, $2, 1, true)`,
      [createdId, `${createdId}/${pathPrefix}.webp`],
    );
    await db.query(`update public.product_images set sort_order = 2 where id = $1`, [
      insertedImage.rows[0].id,
    ]);
    await db.query(`delete from public.product_images where id = $1`, [insertedImage.rows[0].id]);

    const insertedVariant = await db.query<{ id: string }>(
      `insert into public.product_variants (product_id, size, sku) values ($1, '54', 'ADM-54')
       returning id`,
      [createdId],
    );
    await db.query(`update public.product_variants set stock_quantity = 9 where id = $1`, [
      insertedVariant.rows[0].id,
    ]);
    await db.query(`delete from public.product_variants where id = $1`, [
      insertedVariant.rows[0].id,
    ]);

    await db.query(
      `insert into storage.objects (bucket_id, name, owner) values ('product-images', $1, $2)`,
      [`${createdId}/${pathPrefix}.png`, adminId],
    );
    await db.query(
      `update storage.objects set name = $1 where bucket_id = 'product-images' and name = $2`,
      [`${createdId}/${pathPrefix}.webp`, `${createdId}/${pathPrefix}.png`],
    );
    await db.query(`delete from storage.objects where bucket_id = 'product-images' and name = $1`, [
      `${createdId}/${pathPrefix}.webp`,
    ]);

    await db.query(`delete from public.products where id = $1`, [createdId]);
    await db.exec("rollback;");
  } finally {
    await db.close();
  }
});

test("المرحلة الأولى من إعادة التصميم: حقول المواصفات، image_path، الأقسام الخمسة، وفهرس البحث", async () => {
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

    // 1. الأقسام الستة المعتمدة موجودة ونشطة تحت abayas، والتصنيف الجذري لم يُحذف
    const cats = await db.query<{ slug: string; name: string; is_active: boolean }>(`
      select slug, name, is_active
      from public.categories
      where department = 'abayas'
      order by sort_order
    `);
    assert.deepEqual(
      cats.rows.map((r) => [r.slug, r.name, r.is_active]),
      [
        ["abayas", "العبايات", true],
        ["black-abayas", "عبايات سوداء", true],
        ["colored-abayas", "عبايات ملونة", true],
        ["girls-abayas", "عبايات بناتي", true],
        ["wide-abayas", "عبايات واسعة", true],
        ["khimars", "خمارات", true],
        ["niqabs", "براقع", true],
      ],
    );

    const blackCatId = (
      await db.query<{ id: string }>(
        `select id from public.categories where department = 'abayas' and slug = 'black-abayas'`,
      )
    ).rows[0].id;

    // 2. قيود categories.image_path
    await db.query(
      `update public.categories set image_path = 'black-abayas/cover.webp' where id = $1`,
      [blackCatId],
    );
    await db.exec("begin;");
    await expectReject(`update public.categories set image_path = '   ' where id = $1`, [
      blackCatId,
    ]);
    await expectReject(`update public.categories set image_path = $1 where id = $2`, [
      "a".repeat(301),
      blackCatId,
    ]);
    await db.exec("rollback;");

    // 3. حقول المواصفات الجديدة nullable وآمنة للمنتجات القديمة
    const legacyProduct = (
      await db.query<{ id: string; model_number: string | null }>(
        `insert into public.products (category_id, slug, name, price, is_published, is_active)
         values ($1, 'legacy-abaya', 'عباية قديمة', 20000, true, true)
         returning id, model_number`,
        [blackCatId],
      )
    ).rows[0];
    assert.equal(legacyProduct.model_number, null);

    // 4. حفظ منتج بالمواصفات الخمسة والتحقق من قيود الطول والنص الفارغ
    const specProduct = (
      await db.query<{ id: string }>(
        `insert into public.products (
           category_id, slug, name, price, is_published, is_active,
           model_number, fabric, cut, sleeve, tarha
         ) values (
           $1, 'abaya-sn-204', 'عباية مناسبات سوداء', 32000, true, true,
           'SN-204', 'كريب ياباني', 'كلوش', 'فراشة', 'طرحة شيفون مرفقة'
         ) returning id`,
        [blackCatId],
      )
    ).rows[0].id;

    await db.exec("begin;");
    await expectReject(`update public.products set model_number = '   ' where id = $1`, [
      specProduct,
    ]);
    await expectReject(`update public.products set model_number = $1 where id = $2`, [
      "M".repeat(61),
      specProduct,
    ]);
    await expectReject(`update public.products set fabric = $1 where id = $2`, [
      "ف".repeat(81),
      specProduct,
    ]);
    await expectReject(`update public.products set cut = '' where id = $1`, [specProduct]);
    await expectReject(`update public.products set sleeve = $1 where id = $2`, [
      "ك".repeat(81),
      specProduct,
    ]);
    await expectReject(`update public.products set tarha = $1 where id = $2`, [
      "ط".repeat(121),
      specProduct,
    ]);
    await db.exec("rollback;");

    // 5. البحث يشمل حقول المواصفات الجديدة وفهرس trigram موجود
    const byModel = await db.query<{ id: string }>(
      `select id from public.products where model_number ilike '%SN-204%'`,
    );
    assert.deepEqual(
      byModel.rows.map((r) => r.id),
      [specProduct],
    );
    const byFabric = await db.query<{ id: string }>(
      `select id from public.products where fabric ilike '%ياباني%'`,
    );
    assert.deepEqual(
      byFabric.rows.map((r) => r.id),
      [specProduct],
    );

    const trgmIndex = await db.query<{ indexdef: string }>(`
      select indexdef
      from pg_indexes
      where schemaname = 'public' and tablename = 'products' and indexname = 'products_search_trgm_idx'
    `);
    assert.equal(trgmIndex.rows.length, 1);
    for (const col of ["model_number", "fabric", "cut", "sleeve", "tarha"]) {
      assert.ok(
        trgmIndex.rows[0].indexdef.includes(col),
        `فهرس products_search_trgm_idx يجب أن يشمل ${col}`,
      );
    }
  } finally {
    await db.close();
  }
});

test("المرحلة 3: الطلبات اليدوية، الانتقالات الذرية، خصم/إرجاع المخزون مرة واحدة، والحماية", async () => {
  const db = new PGlite({ extensions: { pgcrypto, pg_trgm } });

  async function expectReject(sql: string, params?: unknown[]) {
    await db.exec("savepoint sp;");
    try {
      await assert.rejects(db.query(sql, params));
    } finally {
      await db.exec("rollback to savepoint sp; release savepoint sp;");
    }
  }

  async function stockOfProduct(id: string): Promise<number> {
    return (
      await db.query<{ stock_quantity: number }>(
        `select stock_quantity from public.products where id = $1`,
        [id],
      )
    ).rows[0].stock_quantity;
  }

  async function stockOfVariant(id: string): Promise<number> {
    return (
      await db.query<{ stock_quantity: number }>(
        `select stock_quantity from public.product_variants where id = $1`,
        [id],
      )
    ).rows[0].stock_quantity;
  }

  try {
    await db.exec(SUPABASE_SHIM);
    for (const file of MIGRATION_FILES) {
      await db.exec(`begin;\n${readMigration(file)}\ncommit;`);
    }

    const adminId = "33333333-3333-4333-8333-333333333333";
    const customerId = "11111111-1111-4111-8111-111111111111";

    await db.query(
      `insert into auth.users (id, raw_user_meta_data) values ($1, '{}'::jsonb), ($2, '{}'::jsonb)`,
      [adminId, customerId],
    );
    await db.query(`update public.profiles set role = 'admin' where id = $1`, [adminId]);
    await db.query(
      `update public.store_settings set shipping_fee = 2000, free_shipping_threshold = 50000 where id = true`,
    );

    const categoryId = (
      await db.query<{ id: string }>(
        `select id from public.categories where slug = 'abayas' limit 1`,
      )
    ).rows[0].id;

    // معرّفات ثابتة تضمن ترتيب أقفال المنتجات حتمياً داخل اختبار التراجع الذري.
    const pSimple = "aaaaaaaa-0000-4000-8000-000000000001";
    const pVar = "aaaaaaaa-0000-4000-8000-000000000002";
    const pLimited = "aaaaaaaa-0000-4000-8000-000000000003";
    const pDraft = "aaaaaaaa-0000-4000-8000-000000000004";
    const pOther = "aaaaaaaa-0000-4000-8000-000000000005";

    await db.query(
      `insert into public.products (id, category_id, slug, name, price, stock_quantity, is_published, is_active)
       values
         ($1, $6, 'phase3-simple', 'عباية بسيطة', 10000, 5, true, true),
         ($2, $6, 'phase3-variant', 'عباية بخيارات', 20000, 0, true, true),
         ($3, $6, 'phase3-limited', 'طرحة محدودة', 5000, 1, true, true),
         ($4, $6, 'phase3-draft', 'منتج مسودة', 7000, 5, false, true),
         ($5, $6, 'phase3-other', 'منتج آخر', 3000, 10, true, true)`,
      [pSimple, pVar, pLimited, pDraft, pOther, categoryId],
    );
    const vM = (
      await db.query<{ id: string }>(
        `insert into public.product_variants (product_id, size, color_name, price_delta, stock_quantity, is_active)
         values ($1, 'M', 'أسود', 2000, 3, true) returning id`,
        [pVar],
      )
    ).rows[0].id;

    const createManualSql = `select public.create_manual_order_atomic(
      $1::text, $2::text, $3::text, $4::text, $5::text, $6::text,
      $7::public.payment_method, $8::jsonb
    ) as res`;

    // 1. anon لا يملك صلاحية تنفيذ أي من إجرائي الطلبات الجديدين.
    await db.exec("begin; set local role anon;");
    await expectReject(createManualSql, [
      "زائر",
      "777000000",
      null,
      "صنعاء",
      null,
      null,
      "cod",
      JSON.stringify([{ product_id: pSimple, quantity: 1 }]),
    ]);
    await expectReject(
      `select public.transition_order_status_atomic($1, 'confirmed')`,
      ["aaaaaaaa-0000-4000-8000-000000000099"],
    );
    await db.exec("rollback;");

    // 2. مستخدم عادي (غير إدارة) يُرفض حتى مع امتلاكه EXECUTE على الدالة.
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [customerId]);
    await expectReject(createManualSql, [
      "عميلة",
      "777000001",
      null,
      "صنعاء",
      null,
      null,
      "cod",
      JSON.stringify([{ product_id: pSimple, quantity: 1 }]),
    ]);
    await expectReject(
      `select public.transition_order_status_atomic($1, 'confirmed')`,
      ["aaaaaaaa-0000-4000-8000-000000000099"],
    );
    await db.exec("rollback;");

    // 3. الإدارة تنشئ طلباً يدوياً بتحويل بنكي وبأسعار مزوّرة من العميل تُتجاهل تماماً.
    let manualOrderId = "";
    let pendingCancelOrderId = "";
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);

    const manualOrder = (
      await db.query<{
        res: {
          order_id: string;
          order_number: string;
          status: string;
          payment_status: string;
          payment_method: string;
          order_source: string;
          stock_deducted: boolean;
          subtotal: number;
          shipping_fee: number;
          discount_total: number;
          total: number;
          currency: string;
        };
      }>(createManualSql, [
        "عميلة يدوية",
        "777000111",
        "customer@example.com",
        "صنعاء - شارع الزبيري",
        "صنعاء",
        "اتصال قبل التوصيل",
        "bank_transfer",
        JSON.stringify([
          { product_id: pSimple, quantity: 1, unit_price: 1, price: 1 },
          { product_id: pSimple, quantity: 1, unit_price: 999 },
          { product_id: pVar, variant_id: vM, quantity: 1, unit_price: 1 },
        ]),
      ])
    ).rows[0].res;

    manualOrderId = manualOrder.order_id;
    assert.equal(manualOrder.status, "pending");
    assert.equal(manualOrder.payment_status, "unpaid");
    assert.equal(manualOrder.payment_method, "bank_transfer");
    assert.equal(manualOrder.order_source, "manual");
    assert.equal(manualOrder.stock_deducted, false);
    assert.equal(manualOrder.subtotal, 42000); // 10000*2 + (20000+2000)
    assert.equal(manualOrder.shipping_fee, 2000);
    assert.equal(manualOrder.discount_total, 0);
    assert.equal(manualOrder.total, 44000);
    assert.equal(manualOrder.currency, "YER");

    const storedOrder = (
      await db.query<{
        stock_deducted: boolean;
        stock_restored_at: string | null;
        order_source: string;
        customer_email: string | null;
      }>(
        `select stock_deducted, stock_restored_at, order_source, customer_email
         from public.orders where id = $1`,
        [manualOrderId],
      )
    ).rows[0];
    assert.equal(storedOrder.stock_deducted, false);
    assert.equal(storedOrder.stock_restored_at, null);
    assert.equal(storedOrder.order_source, "manual");
    assert.equal(storedOrder.customer_email, "customer@example.com");

    const manualItems = await db.query<{
      product_id: string;
      variant_id: string | null;
      variant_label: string | null;
      unit_price: number;
      quantity: number;
      line_total: number;
    }>(
      `select product_id, variant_id, variant_label, unit_price, quantity, line_total
       from public.order_items
       where order_id = $1
       order by line_total desc`,
      [manualOrderId],
    );
    assert.deepEqual(manualItems.rows, [
      {
        product_id: pVar,
        variant_id: vM,
        variant_label: "M · أسود",
        unit_price: 22000,
        quantity: 1,
        line_total: 22000,
      },
      {
        product_id: pSimple,
        variant_id: null,
        variant_label: null,
        unit_price: 10000,
        quantity: 2,
        line_total: 20000,
      },
    ]);
    assert.equal(await stockOfProduct(pSimple), 5);
    assert.equal(await stockOfVariant(vM), 3);

    const manualHistory = await db.query<{ status: string; note: string | null }>(
      `select status::text, note from public.order_status_history where order_id = $1 order by created_at asc`,
      [manualOrderId],
    );
    assert.deepEqual(manualHistory.rows, [{ status: "pending", note: "إنشاء الطلب" }]);

    // طلب يدوي ثانٍ يتجاوز حد الشحن المجاني، ثم إلغاؤه قبل التجهيز لا يغيّر المخزون.
    const pendingCancelOrder = (
      await db.query<{ res: { order_id: string; shipping_fee: number; total: number } }>(
        createManualSql,
        [
          "عميلة ثانية",
          "777000112",
          null,
          "تعز",
          "تعز",
          null,
          "cod",
          JSON.stringify([{ product_id: pSimple, quantity: 6 }]),
        ],
      )
    ).rows[0].res;
    pendingCancelOrderId = pendingCancelOrder.order_id;
    assert.equal(pendingCancelOrder.shipping_fee, 0);
    assert.equal(pendingCancelOrder.total, 60000);

    await db.query(`select public.transition_order_status_atomic($1, 'cancelled')`, [
      pendingCancelOrderId,
    ]);
    const cancelledBeforeDeduction = (
      await db.query<{
        status: string;
        stock_deducted: boolean;
        stock_restored_at: string | null;
      }>(
        `select status::text, stock_deducted, stock_restored_at
         from public.orders where id = $1`,
        [pendingCancelOrderId],
      )
    ).rows[0];
    assert.equal(cancelledBeforeDeduction.status, "cancelled");
    assert.equal(cancelledBeforeDeduction.stock_deducted, false);
    assert.equal(cancelledBeforeDeduction.stock_restored_at, null);
    assert.equal(await stockOfProduct(pSimple), 5);
    await db.exec("commit;");

    // 4. رفض إنشاء الطلب اليدوي للمنتجات غير المتاحة أو الخيارات الخاطئة أو الكميات غير الصالحة.
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);
    const invalidItems: unknown[][] = [
      [{ product_id: pDraft, quantity: 1 }],
      [{ product_id: pVar, quantity: 1 }],
      [{ product_id: pOther, variant_id: vM, quantity: 1 }],
      [{ product_id: pSimple, quantity: 0 }],
      [{ product_id: pSimple, quantity: 100 }],
      [{ product_id: pSimple, quantity: 1.5 }],
      [],
    ];
    for (const items of invalidItems) {
      await expectReject(createManualSql, [
        "عميلة",
        "777000113",
        null,
        "عدن",
        "عدن",
        null,
        "cod",
        JSON.stringify(items),
      ]);
    }
    await db.exec("rollback;");

    // 5. مسار الطلب اليدوي الكامل: الخصم فقط عند processing، منع التكرار، والإرجاع مرة واحدة عند الإلغاء.
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);

    const confirmedRes = (
      await db.query<{ res: { status: string; stock_deducted: boolean } }>(
        `select public.transition_order_status_atomic($1, 'confirmed') as res`,
        [manualOrderId],
      )
    ).rows[0].res;
    assert.equal(confirmedRes.status, "confirmed");
    assert.equal(confirmedRes.stock_deducted, false);
    assert.equal(await stockOfProduct(pSimple), 5);
    assert.equal(await stockOfVariant(vM), 3);

    const processingRes = (
      await db.query<{
        res: { status: string; stock_deducted: boolean; stock_restored_at: string | null };
      }>(`select public.transition_order_status_atomic($1, 'processing') as res`, [manualOrderId])
    ).rows[0].res;
    assert.equal(processingRes.status, "processing");
    assert.equal(processingRes.stock_deducted, true);
    assert.equal(processingRes.stock_restored_at, null);
    assert.equal(await stockOfProduct(pSimple), 3);
    assert.equal(await stockOfVariant(vM), 2);

    // محاولة الخصم مرة ثانية أو تعديل التتبع/المصدر/الحالة مباشرة مرفوضة ولا تغيّر المخزون.
    await expectReject(`select public.transition_order_status_atomic($1, 'processing')`, [
      manualOrderId,
    ]);
    await expectReject(`update public.orders set stock_deducted = false where id = $1`, [
      manualOrderId,
    ]);
    await expectReject(`update public.orders set order_source = 'online' where id = $1`, [
      manualOrderId,
    ]);
    await expectReject(`update public.orders set status = 'shipped' where id = $1`, [manualOrderId]);
    await expectReject(`delete from public.orders where id = $1`, [manualOrderId]);
    assert.equal(await stockOfProduct(pSimple), 3);
    assert.equal(await stockOfVariant(vM), 2);

    const cancelRes = (
      await db.query<{
        res: { status: string; stock_deducted: boolean; stock_restored_at: string | null };
      }>(`select public.transition_order_status_atomic($1, 'cancelled') as res`, [manualOrderId])
    ).rows[0].res;
    assert.equal(cancelRes.status, "cancelled");
    assert.equal(cancelRes.stock_deducted, false);
    assert.ok(cancelRes.stock_restored_at);
    assert.equal(await stockOfProduct(pSimple), 5);
    assert.equal(await stockOfVariant(vM), 3);

    // الحالة cancelled نهائية: لا إلغاء ثانٍ ولا إرجاع مخزون مكرر ولا إعادة تفعيل.
    await expectReject(`select public.transition_order_status_atomic($1, 'cancelled')`, [
      manualOrderId,
    ]);
    await expectReject(`select public.transition_order_status_atomic($1, 'pending')`, [
      manualOrderId,
    ]);
    assert.equal(await stockOfProduct(pSimple), 5);
    assert.equal(await stockOfVariant(vM), 3);

    const fullHistory = await db.query<{ status: string; changed_by: string | null }>(
      `select status::text, changed_by from public.order_status_history
       where order_id = $1`,
      [manualOrderId],
    );
    assert.deepEqual(
      fullHistory.rows.map((row) => row.status).sort(),
      ["cancelled", "confirmed", "pending", "processing"],
    );
    assert.ok(fullHistory.rows.every((row) => row.changed_by === adminId));
    await db.exec("commit;");

    // 6. نقص المخزون: فشل processing يتراجع عن خصم كل البنود ذرياً ويُبقي الحالة كما هي.
    const limitedItem = (
      await db.query<{ id: string }>(
        `select id from public.products where id = $1`,
        [pLimited],
      )
    ).rows[0].id;

    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);
    const limitedOrder = (
      await db.query<{ res: { order_id: string; subtotal: number; total: number } }>(
        createManualSql,
        [
          "عميلة المخزون",
          "777000114",
          null,
          "الحديدة",
          "الحديدة",
          null,
          "cod",
          JSON.stringify([
            { product_id: pSimple, quantity: 2 },
            { product_id: limitedItem, quantity: 2 },
          ]),
        ],
      )
    ).rows[0].res;
    assert.equal(limitedOrder.subtotal, 30000); // 10000*2 + 5000*2
    assert.equal(limitedOrder.total, 32000);

    await db.query(`select public.transition_order_status_atomic($1, 'confirmed')`, [
      limitedOrder.order_id,
    ]);
    await expectReject(`select public.transition_order_status_atomic($1, 'processing')`, [
      limitedOrder.order_id,
    ]);
    // البند الأول (pSimple) كان سيُخصم أولاً قبل فشل البند الثاني؛ يجب أن يتراجع كلياً.
    assert.equal(await stockOfProduct(pSimple), 5);
    assert.equal(await stockOfProduct(pLimited), 1);
    const stillConfirmed = (
      await db.query<{ status: string; stock_deducted: boolean }>(
        `select status::text, stock_deducted from public.orders where id = $1`,
        [limitedOrder.order_id],
      )
    ).rows[0];
    assert.equal(stillConfirmed.status, "confirmed");
    assert.equal(stillConfirmed.stock_deducted, false);
    const limitedHistory = await db.query<{ status: string }>(
      `select status::text from public.order_status_history where order_id = $1`,
      [limitedOrder.order_id],
    );
    assert.deepEqual(
      limitedHistory.rows.map((row) => row.status).sort(),
      ["confirmed", "pending"],
    );
    await db.exec("commit;");

    // بعد توفر المخزون يكتمل الخصم، ثم لا يُسمح بالإلغاء بعد الشحن.
    await db.query(`update public.products set stock_quantity = 4 where id = $1`, [pLimited]);
    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);
    await db.query(`select public.transition_order_status_atomic($1, 'processing')`, [
      limitedOrder.order_id,
    ]);
    assert.equal(await stockOfProduct(pSimple), 3);
    assert.equal(await stockOfProduct(pLimited), 2);
    await db.query(`select public.transition_order_status_atomic($1, 'shipped')`, [
      limitedOrder.order_id,
    ]);
    await expectReject(`select public.transition_order_status_atomic($1, 'cancelled')`, [
      limitedOrder.order_id,
    ]);
    const shippedOrder = (
      await db.query<{ status: string; stock_deducted: boolean }>(
        `select status::text, stock_deducted from public.orders where id = $1`,
        [limitedOrder.order_id],
      )
    ).rows[0];
    assert.equal(shippedOrder.status, "shipped");
    assert.equal(shippedOrder.stock_deducted, true);
    assert.equal(await stockOfProduct(pSimple), 3);
    assert.equal(await stockOfProduct(pLimited), 2);
    await db.exec("commit;");

    // 7. طلب المتجر (online) خُصم عند الإنشاء: processing لا يخصم مرة ثانية،
    // وshipped/delivered لا يُلغيان، وreturned نهائي وبلا إعادة مخزون وفق القرار المعتمد.
    const onlineOrder = (
      await db.query<{ res: { order_id: string } }>(
        `select public.create_order_atomic(
           $1, null, 'online-phase3-1234567', 'عميلة المتجر', '777000115', null,
           'صنعاء', null, null, 'cod', $2::jsonb
         ) as res`,
        [customerId, JSON.stringify([{ product_id: pSimple, quantity: 1 }])],
      )
    ).rows[0].res;

    const onlineRow = (
      await db.query<{ order_source: string; stock_deducted: boolean }>(
        `select order_source, stock_deducted from public.orders where id = $1`,
        [onlineOrder.order_id],
      )
    ).rows[0];
    assert.equal(onlineRow.order_source, "online");
    assert.equal(onlineRow.stock_deducted, true);
    assert.equal(await stockOfProduct(pSimple), 2);

    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);
    await db.query(`select public.transition_order_status_atomic($1, 'confirmed')`, [
      onlineOrder.order_id,
    ]);
    await db.query(`select public.transition_order_status_atomic($1, 'processing')`, [
      onlineOrder.order_id,
    ]);
    assert.equal(await stockOfProduct(pSimple), 2); // لم يُخصم مرة ثانية
    await db.query(`select public.transition_order_status_atomic($1, 'shipped')`, [
      onlineOrder.order_id,
    ]);
    await expectReject(`select public.transition_order_status_atomic($1, 'cancelled')`, [
      onlineOrder.order_id,
    ]);
    await db.query(`select public.transition_order_status_atomic($1, 'delivered')`, [
      onlineOrder.order_id,
    ]);
    await expectReject(`select public.transition_order_status_atomic($1, 'cancelled')`, [
      onlineOrder.order_id,
    ]);
    await db.query(`select public.transition_order_status_atomic($1, 'returned')`, [
      onlineOrder.order_id,
    ]);

    const returnedOrder = (
      await db.query<{
        status: string;
        stock_deducted: boolean;
        stock_restored_at: string | null;
      }>(
        `select status::text, stock_deducted, stock_restored_at
         from public.orders where id = $1`,
        [onlineOrder.order_id],
      )
    ).rows[0];
    assert.equal(returnedOrder.status, "returned");
    assert.equal(returnedOrder.stock_deducted, true);
    assert.equal(returnedOrder.stock_restored_at, null);
    assert.equal(await stockOfProduct(pSimple), 2);

    await expectReject(`select public.transition_order_status_atomic($1, 'cancelled')`, [
      onlineOrder.order_id,
    ]);
    await expectReject(`select public.transition_order_status_atomic($1, 'pending')`, [
      onlineOrder.order_id,
    ]);
    assert.equal(await stockOfProduct(pSimple), 2);
    await db.exec("commit;");

    // 8. إلغاء طلب المتجر قبل الشحن يعيد مخزونه مرة واحدة فقط رغم أنه خُصم عند الإنشاء.
    const onlineCancelOrder = (
      await db.query<{ res: { order_id: string } }>(
        `select public.create_order_atomic(
           $1, null, 'online-phase3-cancel-123', 'عميلة إلغاء', '777000116', null,
           'صنعاء', null, null, 'cod', $2::jsonb
         ) as res`,
        [customerId, JSON.stringify([{ product_id: pSimple, quantity: 1 }])],
      )
    ).rows[0].res;
    assert.equal(await stockOfProduct(pSimple), 1);

    await db.exec("begin; set local role authenticated;");
    await db.query(`select set_config('request.jwt.claim.sub', $1, true)`, [adminId]);
    const onlineCancelRes = (
      await db.query<{
        res: { status: string; stock_deducted: boolean; stock_restored_at: string | null };
      }>(`select public.transition_order_status_atomic($1, 'cancelled') as res`, [
        onlineCancelOrder.order_id,
      ])
    ).rows[0].res;
    assert.equal(onlineCancelRes.status, "cancelled");
    assert.equal(onlineCancelRes.stock_deducted, false);
    assert.ok(onlineCancelRes.stock_restored_at);
    assert.equal(await stockOfProduct(pSimple), 2);

    await expectReject(`select public.transition_order_status_atomic($1, 'cancelled')`, [
      onlineCancelOrder.order_id,
    ]);
    await expectReject(`select public.transition_order_status_atomic($1, 'pending')`, [
      onlineCancelOrder.order_id,
    ]);
    assert.equal(await stockOfProduct(pSimple), 2);
    await db.exec("commit;");
  } finally {
    await db.close();
  }
});
