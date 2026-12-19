-- =============================================================
-- 20261218230000_phase6_cart_orders.sql
-- المرحلة 6.1: السلة المستمرة، حالة returned، منع تكرار الطلبات، وإنشاء الطلب ذرياً
--
-- المبادئ:
-- - غير مدمرة (Additive only): لا تحذف جداول أو بيانات أو سياسات قائمة.
-- - لا تُخزَّن أي أسعار في السلة؛ تُقرأ وتُثبَّت من products/product_variants في الخادم.
-- - الزائر يستخدم رمز سلة/طلب عشوائي في Cookie HttpOnly، وتُخزَّن بصمته SHA-256 فقط.
-- - الزائر مسموح له بـ COD فقط؛ التحويل البنكي والإيصالات للعميل المسجّل فقط.
-- - إنشاء الطلب وعناصره وخصم المخزون يتم داخل معاملة ذرية واحدة (service_role فقط).
-- =============================================================

-- ---------- 1. إضافة حالة returned إلى order_status ----------

alter type public.order_status add value if not exists 'returned';

-- ---------- 2. توسعة orders بـ idempotency_key و guest_access_token_hash ----------

alter table public.orders
  add column if not exists idempotency_key text,
  add column if not exists guest_access_token_hash text;

alter table public.orders
  add constraint orders_idempotency_key_format
    check (
      idempotency_key is null
      or (
        char_length(idempotency_key) between 16 and 128
        and idempotency_key ~ '^[A-Za-z0-9:_-]+$'
      )
    ),
  add constraint orders_guest_access_token_hash_format
    check (
      guest_access_token_hash is null
      or guest_access_token_hash ~ '^[0-9a-f]{64}$'
    );

create unique index if not exists orders_idempotency_key_unique_idx
  on public.orders (idempotency_key)
  where idempotency_key is not null;

-- حماية إضافية على قاعدة البيانات: طلب الزائر (user_id is null) يجب أن يكون COD فقط،
-- مع السماح بـ ON DELETE SET NULL إذا حُذف حساب عميل لديه طلبات تحويل بنكي سابقة.
create or replace function public.enforce_guest_cod_only()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.user_id is null and new.payment_method <> 'cod' then
      raise exception 'الزائر يمكنه اختيار الدفع عند الاستلام فقط';
    end if;

    if new.user_id is not null and new.guest_access_token_hash is not null then
      raise exception 'لا يُسمح برمز تتبع زائر لطلب مستخدم مسجّل';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.user_id is not null and new.guest_access_token_hash is not null then
      raise exception 'لا يُسمح برمز تتبع زائر لطلب مستخدم مسجّل';
    end if;

    if new.user_id is null and new.payment_method <> 'cod' then
      -- الحالة الوحيدة المسموحة: حذف حساب العميل (ON DELETE SET NULL)،
      -- حيث لم يعد صف old.user_id موجوداً في public.profiles.
      if old.user_id is null
         or new.payment_method is distinct from old.payment_method
         or exists (
           select 1
           from public.profiles p
           where p.id = old.user_id
         ) then
        raise exception 'الزائر يمكنه اختيار الدفع عند الاستلام فقط';
      end if;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_enforce_guest_cod_only on public.orders;
create trigger orders_enforce_guest_cod_only
before insert or update of user_id, payment_method, guest_access_token_hash on public.orders
for each row
execute function public.enforce_guest_cod_only();

revoke all on function public.enforce_guest_cod_only() from public, anon, authenticated;

-- ---------- 3. جدولا السلة المستمرة: carts و cart_items ----------

create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,
  guest_token_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint carts_owner_xor check (
    (user_id is not null and guest_token_hash is null)
    or (user_id is null and guest_token_hash is not null)
  ),
  constraint carts_guest_token_hash_format check (
    guest_token_hash is null or guest_token_hash ~ '^[0-9a-f]{64}$'
  )
);

comment on table public.carts is
  'السلة المستمرة: سلة واحدة لكل عميل مسجّل (user_id) أو لكل زائر ببصمة SHA-256 لرمز Cookie HttpOnly.';

create unique index if not exists carts_user_unique_idx
  on public.carts (user_id)
  where user_id is not null;

