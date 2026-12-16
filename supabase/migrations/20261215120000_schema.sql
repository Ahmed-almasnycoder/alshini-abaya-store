-- =============================================================
-- 20261215120000_schema.sql
-- مخطط قاعدة البيانات الأساسي لمتجر الأوائل (المرحلة 2.2)
--
-- المبادئ:
-- - متجر واحد (Single-tenant) — لا جداول بائعين أو متاجر متعددة.
-- - الأسعار أعداد صحيحة بالريال اليمني (YER) بلا كسور.
-- - طلبات العملاء تحتفظ بنسخة ثابتة من اسم المنتج وسعره وكميته.
-- - لا تُحتسب إجماليات الطلب من العميل؛ تُكتب من الخادم فقط.
-- - RLS مُفعّل في migration منفصل (20261215121000_rls.sql).
-- =============================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ---------- الأنواع ----------

create type public.user_role as enum ('customer', 'admin');

create type public.product_badge as enum ('new', 'bestseller', 'sale', 'exclusive');

create type public.order_status as enum (
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled'
);

create type public.payment_status as enum (
  'unpaid',
  'awaiting_review',
  'paid',
  'rejected',
  'refunded'
);

create type public.payment_method as enum ('cod', 'bank_transfer');

create type public.payment_proof_status as enum ('pending', 'approved', 'rejected');

-- ---------- دوال مساعدة ----------

-- تحديث updated_at تلقائياً عند أي تعديل.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- الملفات الشخصية ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  role public.user_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_length check (full_name is null or char_length(full_name) <= 120),
  constraint profiles_phone_length check (phone is null or char_length(phone) <= 20)
);

comment on table public.profiles is
  'ملف العميل/المدير، مرتبط بـ auth.users. الدور الافتراضي customer ولا يمكن ترقيته من العميل.';

-- هل المستخدم الحالي مدير؟ security definer لتجاوز RLS على profiles
-- ولتفادي أي استدعاء متكرر للسياسة نفسها.
-- تُعرَّف بعد جدول profiles لأن جسم الدالة يُتحقق منه عند الإنشاء.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- إنشاء ملف شخصي تلقائياً لكل مستخدم Auth جديد.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    pg_catalog.left(
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''),
      120
    ),
    pg_catalog.left(
      nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'phone'), ''),
      20
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- منع المستخدم من ترقية نفسه أو تغيير معرّفه.
create or replace function public.prevent_profile_role_escalation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'تغيير معرّف الملف الشخصي غير مسموح';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception 'تغيير تاريخ إنشاء الحساب غير مسموح';
  end if;

  if new.role is distinct from old.role then
    -- service_role (أو SQL إداري) يعمل بلا JWT؛ نسمح له صراحةً.
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'تغيير الدور غير مسموح';
    end if;
  end if;

  return new;
end;
$$;

create trigger profiles_prevent_role_escalation
before update on public.profiles
for each row
execute function public.prevent_profile_role_escalation();

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

-- ---------- التصنيفات ----------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  department text not null
    constraint categories_department_valid
    check (department in ('abayas', 'cosmetics', 'accessories')),
  slug text not null,
  name text not null,
  description text,
  is_active boolean not null default true,
  sort_order integer not null default 0
    constraint categories_sort_order_non_negative check (sort_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_department_slug_unique unique (department, slug)
);

comment on table public.categories is
  'تصنيفات فرعية داخل الأقسام الثلاثة (مثل: عبايات المناسبات، العطور). department يحدد القسم الأعلى.';

create index categories_active_idx on public.categories (department, sort_order)
where is_active;

create trigger categories_set_updated_at
before update on public.categories
for each row
execute function public.set_updated_at();

