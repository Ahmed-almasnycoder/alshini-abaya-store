# قاعدة البيانات — التصميم والعلاقات والسياسات

> مخطط PostgreSQL لمتجر الصيني للعبايات (متجر واحد، مشروع `AbayaBeautyStore`). يُطبَّق عبر migrations في `supabase/migrations/`.
> **آخر تحديث:** 2026-12-26

## 1. كيفية التطبيق

الملفات مرتّبة زمنياً:

| الملف | المحتوى |
| --- | --- |
| `20261215120000_schema.sql` | الأنواع، الجداول، الفهارس، الدوال والـtriggers، بذور الأقسام والإعدادات |
| `20261215121000_rls.sql` | تفعيل RLS وكل السياسات وصلاحيات الدوال |
| `20261215122000_storage.sql` | Buckets وسياسات Storage (المرحلة 5) |
| `20261218183000_grants.sql` | صلاحيات الجداول الصريحة لـSupabase PG17 (Phase 2.6/2.7) |
| `20261218230000_phase6_cart_orders.sql` | السلة المستمرة، حالة `returned`، `idempotency_key`، ودوال الطلب والدمج الذرية (Phase 6.1 — مطبقة سحابياً) |
| `20261220120000_admin_product_sort_order.sql` | عمود `products.sort_order` وقيده غير السالب وفهرسه لترتيب الظهور في لوحة الإدارة (Phase إدارة المنتجات — **مطبَّقة على Production في 2026-12-20**) |
| `20261222100000_catalog_redesign_phase1.sql` | حقول المواصفات الاختيارية الخمسة (`model_number`, `fabric`, `cut`, `sleeve`, `tarha`) + `categories.image_path` + بذر الأقسام الفرعية الخمسة تحت `abayas` بـ`on conflict do nothing` + تحديث فهرس البحث `products_search_trgm_idx` (**محلية فقط — لم تُطبَّق على Production بعد**) |
| `20261226120000_admin_orders.sql` | أعمدة `orders.order_source` (`online`/`manual`) و`stock_deducted` و`stock_restored_at` مع قيود وفهرس `orders_order_source_idx`، تحديث `enforce_guest_cod_only()` للسماح بالتحويل البنكي للطلب اليدوي فقط، حارس `orders_guard_writes`، والدالتان الذريتان `create_manual_order_atomic` و`transition_order_status_atomic` المحميتان بـ`public.is_admin()` (**محلية فقط — لم تُطبَّق على Production بعد**) |
| `20261226210000_category_link_url.sql` | عمود اختياري `categories.link_url` لتخصيص وجهة رابط القسم مع قيد `categories_link_url_valid` لحصر القيم بالمسارات الداخلية الآمنة فقط، والوجهة الافتراضية `/abayas?category=<slug>` عند تركه فارغاً (المرحلة 5.3 — **محلية فقط — لم تُطبَّق على Production بعد**) |

> **حالة التطبيق:** الترحيلات الستة الأولى (`schema`, `rls`, `storage`, `grants`, `phase6_cart_orders`, `admin_product_sort_order`) **مطبَّقة** على مشروع `AbayaBeautyStore` (`ncknmtdrbjoduxljlsii`). أما الترحيلات الثلاث الأخيرة (`20261222100000_catalog_redesign_phase1.sql` و`20261226120000_admin_orders.sql` و`20261226210000_category_link_url.sql`) فهي **محلية فقط**، ولم تُطبَّق على Production بعد بانتظار `dry-run` وموافقة صاحبة المشروع (الترحيلتان الأوليان مختبرتان على PGlite ضمن **106/106**، أما `20261226210000_category_link_url.sql` فهي مغطاة باختبارات التحقق والساكنة في `tests/category-link-url.test.ts`). لا تُطبَّق أي migration جديدة إلا بموافقة صاحبة المشروع، ولا يُنقل المنتج الحالي «عباية نصف القمر» قبل تأكيد تصنيفه. **قرار نموذج البيع المعتمد (2026-12-26):** الاستمرار عبر **واتساب فقط**، وتأجيل Checkout الإلكتروني والدفع الإلكتروني إلى المستقبل (خارج النطاق الحالي).

### الطريقة الموصى بها — Supabase CLI

```powershell
npx supabase login
npx supabase link --project-ref <PROJECT_REF>
npx supabase migration list --remote
npx supabase db push --dry-run --remote   # معاينة فقط
npx supabase db push --remote             # التطبيق الفعلي بعد الموافقة
```

تطبّق هذه الطريقة الملفات الثلاثة **مرة واحدة** بالترتيب الزمني وتُسجّل تاريخ الترحيلات في `supabase_migrations.schema_migrations`. في إصدار CLI الحديث (v3) يستهدف `db push` بدون `--remote` القاعدة المحلية؛ استخدم `--remote` للمشروع السحابي. `supabase init` ينشئ إعداداً محلياً فقط ولا ينشئ مشروع Supabase جديداً. تحقق دائماً من `git status` بعد `init` ولا تُضِف `supabase/.temp/` أو `supabase/.branches/`.

