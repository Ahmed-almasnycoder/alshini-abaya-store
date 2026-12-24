-- المرحلة الأولى من إعادة تصميم الكتالوج — إضافي وغير مدمر.
-- ⚠️ هذا الملف محلي فقط ولم يُطبَّق على Supabase Production (ncknmtdrbjoduxljlsii).
-- لا يحذف أو يعدّل أي منتج أو طلب أو تصنيف قائم؛ ولا ينقل المنتج الحالي «عباية نصف القمر».
-- يُطبَّق فقط بعد موافقة صاحب المشروع وبعد dry-run.

-- 1) حقول مواصفات اختيارية على المنتج (كلها nullable وآمنة للمنتجات الحالية).
alter table public.products
  add column if not exists model_number text,
  add column if not exists fabric text,
  add column if not exists cut text,
  add column if not exists sleeve text,
  add column if not exists tarha text;

alter table public.products
  add constraint products_model_number_valid
    check (model_number is null or char_length(btrim(model_number)) between 1 and 60),
  add constraint products_fabric_valid
    check (fabric is null or char_length(btrim(fabric)) between 1 and 80),
  add constraint products_cut_valid
    check (cut is null or char_length(btrim(cut)) between 1 and 80),
  add constraint products_sleeve_valid
    check (sleeve is null or char_length(btrim(sleeve)) between 1 and 80),
  add constraint products_tarha_valid
    check (tarha is null or char_length(btrim(tarha)) between 1 and 120);

comment on column public.products.model_number is
  'رقم الموديل المعروض للعميل (اختياري، قابل للبحث) — لا يُستبدل برمز SKU الداخلي.';
comment on column public.products.fabric is 'نوع القماش (اختياري).';
comment on column public.products.cut is 'قصة العباية (اختياري).';
comment on column public.products.sleeve is 'وصف الكم (اختياري).';
comment on column public.products.tarha is 'تفاصيل الطرحة المرفقة (اختياري).';

-- 2) مسار صورة التصنيف (اختياري؛ الصور تُرفع إلى bucket category-images).
alter table public.categories
  add column if not exists image_path text;

alter table public.categories
  add constraint categories_image_path_valid
    check (image_path is null or char_length(btrim(image_path)) between 1 and 300);

comment on column public.categories.image_path is
  'مسار صورة التصنيف داخل bucket category-images (اختياري).';

-- 3) بذر الأقسام الخمسة المعتمدة تحت قسم العبايات.
--    لا يُعدَّل تصنيف abayas القديم ولا المنتجات الحالية.
insert into public.categories (department, slug, name, description, sort_order)
values
  ('abayas', 'black-abayas', 'عبايات سوداء', 'عبايات سوداء بقصّات يومية ومناسبات.', 10),
  ('abayas', 'colored-abayas', 'عبايات ملونة', 'عبايات ملونة بدرجات وأقمشة مختارة.', 20),
  ('abayas', 'girls-abayas', 'عبايات بناتي', 'عبايات بناتي بقصّات مريحة وأنيقة.', 30),
  ('abayas', 'khimars', 'خمارات', 'خمارات بأقمشة خفيفة وتغطية مريحة.', 40),
  ('abayas', 'niqabs', 'براقع', 'براقع بتصاميم عملية ومريحة.', 50)
on conflict (department, slug) do nothing;

-- 4) تحديث فهرس البحث ليشمل حقول المواصفات الجديدة.
drop index if exists public.products_search_trgm_idx;

create index products_search_trgm_idx on public.products
using gin ((
  name || ' ' ||
  coalesce(subtitle, '') || ' ' ||
  coalesce(description, '') || ' ' ||
  coalesce(model_number, '') || ' ' ||
  coalesce(fabric, '') || ' ' ||
  coalesce(cut, '') || ' ' ||
  coalesce(sleeve, '') || ' ' ||
  coalesce(tarha, '')
) extensions.gin_trgm_ops);