-- ---------- المنتجات ----------

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories (id) on delete restrict,
  slug text not null unique,
  name text not null,
  subtitle text,
  description text,
  price integer not null
    constraint products_price_non_negative check (price >= 0),
  compare_at_price integer
    constraint products_compare_at_price_valid
    check (compare_at_price is null or compare_at_price > price),
  rating numeric(2, 1) not null default 0
    constraint products_rating_range check (rating >= 0 and rating <= 5),
  reviews_count integer not null default 0
    constraint products_reviews_count_non_negative check (reviews_count >= 0),
  badge public.product_badge,
  stock_quantity integer not null default 0
    constraint products_stock_non_negative check (stock_quantity >= 0),
  sku text unique,
  is_featured boolean not null default false,
  is_published boolean not null default false,
  is_active boolean not null default true,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint products_name_not_blank check (char_length(btrim(name)) > 0)
);

comment on table public.products is
  'منتجات المتجر. تظهر للعامة فقط عندما تكون is_published و is_active. stock_quantity يُستخدم للمنتجات بلا متغيرات.';

create index products_category_idx on public.products (category_id);
create index products_public_idx on public.products (is_published, is_active, created_at desc);
create index products_featured_idx on public.products (is_featured)
where is_featured and is_published and is_active;
create index products_search_trgm_idx on public.products
using gin ((name || ' ' || coalesce(subtitle, '') || ' ' || coalesce(description, '')) extensions.gin_trgm_ops);

create trigger products_set_updated_at
before update on public.products
for each row
execute function public.set_updated_at();

-- صور المنتجات — المسار داخل Storage، لا رابط كامل.
create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  storage_path text not null,
  alt_text text,
  sort_order integer not null default 0
    constraint product_images_sort_order_non_negative check (sort_order >= 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  constraint product_images_path_unique unique (product_id, storage_path)
);

comment on table public.product_images is
  'صور المنتج داخل bucket product-images. صورة أساسية واحدة لكل منتج.';

create index product_images_product_idx on public.product_images (product_id, sort_order);
create unique index product_images_one_primary_idx on public.product_images (product_id)
where is_primary;

-- المتغيرات (مقاس/لون) — اختيارية.
create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  size text,
  color_name text,
  color_hex text
    constraint product_variants_color_hex_format
    check (color_hex is null or color_hex ~ '^#[0-9a-fA-F]{6}$'),
  sku text unique,
  price_delta integer not null default 0
    constraint product_variants_price_delta_non_negative check (price_delta >= 0),
  stock_quantity integer not null default 0
    constraint product_variants_stock_non_negative check (stock_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variants_has_attribute check (size is not null or color_name is not null)
);

comment on table public.product_variants is
  'مقاسات/ألوان المنتج ومخزون كل متغير. إن وُجدت متغيرات نشطة فهي مصدر الإتاحة بدل stock_quantity.';

create unique index product_variants_unique_combination_idx
on public.product_variants (
  product_id,
  coalesce(size, ''),
  coalesce(color_name, '')
);

create index product_variants_product_idx on public.product_variants (product_id)
where is_active;

create trigger product_variants_set_updated_at
before update on public.product_variants
for each row
execute function public.set_updated_at();

-- ---------- المفضلة ----------

create table public.wishlist_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

comment on table public.wishlist_items is
  'مفضلة العميل المسجّل. الزائر يحتفظ بمفضلته في الذاكرة فقط حتى يسجّل الدخول.';

create index wishlist_items_product_idx on public.wishlist_items (product_id);

-- ---------- إعدادات المتجر ----------

create table public.store_settings (
  id boolean primary key default true constraint store_settings_singleton check (id),
  store_name text not null default 'الأوائل',
  currency text not null default 'YER'
    constraint store_settings_currency_yer check (currency = 'YER'),
  tax_enabled boolean not null default false,
  tax_rate numeric(5, 2) not null default 0
    constraint store_settings_tax_rate_range check (tax_rate >= 0 and tax_rate <= 100),
  shipping_fee integer not null default 0
    constraint store_settings_shipping_non_negative check (shipping_fee >= 0),
  free_shipping_threshold integer
    constraint store_settings_free_shipping_non_negative
    check (free_shipping_threshold is null or free_shipping_threshold >= 0),
  bank_name text,
  bank_account_name text,
  bank_account_number text,
  bank_iban text,
  bank_notes text,
  contact_phone text,
  contact_email text,
  contact_address text,
  updated_at timestamptz not null default now(),
  constraint store_settings_tax_consistent check (tax_enabled = false or tax_rate > 0)
);

