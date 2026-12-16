# قاعدة البيانات — التصميم والعلاقات والسياسات

> مخطط PostgreSQL لمتجر الأوائل (متجر واحد). يُطبَّق عبر migrations في `supabase/migrations/`.
> **آخر تحديث:** 2026-12-16

## 1. كيفية التطبيق

الملفات مرتّبة زمنياً:

| الملف | المحتوى |
| --- | --- |
| `20261215120000_schema.sql` | الأنواع، الجداول، الفهارس، الدوال والـtriggers، بذور الأقسام والإعدادات |
| `20261215121000_rls.sql` | تفعيل RLS وكل السياسات وصلاحيات الدوال |
| `20261215122000_storage.sql` | Buckets وسياسات Storage (المرحلة 5) |

> **حالة التطبيق:** الملفات الثلاثة مكتوبة ومُودَعة في Git، لكنها **لم تُطبَّق بعد** على أي مشروع Supabase حقيقي لعدم توفر مفاتيح/مشروع. التحقق الحالي منها ساكن (مراجعة SQL + اختبارات Node)، ولم تُختبر RLS أو Storage على قاعدة بيانات فعلية.

### الطريقة الموصى بها — Supabase CLI

```bash
supabase link --project-ref <PROJECT_REF>
supabase db push
```

### الطريقة اليدوية — SQL Editor

نفّذ الملفات بالترتيب نفسه داخل SQL Editor. لا تعُد تشغيل ملفاً سبق تطبيقه؛ أنشئ migration جديدة للتعديلات.

> **لا يوجد مشروع Supabase مرتبط بعد.** حتى تُنشأ `.env.local` بمفاتيح المشروع وتُطبَّق الملفات، تبقى الواجهة على بيانات المعاينة المحلية.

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
| `profiles` | دور العميل/المدير وبياناته | الدور الافتراضي `customer`؛ trigger يمنع ترقية الذات |
| `categories` | تصنيفات فرعية داخل الأقسام الثلاثة | `department` يحدد `/abayas` و`/cosmetics` و`/accessories` |
| `products` | المنتج الأساسي وسعره ومخزونه | `is_published` و`is_active` يحددان الظهور العام |
| `product_images` | صور المنتج في Storage | صورة أساسية واحدة عبر unique partial index |
| `product_variants` | المقاسات والألوان ومخزونها | عند وجود متغيرات نشطة تصبح مصدر الإتاحة |
| `wishlist_items` | مفضلة العميل المسجّل | الزائر يبقى في الذاكرة؛ لا جدول للزوار |
| `orders` | الطلب وإجمالياته وحالتاه | الإجمالي = `subtotal + shipping_fee - discount_total` بقيد قاعدة بيانات |
| `order_items` | بنود الطلب ونسخته التاريخية | `line_total` عمود محسوب؛ لا تعديل من العميل |
| `order_status_history` | تدقيق تغيرات الحالة والدفع | يُكتب عبر trigger؛ غير قابل للتعديل |
| `payment_proofs` | إيصالات التحويل البنكي | الحالة تبدأ `pending`؛ الرفع ليس دليلاً على الدفع |
| `store_settings` | العملة والضريبة والتحويل البنكي | صف واحد (`id = true`)؛ الضريبة معطلة افتراضياً |

### جداول لم تُنشأ — ولماذا

- **`carts` / `cart_items`**: السلة الحالية في ذاكرة المتصفح، وCheckout خارج نطاق هذه المرحلة. ستُصمَّم عند تنفيذ Checkout مع تحديد ما إذا كانت تُحفظ للزائر أو للمسجّل فقط.
- **`product_reviews`**: الواجهة تعرض تقييماً مجمّعاً فقط ولا يوجد نموذج مراجعة. الحقول `rating` و`reviews_count` محفوظة على المنتج، ويمكن إضافة جدول المراجعات عند بناء واجهتها.
- **جداول بائعين/متاجر**: المشروع لمتجر واحد.

## 4. قيود وسلامة البيانات

