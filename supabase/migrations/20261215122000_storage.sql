-- =============================================================
-- 20261215122000_storage.sql
-- Buckets وسياسات Storage (المرحلة 5)
--
-- القواعد:
-- - صور المنتجات والتصنيفات عامة للقراءة، والكتابة للإدارة فقط.
-- - إيصالات الدفع في bucket خاص تماماً: لا روابط عامة إطلاقاً.
-- - مسار إيصال الدفع: {auth.uid()}/{order_id}/{file_name}
-- - العميل يرفع لطلب يملكه وغير ملغى، ولا يعدّل/يحذف إيصالاً بعد رفعه.
-- - قراءة الإيصال لصاحبه أو للإدارة فقط؛ التعديل والحذف للإدارة فقط.
-- - RLS على storage.objects مفعّل افتراضياً في Supabase Storage.
--
-- ملاحظة: PostgreSQL يتحقق من نوع MIME المعلن وحجمه وامتداد المسار،
-- أما التحقق من البايتات السحرية الفعلية للملف فيتم في الخادم قبل الرفع
-- عبر src/lib/storage/validation.ts.
-- =============================================================

-- ---------- Buckets ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'product-images',
    'product-images',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'category-images',
    'category-images',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp']
  ),
  (
    'payment-proofs',
    'payment-proofs',
    false,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update
set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ---------- صور المنتجات (product-images) ----------
-- القراءة العامة تشمل قائمة الملفات؛ ملفات bucket العام تُقرأ أيضاً بالرابط العام.

drop policy if exists "product_images_storage_public_read" on storage.objects;
create policy "product_images_storage_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "product_images_storage_admin_insert" on storage.objects;
create policy "product_images_storage_admin_insert"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_storage_admin_update" on storage.objects;
create policy "product_images_storage_admin_update"
on storage.objects
for update
to authenticated
using (bucket_id = 'product-images' and public.is_admin())
with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "product_images_storage_admin_delete" on storage.objects;
create policy "product_images_storage_admin_delete"
on storage.objects
for delete
to authenticated
using (bucket_id = 'product-images' and public.is_admin());

-- ---------- صور التصنيفات (category-images) ----------

drop policy if exists "category_images_storage_public_read" on storage.objects;
create policy "category_images_storage_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'category-images');

drop policy if exists "category_images_storage_admin_insert" on storage.objects;
create policy "category_images_storage_admin_insert"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'category-images' and public.is_admin());

drop policy if exists "category_images_storage_admin_update" on storage.objects;
create policy "category_images_storage_admin_update"
on storage.objects
for update
to authenticated
using (bucket_id = 'category-images' and public.is_admin())
with check (bucket_id = 'category-images' and public.is_admin());

drop policy if exists "category_images_storage_admin_delete" on storage.objects;
create policy "category_images_storage_admin_delete"
on storage.objects
for delete
to authenticated
using (bucket_id = 'category-images' and public.is_admin());

-- ---------- إيصالات الدفع (payment-proofs — خاص) ----------

-- القراءة: صاحب المجلد أو الإدارة فقط. تُستخدم عبر روابط موقعة قصيرة العمر.
drop policy if exists "payment_proofs_storage_select_own_or_admin" on storage.objects;
create policy "payment_proofs_storage_select_own_or_admin"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'payment-proofs'
  and (
    (storage.foldername(name))[1] = auth.uid()::text
    or public.is_admin()
  )
);

-- الرفع: للعميل في مجلده فقط، وبنيَة مسار من ثلاثة أجزاء، ولطلب يملكه وغير ملغى.
-- لا سياسة UPDATE: لا يمكن استبدال إيصال مرفوع.
drop policy if exists "payment_proofs_storage_insert_own_order" on storage.objects;
create policy "payment_proofs_storage_insert_own_order"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'payment-proofs'
  and array_length(storage.foldername(name), 1) = 2
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1
    from public.orders o
    where o.id::text = (storage.foldername(name))[2]
      and o.user_id = auth.uid()
      and o.status <> 'cancelled'
  )
);

-- المراجعة/الحذف للإدارة فقط.
drop policy if exists "payment_proofs_storage_admin_update" on storage.objects;
create policy "payment_proofs_storage_admin_update"
on storage.objects
for update
to authenticated
using (bucket_id = 'payment-proofs' and public.is_admin())
with check (bucket_id = 'payment-proofs' and public.is_admin());

drop policy if exists "payment_proofs_storage_admin_delete" on storage.objects;
create policy "payment_proofs_storage_admin_delete"
on storage.objects
for delete
to authenticated
using (bucket_id = 'payment-proofs' and public.is_admin());