### الطريقة اليدوية — SQL Editor

نفّذ الملفات الثلاثة بالترتيب نفسه، كل ملف **مرة واحدة** وداخل معاملة (`begin; ... commit;`). لا تُعِد تشغيل ملف سبق تطبيقه؛ أنشئ migration جديدة للتعديلات.

> **اختر مساراً واحداً:** عند التنفيذ اليدوي لا تُسجَّل الترحيلات في تاريخ Supabase، لذلك قد يعيد `supabase db push` لاحقاً محاولة تطبيق `schema.sql`/`rls.sql` (غير الـidempotent) ويفشل. إمّا تلتزم بالـCLI من البداية، أو تبقى يدوياً وتوثّق الإصدارات المطبقة. لا تخلط بين المسارين. **ملف `storage.sql` يُطبَّق مرة واحدة فقط ضمن هذه القائمة** (لا خطوة منفصلة لإعادة تطبيقه).

> **المشروع السحابي مربوط حالياً** (`ncknmtdrbjoduxljlsii` مع `.env.local` مستثنى من Git)، والترحيلات الستة مطبقة على Production. ما يتبقى يدوياً: ضبط Redirect URLs فقط؛ حساب الأدمن الحالي مؤكد بدور `admin` (الترقية اليدوية في SQL Editor لأي حساب مستقبلي فقط). عند غياب مفاتيح Supabase يعمل المتجر على بيانات المعاينة المحلية.

## 2. مخطط العلاقات

```
auth.users 1 ─── 1 profiles
profiles 1 ─── * wishlist_items * ─── 1 products
profiles 1 ─── * orders 1 ─── * order_items
orders 1 ─── * order_status_history
orders 1 ─── * payment_proofs
categories 1 ─── * products 1 ─── * product_images
products 1 ─── * product_variants
store_settings (صف واحد)
```

- `profiles.id` = `auth.users.id` (علاقة 1:1، حذف متسلسل).
- `products.category_id` → `categories.id` (Restrict: لا يُحذف تصنيف فيه منتجات).
- `order_items.product_id` و`variant_id` → `SET NULL` مع الاحتفاظ بنسخة الاسم والسعر، فالطلبات القديمة لا تتغير.
- `orders.user_id` → `SET NULL` لدعم طلبات الزوار مع بقاء الطلب.

## 3. سبب كل جدول

| الجدول | المبرر | قرارات مهمة |
| --- | --- | --- |
| `profiles` | دور العميل/المدير وبياناته | الدور الافتراضي `customer`؛ trigger يمنع ترقية الذات وتغيير `created_at` |
| `categories` | تصنيفات فرعية لقسم العبايات (يبقى قيد `department` في المخطط للأقسام القديمة دون حذف) | `department` يحدد القسم؛ التطبيق الحالي يعرض ويقبل `abayas` فقط؛ تضيف `20261222100000` (محلياً) `image_path`، وتضيف `20261226210000` (محلياً) `link_url` الاختياري لوجهة رابط داخلية (والافتراضي `/abayas?category=<slug>`) |
| `products` | المنتج الأساسي وسعره ومخزونه | `is_published` و`is_active` يحددان الظهور العام؛ `sort_order` (بعد تطبيق migration لوحة الإدارة) يحدد ترتيب الظهور الأصغر أولاً |
| `product_images` | صور المنتج في Storage | صورة أساسية واحدة عبر unique partial index |
| `product_variants` | المقاسات والألوان ومخزونها | عند وجود متغيرات نشطة تصبح مصدر الإتاحة |
| `wishlist_items` | مفضلة العميل المسجّل | تُضاف فقط منتجات منشورة ونشطة؛ الزائر يبقى في الذاكرة |
| `orders` | الطلب وإجمالياته وحالتاه | الإجمالي = `subtotal + shipping_fee - discount_total`، وtrigger يمنع تحديث الإجماليات بما لا يطابق `order_items`؛ يضيف `phase6_cart_orders` أعمدة `idempotency_key` و`guest_access_token_hash`، وتضيف `20261226120000_admin_orders.sql` (محلياً) `order_source` و`stock_deducted` و`stock_restored_at` |
| `carts` / `cart_items` | السلة المستمرة للمسجّل والزائر (`phase6_cart_orders` — مطبَّقة سحابياً) | بلا أسعار في `cart_items`، كميات `1..99`، `carts_owner_xor` لعزل المالك، وبصمة SHA-256 فقط لرمز الزائر |
| `order_items` | بنود الطلب ونسخته التاريخية | `line_total` عمود محسوب؛ لا تعديل من العميل ولا حذف |
| `order_status_history` | تدقيق تغيرات الحالة والدفع | يُكتب عبر trigger؛ غير قابل للتعديل أو الحذف |
| `payment_proofs` | إيصالات التحويل البنكي | الحالة تبدأ `pending`؛ الرفع ليس دليلاً على الدفع؛ يُنشأ من الخادم فقط ولا يُحذف |
| `store_settings` | العملة والضريبة والتحويل البنكي | صف واحد (`id = true`)؛ الضريبة معطلة افتراضياً |

