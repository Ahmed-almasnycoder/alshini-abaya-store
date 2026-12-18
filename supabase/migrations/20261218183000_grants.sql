-- =============================================================
-- 20261218183000_grants.sql
-- صلاحيات الجداول الصريحة (Least-Privilege GRANTs) لـ PostgreSQL 17 / Supabase
--
-- السبب:
-- أظهر الاختبار الحي (Phase 2.7) على مشروع Supabase السحابي أن جداول public
-- لا تحصل تلقائياً على صلاحيات لـ anon / authenticated / service_role
-- (information_schema.role_table_grants فارغ)، ما أعاد خطأ 42501
-- (permission denied for table ...) حتى مع وجود سياسات RLS صحيحة.
--
-- القاعدة:
-- منح أقل صلاحية لازمة تطابق سياسات RLS في 20261215121000_rls.sql بدقة،
-- دون منح INSERT/DELETE للعملاء أو الإدارة على الطلبات وبنودها وإيصالاتها.
-- =============================================================

-- ---------- صلاحيات الخادم الموثوق (service_role) ----------
grant select, insert, update, delete on table
  public.profiles,
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.wishlist_items,
  public.store_settings,
  public.orders,
  public.order_items,
  public.order_status_history,
  public.payment_proofs
to service_role;

-- ---------- صلاحيات الزائر (anon) ----------
-- قراءة الكتالوج العام وإعدادات المتجر فقط (RLS يصفّي الصفوف المنشورة/النشطة).
grant select on table
  public.categories,
  public.products,
  public.product_images,
  public.product_variants,
  public.store_settings
to anon;

-- ---------- صلاحيات المستخدم المسجّل (authenticated) ----------
-- الكتالوج: قراءة للجميع، وإدارة كاملة للمدير فقط عبر RLS (public.is_admin()).
grant select, insert, update, delete on table
  public.categories,
  public.products,
  public.product_images,
  public.product_variants
to authenticated;

-- إعدادات المتجر: قراءة للجميع، تعديل للمدير فقط عبر RLS.
grant select, update on table public.store_settings to authenticated;

-- الملف الشخصي: قراءة وتعديل (الدور وid وcreated_at محمية بـ trigger).
-- لا INSERT ولا DELETE (الإنشاء عبر trigger on_auth_user_created).
grant select, update on table public.profiles to authenticated;

-- المفضلة: قراءة وإضافة وحذف عناصر العميل فقط (لا UPDATE).
grant select, insert, delete on table public.wishlist_items to authenticated;

-- الطلبات وبنودها وإيصالات الدفع:
-- قراءة لصاحب الطلب/الإدارة، وتحديث للإدارة فقط عبر RLS.
-- لا INSERT ولا DELETE (الإنشاء عبر service_role فقط؛ الحذف ممنوع للتدقيق).
grant select, update on table
  public.orders,
  public.order_items,
  public.payment_proofs
to authenticated;

-- سجل حالات الطلب: قراءة فقط (الكتابة عبر trigger آمن).
grant select on table public.order_status_history to authenticated;

-- ---------- صلاحية تنفيذ is_admin ----------
grant execute on function public.is_admin() to anon, authenticated, service_role;
