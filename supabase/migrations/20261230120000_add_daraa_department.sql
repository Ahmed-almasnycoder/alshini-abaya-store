-- إضافة قسم «الدروع» الرئيسي وتصنيفاته الفرعية — إضافي وغير مدمر.
-- ⚠️ هذا الملف محلي فقط ولم يُطبَّق على Supabase Production (ncknmtdrbjoduxljlsii).
-- لا يحذف أو يعدّل أي منتج أو طلب أو تصنيف قائم في قسم العبايات.

-- 1) توسيع قيد الأقسام المسموحة ليشمل قسم الدروع مع الإبقاء على القيم السابقة للتوافق.
alter table public.categories
  drop constraint if exists categories_department_valid;

alter table public.categories
  add constraint categories_department_valid
  check (department in ('abayas', 'daraa', 'cosmetics', 'accessories'));

comment on table public.categories is
  'تصنيفات المتجر ضمن الأقسام الرئيسية المعتمدة (abayas، daraa). القيم القديمة محفوظة للتوافق فقط.';

-- 2) بذر التصنيف الجذري للدروع والأقسام الفرعية الستة بشكل آمن ومتكرر (idempotent).
insert into public.categories (department, slug, name, description, sort_order)
values
  ('daraa', 'daraa', 'الدروع', 'التصنيف الجذري لقسم الدروع.', 0),
  ('daraa', 'adani-daraa', 'دروع عدنية', 'دروع عدنية منسدلة بأقمشة ناعمة ولمسات راقية.', 10),
  ('daraa', 'sanaani-daraa', 'دروع صنعانية', 'دروع صنعانية أصيلة بتطريز الصدرية والأكمام.', 20),
  ('daraa', 'occasion-daraa', 'دروع مناسبات', 'دروع سهرة ومناسبات بتفاصيل لؤلؤية وحريرية.', 30),
  ('daraa', 'daily-daraa', 'دروع يومية', 'دروع يومية مريحة بخامات خفيفة وهادئة.', 40),
  ('daraa', 'embroidered-daraa', 'دروع مطرّزة', 'دروع فاخرة بتطريز بارز وتفاصيل دقيقة.', 50),
  ('daraa', 'shawl-sets', 'أطقم شال', 'أطقم درع مع شال متناسق لإطلالة متكاملة.', 60)
on conflict (department, slug) do nothing;