### جداول لم تُنشأ — ولماذا

- **`product_reviews`**: الواجهة تعرض تقييماً مجمّعاً فقط ولا يوجد نموذج مراجعة. الحقول `rating` و`reviews_count` محفوظة على المنتج، ويمكن إضافة جدول المراجعات عند بناء واجهتها.
- **جداول بائعين/متاجر**: المشروع لمتجر واحد.

## 4. قيود وسلامة البيانات

- كل الأسعار والمبالغ `integer` بالريال اليمني، مع قيود `>= 0`.
- `compare_at_price > price` عند وجوده.
- `quantity > 0` في `order_items`، و`line_total = unit_price * quantity`.
- `total = subtotal + shipping_fee - discount_total` مفروض في قاعدة البيانات.
- **اتساق إجماليات الطلب (M2/M14):** trigger `orders_enforce_totals` يرفض أي `UPDATE` على `subtotal`/`shipping_fee`/`discount_total`/`total` إذا لم يطابق `subtotal` مجموع `order_items.line_total` أو لم يطابق `total` المعادلة. **تصميم Checkout المستقبلي:** يحسب الخادم أسعار البنود والمجموع والشحن والخصم والمخزون ويتحقق منها، ثم يكتب الطلب وبنوده في معاملة واحدة؛ لا يُقبل أي مبلغ من العميل، وتبقى `order_items` نسخة تاريخية.
- **إيصال الدفع (C1/M14):** الحد الأقصى 5 MB والأنواع `image/jpeg`, `image/png`, `image/webp`, `application/pdf` مفروضة في الجدول وStorage. عند الإنشاء يفرض trigger `payment_proofs_prepare_insert`: `status = 'pending'`، و`reviewed_by`/`reviewed_at`/`review_note = NULL`، وأن `storage_path` بالصيغة `{user_id}/{order_id}/{file_name}` ومطابقاً لـ`uploaded_by` و`order_id`، و`file_name` مطابقاً لاسم الكائن، وأن الطلب يملكه الرافع وغير ملغى. قيمة `file_size` و`mime_type` تأتي من تحقق الخادم وتقيّدها check constraints.
- **وجهة رابط القسم الاختيارية (`categories.link_url` — المرحلة 5.3، محلية فقط):** عمود `text` اختياري (`nullable`) يُضاف عبر `20261226210000_category_link_url.sql` (غير مطبّق على Production). عند تركه فارغاً (`NULL`) تُستخدم الوجهة الافتراضية `/abayas?category=<slug>`. يفرض قيد `categories_link_url_valid` قبول المسارات الداخلية الآمنة فقط:
  - الطول بين 1 و200 حرف، ودون مسافات طرفية (`link_url = btrim(link_url)`).
  - يبدأ بـ`/` ولا يبدأ بـ`//` (`link_url like '/%' and link_url not like '//%'`).
  - خالٍ من محارف التحكم والشرطة المائلة العكسية (`link_url !~ '[[:cntrl:]\\]'`).
  - يرفض البروتوكولات الخطرة أو المضمّنة بعد `/` (`link_url !~* '^/(?:https?:|javascript:|data:|vbscript:)'`).
  - ويُعاد فرض نفس القواعد في التطبيق عبر `src/lib/catalog/category-link.ts` و`src/lib/admin/validation.ts`، مع توافق عكسي في `getCatalogCategories()` و`saveAdminCategory()` قبل تطبيق الترحيلة (لا تُحفظ وجهة مخصصة قبل وجود العمود).
- فهارس: تصنيف المنتج، حالة النشر، المنتجات المميزة، `created_at`، بحث trigram على الاسم والوصف، طلبات المستخدم، حالات الطلب، وإيصالات كل طلب.

## 5. ملخص RLS

| الجدول | الزائر | العميل | الإدارة |
| --- | --- | --- | --- |
| `categories` | قراءة النشط | قراءة النشط | كل شيء |
| `products` | قراءة المنشور والنشط | قراءة المنشور والنشط | كل شيء |
| `product_images` / `product_variants` | قراءة التابع لمنتج منشور | نفس الشيء | كل شيء |
| `profiles` | — | قراءة/تعديل ملفه (الدور و`id` و`created_at` محمية) | قراءة وتعديل الكل |
| `wishlist_items` | — | قراءة/إضافة/حذف عناصره؛ الإضافة لمنتج منشور ونشط فقط | عبر service role |
| `orders` | — | قراءة طلباته فقط | قراءة وتعديل الحالات والإجماليات المتسقة |
| `order_items` | — | قراءة بنود طلباته | قراءة وتعديل (`UPDATE` فقط؛ الإنشاء عبر الخادم) |
| `order_status_history` | — | قراءة سجل طلباته | قراءة الكل (الكتابة عبر trigger) |
| `payment_proofs` | — | قراءة إيصالات طلباته فقط | قراءة ومراجعة (`UPDATE` فقط) |
| `store_settings` | قراءة | قراءة | تعديل |

