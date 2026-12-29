-- إضافة قسم «عبايات واسعة» تحت قسم العبايات — إضافي وغير مدمر.
-- ⚠️ هذا الملف محلي فقط ولم يُطبَّق على Supabase Production (ncknmtdrbjoduxljlsii).
-- لا يحذف أو يعدّل أي منتج أو تصنيف قائم.

insert into public.categories (department, slug, name, description, sort_order)
values
  ('abayas', 'wide-abayas', 'عبايات واسعة', 'عبايات واسعة ومريحة بقصّات فضفاضة أنيقة.', 35)
on conflict (department, slug) do nothing;
