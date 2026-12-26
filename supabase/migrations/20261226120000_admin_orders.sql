-- =============================================================
-- 20261226120000_admin_orders.sql
-- المرحلة 3: إدارة الطلبات يدوياً من لوحة الإدارة مع خصم/إرجاع مخزون ذري
--
-- المبادئ:
-- - غير مدمرة (Additive only): لا تحذف جداول أو بيانات أو سياسات قائمة.
-- - إنشاء الطلب اليدوي لا يخصم المخزون؛ الخصم فقط عند الانتقال إلى processing.
-- - الانتقال إلى processing يخصم كل البنود ذرياً ومرة واحدة فقط.
-- - الإلغاء يعيد المخزون مرة واحدة فقط إن كان قد خُصم سابقاً.
-- - حالة returned نهائية بلا إعادة مخزون وفق القرار المعتمد.
-- - جميع الإجراءات تتحقق من public.is_admin() ولا تُمنح لـ anon.
-- - migration جاهزة محلياً ولم تُطبَّق على Supabase Production.
-- =============================================================

-- ---------- 1. تتبع مصدر الطلب وخصم/إرجاع المخزون ----------

alter table public.orders
  add column if not exists order_source text not null default 'online',
  add column if not exists stock_deducted boolean not null default false,
  add column if not exists stock_restored_at timestamptz;

alter table public.orders
  add constraint orders_order_source_valid
    check (order_source in ('online', 'manual')),
  add constraint orders_stock_restored_consistency
    check (stock_restored_at is null or stock_deducted = false);

comment on column public.orders.order_source is
  'مصدر الطلب: online من المتجر (يُخصم مخزونه عند الإنشاء) أو manual من لوحة الإدارة (يُخصم عند processing).';
comment on column public.orders.stock_deducted is
  'هل مخزون الطلب مخصوم حالياً من products/product_variants؟';
comment on column public.orders.stock_restored_at is
  'وقت إعادة المخزون عند إلغاء طلب سبق خصمه؛ يُستخدم لمنع الإرجاع المكرر.';

-- الطلبات السابقة (كلها online) خُصم مخزونها عند الإنشاء عبر create_order_atomic.
update public.orders
   set stock_deducted = true
 where order_source = 'online';

create index if not exists orders_order_source_idx
  on public.orders (order_source, created_at desc);

-- ---------- 2. السماح بالتحويل البنكي للطلبات اليدوية ----------

create or replace function public.enforce_guest_cod_only()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.user_id is null
       and new.payment_method <> 'cod'
       and new.order_source <> 'manual' then
      raise exception 'الزائر يمكنه اختيار الدفع عند الاستلام فقط';
    end if;

    if new.user_id is not null and new.guest_access_token_hash is not null then
      raise exception 'لا يُسمح برمز تتبع زائر لطلب مستخدم مسجّل';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.user_id is not null and new.guest_access_token_hash is not null then
      raise exception 'لا يُسمح برمز تتبع زائر لطلب مستخدم مسجّل';
    end if;

    if new.user_id is null
       and new.payment_method <> 'cod'
       and new.order_source <> 'manual' then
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

revoke all on function public.enforce_guest_cod_only() from public, anon, authenticated;

-- ---------- 3. حارس كتابة الطلبات: مصدر ثابت، انتقالات معتمدة، وتتبع مخزون محمي ----------

create or replace function public.guard_order_writes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rpc boolean :=
    coalesce(pg_catalog.current_setting('app.order_transition_rpc', true), '') = 'on';
begin
  if tg_op = 'INSERT' then
    -- الطلبات الإلكترونية تُخصم عند إنشائها، واليدوية لا تُخصم عند الإنشاء.
    new.stock_deducted := (new.order_source = 'online');
    new.stock_restored_at := null;
    return new;
  end if;

  if new.id is distinct from old.id then
    raise exception 'تغيير معرّف الطلب غير مسموح';
  end if;

  if new.order_number is distinct from old.order_number then
    raise exception 'تغيير رقم الطلب غير مسموح';
  end if;

  if new.placed_at is distinct from old.placed_at then
    raise exception 'تغيير وقت تسجيل الطلب غير مسموح';
  end if;

  if new.order_source is distinct from old.order_source then
    raise exception 'مصدر الطلب غير قابل للتعديل';
  end if;

  if (new.stock_deducted is distinct from old.stock_deducted
      or new.stock_restored_at is distinct from old.stock_restored_at)
     and not v_rpc then
    raise exception 'تعديل تتبع المخزون مسموح فقط عبر الإجراء الذري للطلبات';
  end if;

  if new.status is distinct from old.status then
    if not v_rpc then
      raise exception 'تغيير حالة الطلب مسموح فقط عبر الإجراء الذري للطلبات';
    end if;

    if not (
      (old.status = 'pending' and new.status in ('confirmed', 'cancelled'))
      or (old.status = 'confirmed' and new.status in ('processing', 'cancelled'))
      or (old.status = 'processing' and new.status in ('shipped', 'cancelled'))
      or (old.status = 'shipped' and new.status = 'delivered')
      or (old.status = 'delivered' and new.status = 'returned')
    ) then
      raise exception 'انتقال حالة الطلب من "%" إلى "%" غير مسموح', old.status, new.status;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_guard_writes on public.orders;