create unique index if not exists carts_guest_token_unique_idx
  on public.carts (guest_token_hash)
  where guest_token_hash is not null;

create trigger carts_set_updated_at
before update on public.carts
for each row
execute function public.set_updated_at();

create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete cascade,
  quantity integer not null
    constraint cart_items_quantity_valid check (quantity > 0 and quantity <= 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.cart_items is
  'بنود السلة بدون تخزين الأسعار؛ السعر يُقرأ دائماً من products/product_variants وقت العرض وإتمام الشراء.';

create unique index if not exists cart_items_unique_line_idx
  on public.cart_items (
    cart_id,
    product_id,
    coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
  );

create index if not exists cart_items_cart_idx on public.cart_items (cart_id);
create index if not exists cart_items_product_idx on public.cart_items (product_id);

create trigger cart_items_set_updated_at
before update on public.cart_items
for each row
execute function public.set_updated_at();

-- تحقق سلامة البند في السلة: منتج منشور ونشط، وتطابق المتغير مع المنتج.
create or replace function public.validate_cart_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_has_active_variants boolean;
begin
  if not exists (
    select 1
    from public.products p
    where p.id = new.product_id
      and p.is_published
      and p.is_active
  ) then
    raise exception 'المنتج غير متوفر للبيع حالياً';
  end if;

  if new.variant_id is not null then
    if not exists (
      select 1
      from public.product_variants pv
      where pv.id = new.variant_id
        and pv.product_id = new.product_id
        and pv.is_active
    ) then
      raise exception 'الخيار المحدد لا يخص هذا المنتج أو غير متاح حالياً';
    end if;
  else
    select exists (
      select 1
      from public.product_variants pv
      where pv.product_id = new.product_id
        and pv.is_active
    ) into v_has_active_variants;

    if v_has_active_variants then
      raise exception 'يرجى اختيار المقاس أو اللون قبل إضافة المنتج للسلة';
    end if;
  end if;

  return new;
end;
$$;

create trigger cart_items_validate_product_variant
before insert or update of product_id, variant_id on public.cart_items
for each row
execute function public.validate_cart_item();

revoke all on function public.validate_cart_item() from public, anon, authenticated;

-- ---------- 4. RLS وصلاحيات GRANT على carts و cart_items ----------

alter table public.carts enable row level security;
alter table public.cart_items enable row level security;

create policy "carts_select_own"
on public.carts
for select
to authenticated
using (user_id = auth.uid());

create policy "carts_insert_own"
on public.carts
for insert
to authenticated
with check (user_id = auth.uid() and guest_token_hash is null);

create policy "carts_update_own"
on public.carts
for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and guest_token_hash is null);

create policy "carts_delete_own"
on public.carts
for delete
to authenticated
using (user_id = auth.uid());

create policy "cart_items_select_own"
on public.cart_items
for select
to authenticated
using (
  exists (
    select 1
    from public.carts c
    where c.id = cart_id
      and c.user_id = auth.uid()
  )
);

create policy "cart_items_insert_own"
on public.cart_items
for insert
to authenticated
with check (
  exists (
    select 1
    from public.carts c
    where c.id = cart_id
      and c.user_id = auth.uid()
  )
);

create policy "cart_items_update_own"
on public.cart_items
for update
to authenticated
using (
  exists (
    select 1
    from public.carts c
    where c.id = cart_id
      and c.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.carts c
    where c.id = cart_id
      and c.user_id = auth.uid()
  )
);

create policy "cart_items_delete_own"
on public.cart_items
for delete
to authenticated
using (
  exists (
    select 1
    from public.carts c
    where c.id = cart_id
      and c.user_id = auth.uid()
  )
);

-- صلاحيات أقل امتيازاً: لا وصول إطلاقاً لـ anon (سلة الزائر تُدار خادمياً عبر service_role فقط).
revoke all on table public.carts from public, anon;
revoke all on table public.cart_items from public, anon;

grant select, insert, update, delete on table public.carts to authenticated, service_role;
grant select, insert, update, delete on table public.cart_items to authenticated, service_role;

-- ---------- 5. دالة إنشاء الطلب ذرياً (service_role فقط) ----------

