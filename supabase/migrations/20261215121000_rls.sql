-- =============================================================
-- 20261215121000_rls.sql
-- سياسات RLS والأمان (المرحلة 2.3)
--
-- القواعد:
-- - الزائر يقرأ الكتالوج المنشور فقط.
-- - العميل يقرأ/يعدّل بياناته المسموح بها فقط.
-- - لا وصول لطلبات أو إيصالات مستخدم آخر.
-- - لا يستطيع العميل تغيير حالة الطلب أو الدفع.
-- - الإدارة وحدها تدير الكتالوج والطلبات والحالات.
-- - الطلبات تُنشأ من الخادم (service role) لا من العميل.
-- =============================================================

-- ---------- تفعيل RLS ----------

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payment_proofs enable row level security;
alter table public.store_settings enable row level security;

-- ---------- الملفات الشخصية ----------

create policy "profiles_select_own_or_admin"
on public.profiles
for select
to authenticated
using (id = auth.uid() or public.is_admin());

-- العميل يعدّل ملفه فقط؛ trigger يمنع تغيير الدور أو المعرّف.
create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy "profiles_admin_update_any"
on public.profiles
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- لا سياسة INSERT: الملف يُنشأ عبر trigger من auth.users فقط.
-- لا سياسة DELETE: حذف الحساب يتم من Auth أو service role.

-- ---------- التصنيفات ----------

create policy "categories_public_read_active"
on public.categories
for select
to anon, authenticated
using (is_active);

create policy "categories_admin_all"
on public.categories
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- المنتجات ----------

create policy "products_public_read_published"
on public.products
for select
to anon, authenticated
using (is_published and is_active);

create policy "products_admin_all"
on public.products
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- صور المنتجات ----------

create policy "product_images_public_read_published"
on public.product_images
for select
to anon, authenticated
using (
  exists (
    select 1
    from public.products p
    where p.id = product_id
      and p.is_published
      and p.is_active
  )
);

create policy "product_images_admin_all"
on public.product_images
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- متغيرات المنتجات ----------

create policy "product_variants_public_read_published"
on public.product_variants
for select
to anon, authenticated
using (
  is_active
  and exists (
    select 1
    from public.products p
    where p.id = product_id
      and p.is_published
      and p.is_active
  )
);

create policy "product_variants_admin_all"
on public.product_variants
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- المفضلة ----------

create policy "wishlist_items_select_own"
on public.wishlist_items
for select
to authenticated
using (user_id = auth.uid());

create policy "wishlist_items_insert_own"
on public.wishlist_items
for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.products p
    where p.id = product_id
      and p.is_published
      and p.is_active
  )
);

create policy "wishlist_items_delete_own"
on public.wishlist_items
for delete
to authenticated
using (user_id = auth.uid());

-- لا UPDATE: عنصر المفضلة إما موجود أو محذوف.

-- ---------- الطلبات ----------

create policy "orders_select_own_or_admin"
on public.orders
for select
to authenticated
using (user_id = auth.uid() or public.is_admin());

-- لا INSERT للعميل: إنشاء الطلب يتم في الخادم بعد التحقق من الأسعار والمخزون.
create policy "orders_admin_update"
on public.orders
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- لا سياسة DELETE: الطلبات وسجل التدقيق لا تُحذف؛ الإلغاء عبر status = 'cancelled'.

-- ---------- بنود الطلب ----------

create policy "order_items_select_own_or_admin"
on public.order_items
for select
to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_id
      and (o.user_id = auth.uid() or public.is_admin())
  )
);

-- لا سياسة INSERT: إنشاء الطلب وبنوده مستقبلاً عبر الخادم الموثوق (service role) فقط،
-- وليس من جلسة authenticated؛ صلاحية INSERT مسحوبة من anon وauthenticated أدناه.
create policy "order_items_admin_update"
on public.order_items
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- لا سياسة DELETE: بنود الطلب وسجل التدقيق غير قابلة للحذف.

-- ---------- سجل حالات الطلب ----------

create policy "order_status_history_select_own_or_admin"
on public.order_status_history
for select
to authenticated
using (
  exists (
    select 1
    from public.orders o
    where o.id = order_id
      and (o.user_id = auth.uid() or public.is_admin())
  )
);

-- لا سياسة INSERT للعميل: الكتابة تتم عبر trigger آمن.
-- لا UPDATE/DELETE: سجل تدقيق غير قابل للتعديل.

-- ---------- إيصالات الدفع ----------

create policy "payment_proofs_select_own_or_admin"
on public.payment_proofs
for select
to authenticated
using (
  uploaded_by = auth.uid()
  or exists (
    select 1
    from public.orders o
    where o.id = order_id
      and (o.user_id = auth.uid() or public.is_admin())
  )
);

-- لا سياسة INSERT للعميل: السجل يُنشأ عبر خدمة الخادم (service role) بعد التحقق من
-- ملكية الطلب والملف، وtrigger payment_proofs_prepare_insert يفرض status = 'pending'
-- ويمنع تعيين reviewed_by/reviewed_at/review_note من العميل.

-- المراجعة والتعديل للإدارة فقط.
create policy "payment_proofs_admin_update"
on public.payment_proofs
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- لا سياسة DELETE: الإيصالات جزء من سجل التدقيق ولا تُحذف؛ الرفض عبر status = 'rejected'.

-- ---------- إعدادات المتجر ----------

create policy "store_settings_public_read"
on public.store_settings
for select
to anon, authenticated
using (true);

create policy "store_settings_admin_update"
on public.store_settings
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- صلاحيات الدوال ----------

-- سحب صلاحيات الكتابة المباشرة غير المسموحة من أدوار العميل.
revoke insert, delete on table public.orders from anon, authenticated;
revoke insert, delete on table public.order_items from anon, authenticated;
revoke insert, update, delete on table public.order_status_history from anon, authenticated;
revoke insert, delete on table public.payment_proofs from anon, authenticated;
revoke insert, delete on table public.profiles from anon, authenticated;
revoke update on table public.wishlist_items from anon, authenticated;
revoke insert, delete on table public.store_settings from anon, authenticated;
revoke insert, update, delete on table public.categories from anon;
revoke insert, update, delete on table public.products from anon;
revoke insert, update, delete on table public.product_images from anon;
revoke insert, update, delete on table public.product_variants from anon;
revoke update on table public.profiles from anon;
revoke insert, delete on table public.wishlist_items from anon;
revoke update on table public.orders from anon;
revoke update on table public.order_items from anon;
revoke update on table public.payment_proofs from anon;
revoke update on table public.store_settings from anon;

-- is_admin تُستدعى داخل السياسات، فتحتاج صلاحية تنفيذ.
grant execute on function public.is_admin() to anon, authenticated;

-- دوال داخلية لا تُستدعى من العملاء.
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.prevent_profile_role_escalation() from public, anon, authenticated;
revoke all on function public.record_order_status_change() from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.enforce_order_totals() from public, anon, authenticated;
revoke all on function public.prepare_payment_proof_insert() from public, anon, authenticated;
revoke all on function public.prevent_order_audit_delete() from public, anon, authenticated;