create trigger orders_guard_writes
before insert or update on public.orders
for each row
execute function public.guard_order_writes();

revoke all on function public.guard_order_writes() from public, anon, authenticated;

-- ---------- 4. إنشاء طلب يدوي ذري (للإدارة فقط، بلا خصم مخزون) ----------

create or replace function public.create_manual_order_atomic(
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_shipping_address text,
  p_city text,
  p_notes text,
  p_payment_method public.payment_method,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item record;
  v_product public.products%rowtype;
  v_variant public.product_variants%rowtype;
  v_settings public.store_settings%rowtype;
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
  if auth.uid() is null or not public.is_admin() then
    raise exception 'هذه العملية متاحة لحساب الإدارة فقط' using errcode = '42501';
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

  if p_payment_method is null then
    raise exception 'طريقة الدفع مطلوبة';
  end if;

  if p_items is null or pg_catalog.jsonb_typeof(p_items) <> 'array' then
    raise exception 'عناصر الطلب غير صالحة';
  end if;

  v_items_count := pg_catalog.jsonb_array_length(p_items);
  if v_items_count = 0 or v_items_count > 50 then
    raise exception 'عدد عناصر الطلب يجب أن يكون بين 1 و 50';
  end if;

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
    if v_item.product_id is null
       or v_item.quantity is null
       or v_item.quantity <= 0
       or v_item.quantity > 99 then
      raise exception 'كمية أو معرّف منتج غير صالح في الطلب';
    end if;

    select *
      into v_product
      from public.products p
      where p.id = v_item.product_id;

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
          and pv.is_active;

      if not found then
        raise exception 'الخيار المحدد للمنتج "%" غير متاح حالياً', v_product.name;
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
    order_source,
    stock_deducted,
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
    null,
    null,
    null,
    'manual',
    false,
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

  return pg_catalog.jsonb_build_object(
    'order_id', v_order.id,
    'order_number', v_order.order_number,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'payment_method', v_order.payment_method,
    'order_source', v_order.order_source,
    'stock_deducted', v_order.stock_deducted,
    'subtotal', v_order.subtotal,
    'shipping_fee', v_order.shipping_fee,
    'discount_total', v_order.discount_total,
    'total', v_order.total,
    'currency', v_order.currency
  );
end;
$$;

revoke all on function public.create_manual_order_atomic(
  text,
  text,
  text,
  text,
  text,
  text,
  public.payment_method,
  jsonb
) from public, anon, authenticated;

grant execute on function public.create_manual_order_atomic(
  text,
  text,
  text,
  text,
  text,
  text,
  public.payment_method,
  jsonb
) to authenticated;

-- ---------- 5. الانتقال الذري لحالة الطلب مع خصم/إرجاع المخزون ----------

create or replace function public.transition_order_status_atomic(
  p_order_id uuid,
  p_new_status public.order_status
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_updated public.orders%rowtype;
  v_item record;
  v_product public.products%rowtype;
  v_variant public.product_variants%rowtype;
  v_qty integer;
  v_stock_deducted boolean;
  v_stock_restored_at timestamptz;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'هذه العملية متاحة لحساب الإدارة فقط' using errcode = '42501';
  end if;

  if p_order_id is null or p_new_status is null then
    raise exception 'بيانات تغيير حالة الطلب غير مكتملة';
  end if;

  select *
    into v_order
    from public.orders o
    where o.id = p_order_id
    for update;

  if not found then
    raise exception 'الطلب المطلوب غير موجود';
  end if;

  if not (
    (v_order.status = 'pending' and p_new_status in ('confirmed', 'cancelled'))
    or (v_order.status = 'confirmed' and p_new_status in ('processing', 'cancelled'))
    or (v_order.status = 'processing' and p_new_status in ('shipped', 'cancelled'))
    or (v_order.status = 'shipped' and p_new_status = 'delivered')
    or (v_order.status = 'delivered' and p_new_status = 'returned')
  ) then
    raise exception 'انتقال حالة الطلب من "%" إلى "%" غير مسموح', v_order.status, p_new_status;
  end if;

  v_stock_deducted := v_order.stock_deducted;
  v_stock_restored_at := v_order.stock_restored_at;

  if p_new_status = 'processing' and not v_stock_deducted then
    if not exists (
      select 1
      from public.order_items oi
      where oi.order_id = v_order.id
    ) then
      raise exception 'لا يمكن خصم المخزون لطلب لا يحتوي بنوداً';
    end if;

    -- خصم كل البنود بأقفال مرتبة حتمياً؛ أي فشل يتراجع عن المعاملة كاملة.
    for v_item in
      select
        oi.product_id,
        oi.variant_id,
        bool_or(oi.variant_label is not null) as had_variant,
        sum(oi.quantity)::bigint as quantity
      from public.order_items oi
      where oi.order_id = v_order.id
      group by oi.product_id, oi.variant_id
      order by
        oi.product_id,
        coalesce(oi.variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
    loop
      if v_item.product_id is null
         or v_item.quantity is null
         or v_item.quantity <= 0
         or v_item.quantity > 2147483647 then
        raise exception 'لا يمكن خصم المخزون لأحد بنود الطلب';
      end if;

      v_qty := v_item.quantity::integer;

      select *
        into v_product
        from public.products p
        where p.id = v_item.product_id
        for update;

      if not found then
        raise exception 'أحد منتجات الطلب لم يعد موجوداً';
      end if;

      if v_item.variant_id is not null then
        select *
          into v_variant
          from public.product_variants pv
          where pv.id = v_item.variant_id
            and pv.product_id = v_product.id
          for update;

        if not found then
          raise exception 'أحد خيارات الطلب لم يعد موجوداً للمنتج "%"', v_product.name;
        end if;

        if v_variant.stock_quantity < v_qty then
          raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
        end if;

        update public.product_variants
           set stock_quantity = stock_quantity - v_qty
         where id = v_variant.id
           and stock_quantity >= v_qty;

        if not found then
          raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
        end if;
      else
        if v_item.had_variant then
          raise exception 'أحد خيارات الطلب لم يعد موجوداً للمنتج "%"', v_product.name;
        end if;

        if v_product.stock_quantity < v_qty then
          raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
        end if;

        update public.products
           set stock_quantity = stock_quantity - v_qty
         where id = v_product.id
           and stock_quantity >= v_qty;

        if not found then
          raise exception 'الكمية المطلوبة غير متوفرة للمنتج "%"', v_product.name;
        end if;
      end if;
    end loop;

    v_stock_deducted := true;
  elsif p_new_status = 'cancelled'
        and v_stock_deducted
        and v_stock_restored_at is null then
    -- إعادة المخزون مرة واحدة فقط للطلب الذي خُصم مخزونه سابقاً.
    for v_item in
      select
        oi.product_id,
        oi.variant_id,
        bool_or(oi.variant_label is not null) as had_variant,
        sum(oi.quantity)::bigint as quantity
      from public.order_items oi
      where oi.order_id = v_order.id
      group by oi.product_id, oi.variant_id
      order by
        oi.product_id,
        coalesce(oi.variant_id, '00000000-0000-0000-0000-000000000000'::uuid)
    loop
      if v_item.product_id is null then
        continue;
      end if;

      if v_item.quantity is null
         or v_item.quantity <= 0
         or v_item.quantity > 2147483647 then
        raise exception 'لا يمكن إرجاع المخزون لأحد بنود الطلب';
      end if;

      v_qty := v_item.quantity::integer;

      select *
        into v_product
        from public.products p
        where p.id = v_item.product_id
        for update;

      if not found then
        continue;
      end if;

      if v_item.variant_id is not null then
        update public.product_variants
           set stock_quantity = stock_quantity + v_qty
         where id = v_item.variant_id
           and product_id = v_product.id;
      elsif not v_item.had_variant then
        -- لا نُعيد مخزون المنتج اطلاقاً إذا كان البند لمتغير حُذف لاحقاً؛
        -- إعادة الكمية إلى مخزون المنتج الأساسي ستكون خاطئة.
        update public.products
           set stock_quantity = stock_quantity + v_qty
         where id = v_product.id;
      end if;
    end loop;

    v_stock_deducted := false;
    v_stock_restored_at := now();
  end if;

  perform pg_catalog.set_config('app.order_transition_rpc', 'on', true);

  update public.orders
     set status = p_new_status,
         stock_deducted = v_stock_deducted,
         stock_restored_at = v_stock_restored_at
   where id = v_order.id
   returning * into v_updated;

  perform pg_catalog.set_config('app.order_transition_rpc', '', true);

  return pg_catalog.jsonb_build_object(
    'order_id', v_updated.id,
    'order_number', v_updated.order_number,
    'previous_status', v_order.status,
    'status', v_updated.status,
    'payment_status', v_updated.payment_status,
    'stock_deducted', v_updated.stock_deducted,
    'stock_restored_at', v_updated.stock_restored_at
  );
end;
$$;

revoke all on function public.transition_order_status_atomic(
  uuid,
  public.order_status
) from public, anon, authenticated;

grant execute on function public.transition_order_status_atomic(
  uuid,
  public.order_status
) to authenticated;