create or replace function public.create_order_atomic(
  p_user_id uuid,
  p_guest_access_token_hash text,
  p_idempotency_key text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_shipping_address text,
  p_city text,
  p_notes text,
  p_payment_method public.payment_method,
  p_items jsonb,
  p_clear_cart_id uuid default null,
  p_clear_cart_guest_token_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_existing public.orders%rowtype;
  v_settings public.store_settings%rowtype;
  v_item record;
  v_product public.products%rowtype;
  v_variant public.product_variants%rowtype;
  v_has_active_variants boolean;
  v_unit_price integer;
  v_variant_label text;
  v_image_path text;
  v_subtotal bigint := 0;
  v_shipping_fee integer := 0;
  v_discount_total integer := 0;
  v_total bigint := 0;
  v_order public.orders%rowtype;
  v_snapshot_items jsonb := '[]'::jsonb;
  v_items_count integer := 0;
begin
  -- تحقق المدخلات الأساسية.
  if p_idempotency_key is null
     or char_length(p_idempotency_key) not between 16 and 128
     or p_idempotency_key !~ '^[A-Za-z0-9:_-]+$' then
    raise exception 'مفتاح منع التكرار غير صالح';
  end if;

  if p_user_id is null and p_payment_method <> 'cod' then
    raise exception 'الزائر يمكنه الدفع عند الاستلام فقط';
  end if;

  if p_user_id is null and (
    p_guest_access_token_hash is null or p_guest_access_token_hash !~ '^[0-9a-f]{64}$'
  ) then
    raise exception 'رمز تتبع طلب الزائر مطلوب';
  end if;

  if p_user_id is not null and p_guest_access_token_hash is not null then
    raise exception 'لا يُسمح برمز تتبع زائر لطلب مستخدم مسجّل';
  end if;

  if p_customer_name is null or char_length(pg_catalog.btrim(p_customer_name)) = 0 then
    raise exception 'اسم العميل مطلوب';
  end if;

  if p_customer_phone is null or char_length(pg_catalog.btrim(p_customer_phone)) = 0 then
    raise exception 'رقم الهاتف مطلوب';
  end if;

  if p_shipping_address is null or char_length(pg_catalog.btrim(p_shipping_address)) = 0 then
    raise exception 'عنوان التوصيل مطلوب';
  end if;

  if p_items is null or pg_catalog.jsonb_typeof(p_items) <> 'array' then
    raise exception 'عناصر الطلب غير صالحة';
  end if;

  v_items_count := pg_catalog.jsonb_array_length(p_items);
  if v_items_count = 0 or v_items_count > 50 then
    raise exception 'عدد عناصر الطلب يجب أن يكون بين 1 و 50';
  end if;

  -- قفل استشاري بنطاق مخصص لمنع سباق الطلبات المتزامنة بنفس مفتاح منع التكرار.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('create_order:' || p_idempotency_key, 0)
  );

  -- معالجة إعادة الإرسال (Idempotency) بأمان قبل قفل المخزون.
  select *
    into v_existing
    from public.orders o
    where o.idempotency_key = p_idempotency_key;

  if found then
    if (p_user_id is not null and v_existing.user_id is not distinct from p_user_id)
       or (
         p_user_id is null
         and v_existing.user_id is null
         and v_existing.guest_access_token_hash is not distinct from p_guest_access_token_hash
       ) then
      return pg_catalog.jsonb_build_object(
        'order_id', v_existing.id,
        'order_number', v_existing.order_number,
        'status', v_existing.status,
        'payment_status', v_existing.payment_status,
        'payment_method', v_existing.payment_method,
        'subtotal', v_existing.subtotal,
        'shipping_fee', v_existing.shipping_fee,
        'discount_total', v_existing.discount_total,
        'total', v_existing.total,
        'currency', v_existing.currency,
        'is_duplicate', true
      );
    end if;

    raise exception 'مفتاح منع التكرار مستخدم لطلب آخر';
  end if;

  -- التحقق من سلامة كل عنصر خام قبل التجميع (يمنع تمرير كمية سالبة لتقليل كمية بند آخر).
  if exists (
    select 1
    from pg_catalog.jsonb_array_elements(p_items) as elem
    where pg_catalog.jsonb_typeof(elem) <> 'object'
       or not (elem ? 'product_id')
       or not (elem ? 'quantity')
       or pg_catalog.jsonb_typeof(elem -> 'product_id') <> 'string'
       or pg_catalog.jsonb_typeof(elem -> 'quantity') <> 'number'
       or (elem ->> 'quantity') !~ '^[1-9][0-9]?$'
       or (
         (elem ? 'variant_id')
         and pg_catalog.jsonb_typeof(elem -> 'variant_id') not in ('null', 'string')
       )
  ) then
    raise exception 'أحد عناصر الطلب غير صالح أو يحتوي كمية غير مسموحة';
  end if;

  -- تجميع البنود المكررة وترتيبها حتمياً لمنع deadlock أثناء قفل الصفوف (FOR UPDATE).
  for v_item in
    select
      raw.product_id,
      raw.variant_id,
      sum(raw.quantity)::bigint as quantity
    from pg_catalog.jsonb_to_recordset(p_items) as raw(
      product_id uuid,
      variant_id uuid,
      quantity integer
    )
    group by raw.product_id, raw.variant_id
    order by raw.product_id, coalesce(raw.variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
  loop
    if v_item.product_id is null or v_item.quantity is null or v_item.quantity <= 0 or v_item.quantity > 99 then
      raise exception 'كمية أو معرّف منتج غير صالح في الطلب';
    end if;

    select *
      into v_product
      from public.products p
      where p.id = v_item.product_id
      for update;

    if not found or not v_product.is_published or not v_product.is_active then
      raise exception 'أحد المنتجات غير متوفر للبيع حالياً';
    end if;

    select exists (
      select 1
      from public.product_variants pv
      where pv.product_id = v_product.id
        and pv.is_active
    ) into v_has_active_variants;

    v_variant_label := null;

    if v_item.variant_id is not null then
      select *
        into v_variant
        from public.product_variants pv
        where pv.id = v_item.variant_id
          and pv.product_id = v_product.id
          and pv.is_active
        for update;

      if not found then
        raise exception 'الخيار المحدد للمنتج "%" غير متاح حالياً', v_product.name;
      end if;

      if v_variant.stock_quantity < v_item.quantity then
        raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
      end if;

      update public.product_variants
         set stock_quantity = stock_quantity - v_item.quantity::integer
       where id = v_variant.id
         and stock_quantity >= v_item.quantity::integer;

      if not found then
        raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
      end if;

      if (v_product.price::bigint + v_variant.price_delta::bigint) > 2147483647
         or (v_product.price::bigint + v_variant.price_delta::bigint) < 0 then
        raise exception 'سعر المنتج "%" غير صالح', v_product.name;
      end if;

      v_unit_price := (v_product.price::bigint + v_variant.price_delta::bigint)::integer;
      v_variant_label := nullif(
        pg_catalog.concat_ws(' · ', v_variant.size, v_variant.color_name),
        ''
      );
    else
      if v_has_active_variants then
        raise exception 'يرجى تحديد المقاس أو اللون للمنتج "%"', v_product.name;
      end if;

      if v_product.stock_quantity < v_item.quantity then
        raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
      end if;

      update public.products
         set stock_quantity = stock_quantity - v_item.quantity::integer
       where id = v_product.id
         and stock_quantity >= v_item.quantity::integer;

      if not found then
        raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
      end if;

      v_unit_price := v_product.price;
    end if;

    v_image_path := null;
    select pi.storage_path
      into v_image_path
      from public.product_images pi
      where pi.product_id = v_product.id
      order by pi.is_primary desc, pi.sort_order asc
      limit 1;

    v_subtotal := v_subtotal + (v_unit_price::bigint * v_item.quantity::bigint);

    v_snapshot_items := v_snapshot_items || pg_catalog.jsonb_build_object(
      'product_id', v_product.id,
      'variant_id', v_item.variant_id,
      'product_name', v_product.name,
      'product_slug', v_product.slug,
      'variant_label', v_variant_label,
      'image_path', v_image_path,
      'unit_price', v_unit_price,
      'quantity', v_item.quantity
    );
  end loop;

  -- قراءة إعدادات الشحن من صف الإعدادات الوحيد (الضرائب معطلة حالياً).
  select *
    into v_settings
    from public.store_settings
    where id = true;

  if found then
    if v_settings.free_shipping_threshold is not null
       and v_subtotal >= v_settings.free_shipping_threshold then
      v_shipping_fee := 0;
    else
      v_shipping_fee := v_settings.shipping_fee;
    end if;
  else
    v_shipping_fee := 0;
  end if;

  v_discount_total := 0;
  v_total := v_subtotal + v_shipping_fee::bigint - v_discount_total::bigint;

  if v_subtotal > 2147483647 or v_total > 2147483647 then
    raise exception 'قيمة الطلب تتجاوز الحد المسموح';
  end if;

  insert into public.orders (
    user_id,
    guest_access_token_hash,
    idempotency_key,
    customer_name,
    customer_phone,
    customer_email,
    shipping_address,
    city,
    notes,
    subtotal,
    shipping_fee,
    discount_total,
    total,
    currency,
    status,
    payment_status,
    payment_method
  ) values (
    p_user_id,
    p_guest_access_token_hash,
    p_idempotency_key,
    pg_catalog.left(pg_catalog.btrim(p_customer_name), 120),
    pg_catalog.left(pg_catalog.btrim(p_customer_phone), 30),
    nullif(pg_catalog.left(pg_catalog.btrim(coalesce(p_customer_email, '')), 180), ''),
    pg_catalog.left(pg_catalog.btrim(p_shipping_address), 500),
    nullif(pg_catalog.left(pg_catalog.btrim(coalesce(p_city, '')), 80), ''),
    nullif(pg_catalog.left(pg_catalog.btrim(coalesce(p_notes, '')), 500), ''),
    v_subtotal::integer,
    v_shipping_fee,
    v_discount_total,
    v_total::integer,
    'YER',
    'pending',
    'unpaid',
    p_payment_method
  )
  returning * into v_order;

  insert into public.order_items (
    order_id,
    product_id,
    variant_id,
    product_name,
    product_slug,
    variant_label,
    image_path,
    unit_price,
    quantity
  )
  select
    v_order.id,
    item.product_id,
    item.variant_id,
    item.product_name,
    item.product_slug,
    item.variant_label,
    item.image_path,
    item.unit_price,
    item.quantity
  from pg_catalog.jsonb_to_recordset(v_snapshot_items) as item(
    product_id uuid,
    variant_id uuid,
    product_name text,
    product_slug text,
    variant_label text,
    image_path text,
    unit_price integer,
    quantity integer
  );

  -- تفريغ السلة بعد قفل صف السلة والتأكد من ملكيتها داخل نفس المعاملة.
  if p_clear_cart_id is not null then
    perform 1
      from public.carts c
      where c.id = p_clear_cart_id
        and (
          (p_user_id is not null and c.user_id is not distinct from p_user_id)
          or (
            p_user_id is null
            and p_clear_cart_guest_token_hash is not null
            and c.guest_token_hash is not distinct from p_clear_cart_guest_token_hash
          )
        )
      for update;

    if found then
      delete from public.cart_items ci
      where ci.cart_id = p_clear_cart_id;
    end if;
  end if;

  return pg_catalog.jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'subtotal', v_order.subtotal,
    'shipping_fee', v_order.shipping_fee,
    'discount_total', v_order.discount_total,
    'total', v_order.total,
    'currency', v_order.currency,
    'is_duplicate', false
  );