> **الحذف الفعلي ممنوع (M4):** لا سياسات `DELETE` للطلبات وبنودها وسجل حالاتها وإيصالاتها، وتوجد triggers `*_prevent_delete` ترفض الحذف. الإلغاء عبر `orders.status = 'cancelled'`، والرفض عبر `payment_proofs.status = 'rejected'`، والأرشفة مستقبلاً عبر أعمدة/حالة لا بحذف صفوف التدقيق.

### نقاط أمنية مقصودة

- `orders` **لا** تقبل INSERT من `anon` أو `authenticated`؛ إنشاء الطلب وبنوده (`orders` + `order_items`) مستقبلاً عبر الخادم الموثوق (`service role`) فقط بعد التحقق من الأسعار والمخزون، مع `revoke insert, delete` من `anon` و`authenticated` على الجدولين. أُزيلت سياسة `order_items_admin_insert` لأن INSERT غير ممنوح لجلسة `authenticated` أصلاً؛ لا يوجد مسار إدخال مباشر لبنود الطلب من العميل ولا من جلسة الإدارة.
- العميل لا يملك INSERT/UPDATE/DELETE على `payment_proofs`، ولا كتابة على `orders`/`order_items`/`order_status_history`؛ `revoke` يسحب صلاحيات الكتابة المباشرة غير المسموحة من `anon` و`authenticated`. الإدارة تعدّل حالة الطلب وبنوده بـ`UPDATE` فقط وفق السياسات، أما إنشاء بنود الطلب فمحصور بالخادم.
- **C1:** لا سياسة INSERT للعميل على `payment_proofs`. الصف يُنشأ من الخادم فقط (`src/lib/storage/payment-proof-upload.ts`) عبر `service role`؛ وtrigger `payment_proofs_prepare_insert` يفرض `pending` ويمنع تزوير حقول المراجعة أو مسار/اسم ملف غير مطابق حتى لو أُدخل الصف من دور خادمي.
- `is_admin()` دالة `security definer` ثابتة تقرأ `profiles` لتجنب تكرار السياسة.
- `profiles` لا تقبل INSERT من العميل؛ trigger على `auth.users` ينشئ الملف بدور `customer`. trigger `handle_new_user` يقتطع `full_name` إلى 120 و`phone` إلى 20 حرفاً بعد `btrim` حتى لا تُفشل بيانات metadata الطويلة إنشاء الحساب (M12).
- trigger `prevent_profile_role_escalation` يرفض أي تغيير للدور من غير مدير أو `service_role`، أو تغيير `id` أو `created_at`، حتى لو تعدّلت السياسة مستقبلاً (M3).
- `wishlist_items_insert_own` لا تسمح بإضافة عنصر إلا لمنتج `is_published` و`is_active` (M5).
- سجل الحالات يُكتب بدالة `security definer` مع إلغاء صلاحية تنفيذها من العملاء. جميع دوال `security definer` تستخدم `set search_path = ''` مع تأهيل المراجع بالكامل (`public.*`, `auth.uid()`, `pg_catalog.*`) (M13).
- لا تُخزَّن مفاتيح أو أسرار في القاعدة؛ إعدادات التحويل البنكي بيانات عرض مقصودة.

### إدارة الطلبات اليدوية والانتقالات الذرية (المرحلة 3 — محلية فقط)

تُضاف عبر `supabase/migrations/20261226120000_admin_orders.sql` (لم تُطبَّق على Production بعد):

- **أعمدة `orders` الجديدة:** `order_source` (`'online' | 'manual'`, الافتراضي `'online'`)، `stock_deducted` (`boolean`, الافتراضي `false`، وتُحدَّث الطلبات السابقة `online` إلى `true`)، و`stock_restored_at` (`timestamptz`)، مع قيد `orders_stock_restored_consistency` وفهرس `orders_order_source_idx`.
- **حارس `orders_guard_writes` (`BEFORE INSERT OR UPDATE`):** يضبط `stock_deducted := (new.order_source = 'online')` عند الإنشاء، ويمنع تعديل `id`/`order_number`/`placed_at`/`order_source`، ويمنع تعديل `stock_deducted`/`stock_restored_at` أو `status` إلا عبر المعاملة الداخلية للـRPC (`app.order_transition_rpc = 'on'`).
- **تحديث `enforce_guest_cod_only()`:** يبقي قيد الدفع عند الاستلام (`cod`) للطلبات القادمة من المتجر (`online`) للزوار، ويسمح بالتحويل البنكي للطلبات اليدوية (`manual`) فقط، دون تعطيل `ON DELETE SET NULL` عند حذف حساب عميل سابق.
- **`create_manual_order_atomic(...)`:** دالة `security definer` بـ`set search_path = ''`، مسحوبة من `public`/`anon` وممنوحة لـ`authenticated` فقط، وتتحقق داخلياً من `auth.uid() is not null and public.is_admin()` (`42501`). تتحقق من البنود والمنتجات المنشورة/النشطة والمتغيرات والكميات (`1..99` بعد التجميع)، وتحسب الأسعار والشحن والإجمالي في الخادم من القاعدة فقط، وتنشئ الطلب بـ`order_source='manual'` و`stock_deducted=false` و`status='pending'` و`payment_status='unpaid'` دون خصم مخزون عند الإنشاء.
- **`transition_order_status_atomic(p_order_id, p_new_status)`:** بنفس الحماية (`is_admin()`، `authenticated` فقط). تقفل صف الطلب (`FOR UPDATE`) وتتحقق من المصفوفة المعتمدة:
  - `pending → confirmed | cancelled`
  - `confirmed → processing | cancelled`
  - `processing → shipped | cancelled`
  - `shipped → delivered`
  - `delivered → returned`
  - `cancelled` و`returned` حالتان نهائيتان.
