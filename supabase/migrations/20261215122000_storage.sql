-- =============================================================
-- 20261215122000_storage.sql
-- Buckets وسياسات Storage (المرحلة 5)
--
-- القواعد:
-- - صور المنتجات والتصنيفات عامة للقراءة، والكتابة للإدارة فقط.
-- - إيصالات الدفع في bucket خاص تماماً: لا روابط عامة إطلاقاً.
-- - مسار إيصال الدفع: {auth.uid()}/{order_id}/{file_name}
-- - لا كتابة مباشرة للعميل على payment-proofs (لا INSERT في RLS)؛ الرفع عبر خدمة الخادم.
-- - قراءة الإيصال لصاحبه أو للإدارة فقط؛ التحديث للإدارة فقط، ولا حذف.
-- - RLS على storage.objects مفعّل افتراضياً في Supabase Storage.
--
-- ملاحظة: PostgreSQL يتحقق من نوع MIME المعلن وحجمه،
-- أما التحقق من البايتات السحرية الفعلية والامتداد فيتم في خدمة الخادم
-- قبل الرفع عبر src/lib/storage/validation.ts وpayment-proof-upload.ts.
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

-- لا سياسة INSERT للعميل: الرفع يتم عبر خدمة الخادم بمفتاح service role
-- بعد التحقق من ملكية الطلب وحالة الملف (انظر src/lib/storage/payment-proof-upload.ts).
-- السياسة القديمة تُزال إن وُجدت في بيئة سابقة.
drop policy if exists "payment_proofs_storage_insert_own_order" on storage.objects;

-- لا سياسة DELETE: الإيصالات جزء من سجل التدقيق ولا تُحذف من العميل ولا من جلسة الإدارة.
drop policy if exists "payment_proofs_storage_admin_delete" on storage.objects;

-- المراجعة/التحديث للإدارة فقط، ولا يمكن نقل الكائن إلى bucket آخر.
drop policy if exists "payment_proofs_storage_admin_update" on storage.objects;
create policy "payment_proofs_storage_admin_update"
on storage.objects
for update
to authenticated
using (bucket_id = 'payment-proofs' and public.is_admin())
with check (bucket_id = 'payment-proofs' and public.is_admin());