end;
$$;

revoke all on function public.create_order_atomic(
  uuid,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  public.payment_method,
  jsonb,
  uuid,
  text
) from public, anon, authenticated;

grant execute on function public.create_order_atomic(
  uuid,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  text,
  public.payment_method,
  jsonb,
  uuid,
  text
) to service_role;

-- ---------- 6. دالة دمج سلة الزائر في سلة العميل ذرياً (service_role فقط) ----------

create or replace function public.merge_guest_cart_atomic(
  p_user_id uuid,
  p_guest_token_hash text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guest_cart public.carts%rowtype;
  v_user_cart public.carts%rowtype;
  v_item public.cart_items%rowtype;
  v_product public.products%rowtype;
  v_variant public.product_variants%rowtype;
  v_has_active_variants boolean;
  v_available integer;
  v_existing_qty integer;
  v_target_qty integer;
  v_merged_count integer := 0;
  v_capped_count integer := 0;
  v_skipped_count integer := 0;
begin
  if p_user_id is null then
    raise exception 'معرّف المستخدم مطلوب لدمج السلة';
  end if;

  if p_guest_token_hash is null or p_guest_token_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'بصمة سلة الزائر غير صالحة';
  end if;

  -- أقفال استشارية بترتيب ثابت لمنع سباق دمج مزدوج أو deadlock عند تسجيل الدخول المتزامن.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('merge_cart_guest:' || p_guest_token_hash, 0)
  );
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('merge_cart_user:' || p_user_id::text, 0)
  );

  select *
    into v_guest_cart
    from public.carts c
    where c.guest_token_hash = p_guest_token_hash
      and c.user_id is null
    for update;

  if not found then
    return pg_catalog.jsonb_build_object(
      'merged_count', 0,
      'capped_count', 0,
      'skipped_count', 0,
      'user_cart_id', null
    );
  end if;

  -- إنشاء سلة المستخدم إن لم توجد بشكل آمن ضد التزامن.
  insert into public.carts (user_id)
  values (p_user_id)
  on conflict (user_id) where user_id is not null do nothing;

  select *
    into v_user_cart
    from public.carts c
    where c.user_id = p_user_id
    for update;

  -- دمج البنود بترتيب حتمي. نتجاهل المنتجات غير المتاحة/الموقوفة حتى لا نفشل تسجيل الدخول.
  for v_item in
    select *
      from public.cart_items ci
      where ci.cart_id = v_guest_cart.id
      order by ci.product_id, coalesce(ci.variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
  loop
    select *
      into v_product
      from public.products p
      where p.id = v_item.product_id
        and p.is_published
        and p.is_active;

    if not found then
      v_skipped_count := v_skipped_count + 1;
      continue;
    end if;

    select exists (
      select 1
      from public.product_variants pv
      where pv.product_id = v_product.id
        and pv.is_active
    ) into v_has_active_variants;

    if v_item.variant_id is not null then
      select *
        into v_variant
        from public.product_variants pv
        where pv.id = v_item.variant_id
          and pv.product_id = v_product.id
          and pv.is_active;

      if not found then
        v_skipped_count := v_skipped_count + 1;
        continue;
      end if;

      v_available := v_variant.stock_quantity;
    else
      if v_has_active_variants then
        v_skipped_count := v_skipped_count + 1;
        continue;
      end if;

      v_available := v_product.stock_quantity;
    end if;

    if v_available <= 0 then
      v_skipped_count := v_skipped_count + 1;
      continue;
    end if;

    select ci.quantity
      into v_existing_qty
      from public.cart_items ci
      where ci.cart_id = v_user_cart.id
        and ci.product_id = v_item.product_id
        and coalesce(ci.variant_id, '00000000-0000-0000-0000-000000000000'::uuid) =
            coalesce(v_item.variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
      for update;

    v_existing_qty := coalesce(v_existing_qty, 0);
    v_target_qty := least(v_existing_qty + v_item.quantity, v_available, 99);

    if v_target_qty < v_existing_qty + v_item.quantity then
      v_capped_count := v_capped_count + 1;
    end if;

    if v_existing_qty > 0 then
      update public.cart_items ci
         set quantity = v_target_qty
       where ci.cart_id = v_user_cart.id
         and ci.product_id = v_item.product_id
         and coalesce(ci.variant_id, '00000000-0000-0000-0000-000000000000'::uuid) =
             coalesce(v_item.variant_id, '00000000-0000-0000-0000-000000000000'::uuid);
    else
      insert into public.cart_items (cart_id, product_id, variant_id, quantity)
      values (v_user_cart.id, v_item.product_id, v_item.variant_id, v_target_qty);
    end if;

    v_merged_count := v_merged_count + 1;
  end loop;

  -- حذف سلة الزائر وبنودها (ON DELETE CASCADE) داخل نفس المعاملة.
  delete from public.carts where id = v_guest_cart.id;

  return pg_catalog.jsonb_build_object(
    'merged_count', v_merged_count,
    'capped_count', v_capped_count,
    'skipped_count', v_skipped_count,
    'user_cart_id', v_user_cart.id
  );
end;
$$;

revoke all on function public.merge_guest_cart_atomic(uuid, text) from public, anon, authenticated;
grant execute on function public.merge_guest_cart_atomic(uuid, text) to service_role;