- **قواعد المخزون الذرية:**
  - خصم المخزون مرة واحدة فقط عند الانتقال إلى `processing` إذا كان `stock_deducted = false`، وبأقفال مرتبة حتمياً (`FOR UPDATE`) مع تراجع كامل عند نقص المخزون أو غياب المنتج/المتغير.
  - إعادة المخزون مرة واحدة فقط عند الانتقال إلى `cancelled` إذا كان `stock_deducted = true` و`stock_restored_at is null`، ثم ضبط `stock_deducted = false` و`stock_restored_at = now()`. إذا كان البند لمتغير حُذف لاحقاً (`variant_id is null` و`variant_label is not null`) لا تُعاد الكمية إلى مخزون المنتج الأساسي.
  - حالة `returned` لا تعيد المخزون وفق القرار المعتمد.

## 6. التخزين — Storage (المرحلة 5)

> يُطبَّق عبر `supabase/migrations/20261215122000_storage.sql`. RLS على `storage.objects` مفعّل افتراضياً في Supabase Storage.

| Bucket | عام؟ | الحد الأقصى | الأنواع المسموحة | الاستخدام |
| --- | --- | --- | --- | --- |
| `product-images` | نعم | 5 MB (5242880 بايت) | JPEG / PNG / WebP | صور المنتجات في `product_images.storage_path` |
| `category-images` | نعم | 5 MB (5242880 بايت) | JPEG / PNG / WebP | صور التصنيفات (اختياري للواجهة) |
| `payment-proofs` | **لا — خاص** | 5 MB (5242880 بايت) | JPEG / PNG / WebP / PDF | إيصالات التحويل البنكي في `payment_proofs.storage_path` |

### سياسات Storage

| العملية | `product-images` و`category-images` | `payment-proofs` |
| --- | --- | --- |
| SELECT | `anon` و`authenticated` (قراءة/قائمة عامة) | `authenticated` فقط: صاحب المجلد `(foldername)[1] = auth.uid()::text` أو `public.is_admin()` |
| INSERT | `authenticated` بشرط `public.is_admin()` | **لا سياسة INSERT:** لا رفع مباشر من جلسة العميل؛ الرفع عبر خدمة الخادم بمفتاح `service role` |
| UPDATE | `authenticated` بشرط `public.is_admin()` | `public.is_admin()` فقط داخل bucket `payment-proofs` (لا يستبدل العميل إيصالاً مرفوعاً) |
| DELETE | `authenticated` بشرط `public.is_admin()` | **لا سياسة DELETE:** لا حذف من العميل ولا من جلسة الإدارة |