- كل الأسعار والمبالغ `integer` بالريال اليمني، مع قيود `>= 0`.
- `compare_at_price > price` عند وجوده.
- `quantity > 0` في `order_items`، و`line_total = unit_price * quantity`.
- `total = subtotal + shipping_fee - discount_total` مفروض في قاعدة البيانات.
- إيصال الدفع: الحد الأقصى 5 MB والأنواع `image/jpeg`, `image/png`, `image/webp`, `application/pdf` مفروضة في الجدول وStorage.
- فهارس: تصنيف المنتج، حالة النشر، المنتجات المميزة، `created_at`، بحث trigram على الاسم والوصف، طلبات المستخدم، حالات الطلب، وإيصالات كل طلب.

## 5. ملخص RLS

| الجدول | الزائر | العميل | الإدارة |
| --- | --- | --- | --- |
| `categories` | قراءة النشط | قراءة النشط | كل شيء |
| `products` | قراءة المنشور والنشط | قراءة المنشور والنشط | كل شيء |
| `product_images` / `product_variants` | قراءة التابع لمنتج منشور | نفس الشيء | كل شيء |
| `profiles` | — | قراءة/تعديل ملفه (الدور محمي) | قراءة وتعديل الكل |
| `wishlist_items` | — | قراءة/إضافة/حذف عناصره | عبر service role |
| `orders` | — | قراءة طلباته فقط | قراءة وتعديل الحالات |
| `order_items` | — | قراءة بنود طلباته | كل شيء |
| `order_status_history` | — | قراءة سجل طلباته | قراءة الكل (الكتابة عبر trigger) |
| `payment_proofs` | — | قراءة/رفع لطلبه غير الملغى | مراجعة وتعديل وحذف |
| `store_settings` | قراءة | قراءة | تعديل |

### نقاط أمنية مقصودة

- `orders` **لا** تقبل INSERT من `anon` أو `authenticated`؛ الإنشاء عبر `service role` بعد التحقق الخادمي من السعر والمخزون.
- العميل لا يملك UPDATE على `orders` أو `payment_proofs`؛ تغيير `payment_status` أو `status` للإدارة فقط.
- `is_admin()` دالة `security definer` ثابتة تقرأ `profiles` لتجنب تكرار السياسة.
- `profiles` لا تقبل INSERT من العميل؛ trigger على `auth.users` ينشئ الملف بدور `customer`.
- trigger `prevent_profile_role_escalation` يرفض أي تغيير للدور من غير مدير أو `service_role`، حتى لو تعدّلت السياسة مستقبلاً.
- سجل الحالات يُكتب بدالة `security definer` مع إلغاء صلاحية تنفيذها من العملاء.
- لا تُخزَّن مفاتيح أو أسرار في القاعدة؛ إعدادات التحويل البنكي بيانات عرض مقصودة.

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
| INSERT | `authenticated` بشرط `public.is_admin()` | `authenticated` فقط: المسار `{user_id}/{order_id}/{file_name}` (مجلدان بالضبط)، المجلد الأول = `auth.uid()`، والطلب في `orders` يملكه المستخدم وحالته ليست `cancelled` |
| UPDATE | `authenticated` بشرط `public.is_admin()` | `public.is_admin()` فقط (لا يستبدل العميل إيصالاً مرفوعاً) |
| DELETE | `authenticated` بشرط `public.is_admin()` | `public.is_admin()` فقط |

- `payment-proofs` ليس له أي سياسة لـ`anon` ولا يُستخدم معه أي رابط عام. القراءة تكون عبر روابط موقعة قصيرة العمر.
- **التحقق من الملف قبل الرفع:** `src/lib/storage/validation.ts` يتحقق من البايتات السحرية الفعلية (JPEG/PNG/WebP/PDF)، والحجم (5 MB)، وتطابق النوع المعلن وامتداد الاسم — لا يُعتمد على نوع MIME القادم من المتصفح وحده. هذه الوحدة نقية ومغطاة باختبارات في `tests/payment-proof.test.ts`.
- **روابط الإيصالات الموقعة:** `createPaymentProofSignedUrl()` في `src/lib/storage/payment-proof-url.ts` (محمي بـ`server-only`) ينشئ رابطاً بجلسة المستخدم الحالي عبر `getSupabaseServerClient()` (تحترم RLS: الصاحب أو الإدارة فقط)، بمدة افتراضية 300 ثانية ومحصورة بين 30 و3600 ثانية. لا يستخدم مفتاح service role ولا يعيد رابطاً عند فشل الصلاحية.
- **مسار الإيصال:** `parsePaymentProofStoragePath()` يتحقق من الصيغة `{user_id}/{order_id}/{file_name}` (UUID للمجلدين، اسم ملف ASCII آمن بامتداد مسموح) قبل إنشاء الرابط.
- رفع الإيصالات وواجهتها مؤجلان إلى مرحلة Checkout/الطلبات؛ الموجود الآن هو الجدول والسياسات والتحقق والرابط الموقّع والاختبارات.