comment on table public.store_settings is
  'صف واحد فقط لإعدادات المتجر: العملة YER، الضريبة معطلة في الإصدار الأول، وبيانات التحويل البنكي.';

insert into public.store_settings (id) values (true) on conflict (id) do nothing;

create trigger store_settings_set_updated_at
before update on public.store_settings
for each row
execute function public.set_updated_at();

-- ---------- الطلبات ----------

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique
    default (
      'AW-' || to_char(now(), 'YYYYMMDD') || '-' ||
      upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))
    ),
  user_id uuid references public.profiles (id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  customer_email text,
  shipping_address text not null,
  city text,
  notes text,
  subtotal integer not null
    constraint orders_subtotal_non_negative check (subtotal >= 0),
  shipping_fee integer not null default 0
    constraint orders_shipping_non_negative check (shipping_fee >= 0),
  discount_total integer not null default 0
    constraint orders_discount_non_negative check (discount_total >= 0),
  total integer not null
    constraint orders_total_non_negative check (total >= 0),
  currency text not null default 'YER'
    constraint orders_currency_yer check (currency = 'YER'),
  status public.order_status not null default 'pending',
  payment_status public.payment_status not null default 'unpaid',
  payment_method public.payment_method not null,
  placed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_total_matches_parts
    check (total = subtotal + shipping_fee - discount_total)
);

comment on table public.orders is
  'الطلبات. تُنشأ من الخادم فقط (service role) بعد التحقق من الأسعار والمخزون؛ لا يكتب العميل الإجماليات.';

create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_payment_status_idx on public.orders (payment_status);

create trigger orders_set_updated_at
before update on public.orders
for each row
execute function public.set_updated_at();

-- بنود الطلب — نسخة ثابتة من المنتج وقت الطلب.
create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  product_slug text,
  variant_label text,
  image_path text,
  unit_price integer not null
    constraint order_items_unit_price_non_negative check (unit_price >= 0),
  quantity integer not null
    constraint order_items_quantity_positive check (quantity > 0),
  line_total integer generated always as (unit_price * quantity) stored,
  created_at timestamptz not null default now()
);

comment on table public.order_items is
  'بنود الطلب مع نسخة الاسم والسعر والكمية. تبقى صحيحة حتى لو حُذف المنتج أو تغيّر سعره لاحقاً.';

create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

-- إجمالي الطلب لا يُحدَّث إلا إذا طابق مجموع البنود + الشحن - الخصم.
create or replace function public.enforce_order_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  items_subtotal bigint;
begin
  select coalesce(sum(oi.line_total), 0)
    into items_subtotal
    from public.order_items oi
    where oi.order_id = new.id;

  if new.subtotal::bigint is distinct from items_subtotal then
    raise exception 'مجموع الطلب يجب أن يطابق مجموع بنوده';
  end if;

  if new.total::bigint is distinct from
     (items_subtotal + new.shipping_fee - new.discount_total) then
    raise exception 'إجمالي الطلب يجب أن يطابق البنود والشحن والخصم';
  end if;

  return new;
end;
$$;

create trigger orders_enforce_totals
before update of subtotal, shipping_fee, discount_total, total on public.orders
for each row
execute function public.enforce_order_totals();

-- سجل حالات الطلب والدفع.
create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status not null,
  payment_status public.payment_status,
  note text,
  changed_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

comment on table public.order_status_history is
  'سجل تدقيق لتغيرات حالة الطلب وحالة الدفع، يُكتب تلقائياً عبر trigger.';

create index order_status_history_order_idx
on public.order_status_history (order_id, created_at desc);

-- تسجيل الحالة عند إنشاء الطلب وعند كل تغيير.
create or replace function public.record_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, status, payment_status, note, changed_by)
    values (new.id, new.status, new.payment_status, 'إنشاء الطلب', auth.uid());
    return new;
  end if;

  if new.status is distinct from old.status
     or new.payment_status is distinct from old.payment_status then
    insert into public.order_status_history (order_id, status, payment_status, changed_by)
    values (new.id, new.status, new.payment_status, auth.uid());
  end if;

  return new;