- **صور المنتجات عبر لوحة الإدارة:** `src/lib/admin/service.ts` (محمي بـ`server-only`) يرفع صور المنتجات بجلسة الأدمن عبر RLS (`product-images` سياسات INSERT/UPDATE/DELETE لـ`authenticated` بشرط `public.is_admin()`، SELECT عام)، بعد تحقق `getAdminContext()` و`validateProductImageFile()` (بايتات سحرية/5 MB/JPEG-PNG-WebP). المسار يُولَّد خادمياً `{productId}/{uuid}.{ext}`، والحد الأعلى 12 صورة/منتج يُفرض في الخدمة، و`DELETE`/الاستبدال يتحققان من الملكية عبر `isOwnedProductImagePath()` قبل إزالة الكائن. لا يُستخدم `SUPABASE_SECRET_KEY` في هذا المسار. رفض حذف المنتج المرتبط بـ`order_items` يتم في الخدمة قبل الحذف حفاظاً على سجل الطلبات.
- **صور الأقسام (المرحلة 2 — محلياً):** `uploadAdminCategoryImage`/`deleteAdminCategoryImage` في `src/lib/admin/service.ts` تستخدمان bucket `category-images` (المعرّف في `storage.sql`) ومساراً خادمياً `{categoryId}/{uuid}.{ext}` مبنيّاً عبر `buildCategoryImageStoragePath()` والتحقق من الملكية عبر `isOwnedCategoryImagePath()`، مع `getAdminContext()` والتحقق من الصورة قبل الرفع (`validateCategoryImageFile` / `CATEGORY_IMAGE_MAX_BYTES`). عند الاستبدال تُزال الصورة القديمة؛ وفشل التنظيف يُعاد كـ`warning` دون إفشال العملية. **التصنيف الجذري `abayas` محمي** من تغيير الصورة أو حذفها (كما هو محمي من الإخفاء والتعديل). الصور تُدار عبر Server Actions فقط (`uploadCategoryImageAction`/`deleteCategoryImageAction`) بقرار معتمد؛ لا يوجد مسار API مستقل لصور الأقسام، والحماية من الجذر ومن الحذف مطبقة في طبقة الخدمة/الإجراءات/النموذج. اختُبرت واجهة الكتالوج محلياً في وضع المعاينة فقط (390px/1280px) دون اتصال بـSupabase، ولم تُختبر صور الأقسام بعد على Storage الحقيقي.
- `payment-proofs` ليس له أي سياسة لـ`anon` ولا يُستخدم معه أي رابط عام. القراءة تكون عبر روابط موقعة قصيرة العمر.
- **منع الرفع المباشر (C2):** أُزيلت سياسة INSERT القديمة (`drop policy if exists "payment_proofs_storage_insert_own_order"`) وسياسة حذف الإدارة (`payment_proofs_storage_admin_delete`)؛ bucket `payment-proofs` يبقى خاصاً (`public = false`) ولا توجد سياسة كتابة للعميل عليه.
- **خدمة الرفع الخادمية (C2/M14):** `src/lib/storage/payment-proof-upload.ts` محمي بـ`server-only` وغير مستدعى من أي واجهة بعد (مؤجل إلى Checkout). `uploadPaymentProofForCurrentUser()`:
  1. يقرأ المستخدم من الجلسة عبر `getCurrentUser()` (وليس من مدخلات العميل).
  2. يتحقق من `orderId` (UUID) ومن أن الطلب يملكه المستخدم وحالته ليست `cancelled` (عبر `canUserUploadPaymentProof`).
  3. يتحقق من الملف كاملاً عبر `validatePaymentProofFile()`: الحجم (5 MB)، النوع الحقيقي من البايتات السحرية، تطابق النوع المعلن والامتداد.
  4. يولّد اسم كائن ومسار `{user_id}/{order_id}/{uuid}.{ext}` من الخادم عبر `buildPaymentProofStoragePath()` (لا يستخدم اسم ملف العميل في المسار).
  5. يرفع عبر `getSupabaseAdminClient().storage.from("payment-proofs").upload(..., { upsert: false })` بمفتاح `service role` غير المكشوف للعميل.
  6. يُدخل صف `payment_proofs` بقيم خادمية فقط: `status: "pending"`، `reviewed_by/reviewed_at/review_note: null`، `file_name` = اسم الكائن المولّد، و`mime_type`/`file_size` من نتيجة التحقق. عند فشل الإدخال يُزال الكائن المرفوع.
  7. trigger `payment_proofs_prepare_insert` يعيد فرض `pending` وتصفير حقول المراجعة والتحقق من تطابق المسار مع المستخدم والطلب والطلب المملوك وغير الملغى.
- **التحقق من الملف قبل الرفع:** `src/lib/storage/validation.ts` يتحقق من البايتات السحرية الفعلية (JPEG/PNG/WebP/PDF)، والحجم (5 MB)، وتطابق النوع المعلن وامتداد الاسم. هذه الوحدة نقية ومغطاة باختبارات في `tests/payment-proof.test.ts`؛ لكن إلزامها لا يتم إلا عبر خدمة الخادم أعلاه لأن العميل لا يستطيع الرفع المباشر.
- **روابط الإيصالات الموقعة:** `createPaymentProofSignedUrl()` في `src/lib/storage/payment-proof-url.ts` (محمي بـ`server-only`) ينشئ رابطاً بجلسة المستخدم الحالي عبر `getSupabaseServerClient()` (تحترم RLS: الصاحب أو الإدارة فقط)، بمدة افتراضية 300 ثانية ومحصورة بين 30 و3600 ثانية. لا يستخدم مفتاح service role ولا يعيد رابطاً عند فشل الصلاحية.
- **مسار الإيصال:** `parsePaymentProofStoragePath()` يتحقق من الصيغة `{user_id}/{order_id}/{file_name}` (UUID للمجلدين، اسم ملف ASCII آمن بامتداد مسموح) قبل إنشاء الرابط؛ الخدمة الخادمية تولّد الاسم بصيغة `{uuid}.{ext}`.
- رفع الإيصالات وواجهتها مؤجلان إلى مرحلة Checkout/الطلبات؛ الموجود الآن هو الجدول والسياسات وخدمة الرفع الخادمية والتحقق والرابط الموقّع والاختبارات.

## 7. ما يحتاج إعداداً يدوياً