## 7. ما يحتاج إعداداً يدوياً

1. إنشاء مشروع Supabase وربطه (أو `supabase link`).
2. تطبيق ملفات migration بالترتيب.
3. ضبط `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   SUPABASE_SECRET_KEY=...
   ```
4. إنشاء حساب المدير الأول من لوحة Supabase (Authentication → Users)، ثم ترقية دوره يدوياً:
   ```sql
   update public.profiles set role = 'admin' where id = '<AUTH_USER_ID>';
   ```
   لا يوجد تسجيل إدارة عام، والترقية لا تتم من الواجهة.
5. ضبط **Authentication → URL Configuration**:
   - Site URL: `http://localhost:3000` محلياً (والنطاق الحقيقي عند النشر).
   - Redirect URLs: أضف `http://localhost:3000/auth/callback` و`https://<النطاق>/auth/callback`.
   - روابط التأكيد واستعادة كلمة المرور تمر عبر `/auth/callback` ثم `/account` أو `/reset-password`.
6. التأكد من تفعيل تأكيد البريد الإلكتروني (Email Confirmation) في إعدادات Auth، ومن أن قالب البريد يحتوي الرابط القياسي لـSupabase (يتضمن `token_hash`/`code`).
7. إدخال التصنيفات الفرعية والمنتجات من لوحة Supabase أو لوحة الإدارة لاحقاً (لا توجد بيانات منتجات وهمية في القاعدة).
8. تطبيق migration التخزين ثم رفع الصور إلى `product-images` / `category-images`؛ إيصالات الدفع تُرفع لاحقاً من مرحلة الطلبات بعد التحقق من الملف في الخادم.
9. التحقق بعد التطبيق (يدوياً على مشروع حقيقي — لم يُنفَّذ بعد):
   - تشغيل `npm test` ثم `npm run build` وفحص الصفحات بمفاتيح المشروع.
   - اختبار RLS بحساب زائر وحساب عميل وحساب مدير (لا وصول لطلبات/إيصالات الغير، ولا كتابة كتالوج من العميل).
   - اختبار تسجيل/دخول/خروج/استعادة كلمة مرور عبر البريد، ورفع إيصال ثم إنشاء رابط موقّع.

## 8. قرارات تحتاج مراجعة صاحب المشروع

- **`cart` في القاعدة**: مؤجلة إلى Checkout.
- **`product_reviews`**: مؤجلة إلى واجهة المراجعات.
- **سياسات حذف إيصال الدفع من العميل**: غير مسموحة حالياً للحفاظ على سجل التدقيق؛ يمكن إضافتها لاحقاً بشرط `pending` فقط إن رُئي ذلك ضرورياً.
- **حدود التخزين (5 MB والأنواع)**: مطبقة في القاعدة والـbucket؛ تعديلها مستقبلاً يتطلب migration جديدة وتحديث `validation.ts`.
- **`order_status_history` و`payment_proofs`**: الكتابة عبر الخادم/الدوال فقط؛ لا واجهة إدارة بعد.
- **تسمية المفتاح السري**: `SUPABASE_SECRET_KEY` (النمط الحديث). إن كان المشروع يستخدم `service_role` القديم، تُعدَّل وحدة البيئة فقط.
- **بيانات التحويل البنكي وبيانات التواصل**: تبقى فارغة/تجريبية حتى تُدخل القيم الحقيقية يدوياً.
