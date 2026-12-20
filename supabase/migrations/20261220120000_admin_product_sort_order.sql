-- =============================================================
-- 20261220120000_admin_product_sort_order.sql
-- ترتيب ظهور المنتجات في لوحة الإدارة والكتالوج
--
-- السبب:
-- نموذج إدارة المنتجات يتضمن حقل «ترتيب ظهور المنتج»، ومخطط products
-- الحالي لا يحتوي عموداً مخصصاً لذلك (يوجد فقط created_at/is_featured).
-- الإضافة غير مدمرة: عمود integer بقيمة افتراضية 0 مع قيد عدم السالب وفهرس
-- لترتيب قراءة الكتالوج. لا تغيير على سياسات RLS أو GRANTs لأن صلاحيات
-- products الحالية للإدارة عبر public.is_admin() تغطي العمود الجديد.
--
-- الحالة: لم تُطبَّق على Supabase Production؛ تتطلب موافقة صريحة.
-- =============================================================

alter table public.products
  add column if not exists sort_order integer not null default 0
  constraint products_sort_order_non_negative check (sort_order >= 0);

comment on column public.products.sort_order is
  'ترتيب ظهور المنتج في الكتالوج (الأصغر أولاً)، ثم الأحدث عند التساوي.';

create index if not exists products_sort_order_idx
  on public.products (sort_order asc, created_at desc);