1. ربط مشروع Supabase الموجود: `npx supabase login` ثم `npx supabase link --project-ref <PROJECT_REF>` (لا تُنشئ مشروعاً جديداً؛ CLI والإعداد المحلي جاهزان).
2. الترحيلات الستة الأولى مطبقة بالفعل؛ أما `20261222100000_catalog_redesign_phase1.sql` و`20261226120000_admin_orders.sql` و`20261226210000_category_link_url.sql` فمحلية فقط. لا تُعِد تطبيق أي migration مطبقة ولا تُطبِّق أي migration جديدة قبل موافقة صاحبة المشروع (التحقق أولاً بـ`npx supabase migration list --remote` و`npx supabase db push --dry-run --remote`).
3. ضبط `.env.local` (انسخه من `.env.example`؛ لا تضع قيماً حقيقية في Git):
   ```env
   NEXT_PUBLIC_SITE_URL=https://<النطاق>        # محلياً: http://localhost:3000
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   SUPABASE_SECRET_KEY=...                      # سري — للسيرفر فقط
   ```
   `NEXT_PUBLIC_SITE_URL` مهم في الإنتاج لأن روابط Auth و`emailRedirectTo` تُبنى منه؛ تركه على الافتراضي `http://localhost:3000` يعطّل روابط البريد على النطاق الحقيقي (M9).
4. ضبط **Authentication → URL Configuration**:
   - Site URL: `https://<النطاق>` في الإنتاج (`http://localhost:3000` محلياً).
   - Redirect URLs: أضف `http://localhost:3000/auth/callback**` و`https://<النطاق>/auth/callback**` (بـ`**` لتغطية معامل `?next=...` الذي تضيفه روابط البريد؛ إن كانت نسخة Supabase لا تدعم النمط فاختبر الرابط الكامل وأضف صيغته الدقيقة) (M10).
   - روابط التأكيد واستعادة كلمة المرور تمر عبر `/auth/callback` ثم `/account` أو `/reset-password`، و`safeRedirectPath()` ترفض أي مسار خارجي أو محارف تحكم.
5. التأكد من تفعيل تأكيد البريد الإلكتروني (Email Confirmation) في إعدادات Auth، ومن أن قالب البريد يحتوي الرابط القياسي لـSupabase (يتضمن `token_hash`/`code`).
6. إنشاء حساب المدير الأول من لوحة Supabase (Authentication → Users)، ثم ترقية دوره يدوياً في SQL Editor داخل معاملة مع التحقق من صف واحد فقط:
   ```sql
   begin;
   select id, email from auth.users where email = '<ADMIN_EMAIL>';
   update public.profiles
      set role = 'admin'
    where id = '<AUTH_USER_ID>'
    returning id, role;
   -- يجب أن يعيد صفاً واحداً فقط؛ وإلا rollback
   commit;
   ```
   لا يوجد تسجيل إدارة عام، والترقية لا تتم من الواجهة. عامل SQL Editor بلا JWT (`auth.uid()` فارغ) فيمر trigger حماية الدور للترقية الإدارية فقط.
7. بعد التأكد من وجود حساب بدور `admin` (الحساب الحالي مؤكد عبر استعلام قراءة فقط؛ ولأي حساب مستقبلي: `update public.profiles set role = 'admin' where id = '<AUTH_USER_ID>' returning id, role;`): إدخال التصنيفات الفرعية والمنتجات من لوحة الإدارة `/admin/products` أو `/admin/categories` (أو لوحة Supabase)، ورفع صور المنتجات متعددة الصور من نموذج المنتج (المسار `{productId}/{uuid}.{ext}` في bucket `product-images`) وصور الأقسام من `/admin/categories` (المسار `{categoryId}/{uuid}.{ext}` في bucket `category-images`). لوحة الأقسام تعرض الأقسام الفرعية فقط تحت `abayas` وتتيح الإخفاء/الإظهار دون حذف المنتجات، وتحمي الجذر `abayas`. migration `sort_order` مطبقة سحابياً، والكتالوج العام (`src/lib/data/catalog.ts`) لم يُربط بعد بـ`sort_order` (خطوة اختيارية لاحقة). بعد تطبيق migration المرحلة 1 لاحقاً ستظهر حقول المواصفات الخمسة و`categories.image_path` وتُبذر الأقسام الخمسة تلقائياً.
8. التحقق بعد التطبيق (أُجري اختبار لوحة الإدارة حياً بنجاح: وصول وإضافة/تعديل/رفع صور/نشر/إخفاء؛ تبقى البنود التالية للتحقق عند اكتمال المسارات):
   - تشغيل `npm test` ثم `npm run build` وفحص الصفحات بمفاتيح المشروع.
   - اختبار لوحة إدارة المنتجات: حساب غير مسجّل يُحوَّل إلى `/login?next=...`، حساب عميل يُعرض له رفض الوصول، حساب `admin` يستطيع إضافة/تعديل/نشر/إخفاء/رفع صور متعددة/تعيين رئيسية/ترتيب/استبدال/حذف صور، وحذف منتج مرتبط ببند طلب يُرفض برسالة `has_orders`، ومحاولة حذف/رفع صورة خارج ملكية المنتج تُرفض.
  - اختبار RLS بحساب زائر وحساب عميل وحساب مدير: لا وصول لطلبات/إيصالات الغير، ولا كتابة كتالوج من العميل، ولا ترقية دور أو تغيير `created_at`، ولا إدخال/رفع مباشر إلى `payment_proofs`/`payment-proofs` من العميل، ولا إضافة منتج غير منشور للمفضلة، ولا حذف طلب/إيصال.
   - اختبار تحديث إجمالي طلب من المدير بقيمة لا تطابق بنوده (يجب أن يرفضه trigger)، وتغيير حالة عبر الإلغاء بدل الحذف.
   - اختبار تسجيل/دخول/خروج/استعادة كلمة مرور عبر البريد، ورفض `next=/\t/evil.com`، ورفع إيصال عبر خدمة الخادم فقط ثم إنشاء رابط موقّع بعد ربط Checkout.