end;
$$;

create trigger orders_record_status_change
after insert or update of status, payment_status on public.orders
for each row
execute function public.record_order_status_change();

-- ---------- إثباتات الدفع ----------

create table public.payment_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  uploaded_by uuid references public.profiles (id) on delete set null,
  storage_path text not null,
  file_name text not null,
  mime_type text not null
    constraint payment_proofs_mime_valid
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  file_size integer not null
    constraint payment_proofs_size_valid
    check (file_size > 0 and file_size <= 5242880),
  status public.payment_proof_status not null default 'pending',
  review_note text,
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint payment_proofs_path_unique unique (order_id, storage_path)
);

comment on table public.payment_proofs is
  'إيصالات التحويل البنكي داخل bucket خاص. الرفع لا يعني نجاح الدفع؛ الحالة تبدأ pending وتُعتمد إدارياً.';

create index payment_proofs_order_idx on public.payment_proofs (order_id, created_at desc);
create index payment_proofs_status_idx on public.payment_proofs (status);

-- الإيصال يُنشأ من الخادم فقط بحالة pending، وبمسار يطابق المستخدم والطلب.
create or replace function public.prepare_payment_proof_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.uploaded_by is null then
    raise exception 'معرّف رافع الإيصال مطلوب';
  end if;

  if new.storage_path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9][A-Za-z0-9._-]{0,127}$'
     or split_part(new.storage_path, '/', 1) is distinct from new.uploaded_by::text
     or split_part(new.storage_path, '/', 2) is distinct from new.order_id::text then
    raise exception 'مسار إيصال الدفع يجب أن يكون {user_id}/{order_id}/{file_name} ومطابقًا للطلب والمستخدم';
  end if;

  if new.file_name is distinct from split_part(new.storage_path, '/', 3) then
    raise exception 'اسم ملف الإيصال يجب أن يطابق اسم الكائن في مسار التخزين';
  end if;

  if not exists (
    select 1
    from public.orders o
    where o.id = new.order_id
      and o.user_id = new.uploaded_by
      and o.status <> 'cancelled'
  ) then
    raise exception 'الإيصال يجب أن يخص طلبًا يملكه الرافع وغير ملغى';
  end if;

  new.status := 'pending';
  new.reviewed_by := null;
  new.reviewed_at := null;
  new.review_note := null;

  return new;
end;
$$;

create trigger payment_proofs_prepare_insert
before insert on public.payment_proofs
for each row
execute function public.prepare_payment_proof_insert();

-- ---------- منع الحذف الفعلي للطلبات وسجل التدقيق ----------

create or replace function public.prevent_order_audit_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'حذف الطلبات وسجل التدقيق غير مسموح؛ استخدمي الإلغاء أو الأرشفة';
end;
$$;

create trigger orders_prevent_delete
before delete on public.orders
for each row
execute function public.prevent_order_audit_delete();

create trigger order_items_prevent_delete
before delete on public.order_items
for each row
execute function public.prevent_order_audit_delete();

create trigger order_status_history_prevent_delete
before delete on public.order_status_history
for each row
execute function public.prevent_order_audit_delete();

create trigger payment_proofs_prevent_delete
before delete on public.payment_proofs
for each row
execute function public.prevent_order_audit_delete();

-- ---------- بذور الإعدادات الأساسية ----------
-- الأقسام الثلاثة العليا فقط؛ المنتجات والتصنيفات الفرعية يدخلها المدير لاحقاً.

insert into public.categories (department, slug, name, description, sort_order)
values
  ('abayas', 'abayas', 'العبايات', 'قصّات يومية ومناسبات وبشوت خليجية.', 0),
  ('cosmetics', 'cosmetics', 'مستحضرات التجميل', 'مكياج وعطور وعناية بالبشرة.', 1),
  ('accessories', 'accessories', 'الإكسسوارات', 'حقائب ومجوهرات وأوشحة وأحزمة.', 2)
on conflict (department, slug) do nothing;