## 8. إخفاء قسمي التجميل والإكسسوارات القديمين (مطبَّق على الإنتاج — 2026-12-22)

- التطبيق الحالي (المتجر والكتالوج العام ونموذج المنتج) مقيّد برمجياً بقسم `abayas`، ولا تُحذف أي بيانات من قاعدة البيانات.
- بعد موافقة صاحب المشروع، نُفِّذ في SQL Editor/CLI على Production (`db query --remote`) دون migration جديدة (لا حذف للجداول أو الأعمدة أو الصفوف؛ الترحيلات الستة بقيت كما هي):

```sql
begin;

-- تحديث الاسم المعروض دون تغيير اسم مشروع Supabase أو معرّفه
update public.store_settings
set store_name = 'الصيني للعبايات'
where id = true;

-- إخفاء التصنيفين القديمين مع الإبقاء على السجلين
update public.categories
set is_active = false
where department in ('cosmetics', 'accessories');

-- التحقق قبل commit
select store_name, currency from public.store_settings where id = true;
select department, slug, name, is_active from public.categories order by sort_order;

commit;
```

- **أرشفة أي منتج قديم مستقبلاً:** يُفضَّل الإخفاء عبر `is_published = false` و/أو `is_active = false` أو نقل المنتج إلى تصنيف داخل `abayas`، مع عدم حذف المنتج إن كان مرتبطاً بطلبات.
- **التحقق بعد التنفيذ (قراءة فقط، 2026-12-22):** `store_settings.store_name = 'الصيني للعبايات'` و`currency = 'YER'`؛ `categories`: `abayas` نشط، و`cosmetics` و`accessories` أصبحا `is_active = false` مع بقاء سجليهما. لا توجد حالياً أي منتجات خارج `abayas` في Production.

## 9. قرارات تحتاج مراجعة صاحب المشروع

- **`carts` / `cart_items` في القاعدة**: منفّذتان في Phase 6.1/6.2 ومطبقتان سحابياً.
- **Checkout الإلكتروني والدفع الإلكتروني**: مؤجلان خارج النطاق الحالي بقرار نموذج البيع المعتمد (2026-12-26: الاستمرار عبر واتساب فقط).
- **`product_reviews`**: مؤجلة إلى واجهة المراجعات.
- **حذف الإيصالات**: ممنوع حالياً للحفاظ على سجل التدقيق (لا سياسة DELETE للجدول ولا لكائنات Storage، وtrigger يمنع الحذف)؛ الرفض عبر `status = 'rejected'`.
- **تصميم Checkout (M14):** المجاميع تُحسب في الخادم وتُكتب الطلبات/البنود في معاملة واحدة عبر الخادم الموثوق (`service role`) فقط؛ `orders` و`order_items` لا تقبلان INSERT من `anon` أو `authenticated` (والسياسة الميتة `order_items_admin_insert` أُزيلت، وسُحبت صلاحيتا INSERT/DELETE من الجدولين)، ومسار إيصال الدفع يُولَّد من الخادم مرتبطاً بـ`{user_id}/{order_id}` ولا يُقبل من العميل؛ يحتاج موافقة قبل التنفيذ.
- **حدود التخزين (5 MB والأنواع)**: مطبقة في القاعدة والـbucket؛ تعديلها مستقبلاً يتطلب migration جديدة وتحديث `validation.ts`.
- **`order_status_history` و`payment_proofs`**: الكتابة عبر الخادم/الدوال فقط؛ لا واجهة إدارة بعد.
- **تسمية المفتاح السري**: `SUPABASE_SECRET_KEY` (النمط الحديث). إن كان المشروع يستخدم `service_role` القديم، تُعدَّل وحدة البيئة فقط.
- **بيانات التحويل البنكي وبيانات التواصل**: تبقى فارغة/تجريبية حتى تُدخل القيم الحقيقية يدوياً.
