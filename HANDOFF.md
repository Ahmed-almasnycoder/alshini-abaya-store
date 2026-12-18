# HANDOFF — سياق تسليم مشروع الأوائل

> اقرأ هذا الملف أولاً قبل أي عمل. الغرض منه أن يستأنف أي مساعد أو مطور جديد العمل من آخر نقطة موثّقة دون قراءة محادثات سابقة.
> **آخر تحديث:** 2026-12-18 · **الفرع:** `main` · **المرحلة الحالية:** **Phase 6.1 (Database — محلياً)** (`feat(db): add Phase 6 carts, returned status, idempotency, and atomic RPCs`) — الترحيلات الـ4 السابقة مطبقة على Supabase (42/42 اختباراً حياً)، وميجريشن `20261218230000_phase6_cart_orders.sql` جاهزة ومختبرة محلياً على PGlite (**23/23**) **ولم تُطبَّق سحابياً بعد** بانتظار موافقة صاحب المشروع

---

## 1. تعريف المشروع

| البند | القيمة |
| --- | --- |
| اسم المشروع | AbayaBeautyStore |
| الاسم التجاري | الأوائل |
| الفكرة | متجر إلكتروني عربي (RTL) لمالك واحد، يجمع العبايات الراقية ومستحضرات التجميل الأصلية والإكسسوارات التي تُكمل الإطلالة |
| الأقسام | العبايات `/abayas` · مستحضرات التجميل `/cosmetics` · الإكسسوارات `/accessories` |
| العملة | الريال اليمني (YER) — أسعار صحيحة بلا كسور |
| حالة البيانات | **متصل فعلياً بـSupabase السحابي (`ncknmtdrbjoduxljlsii`)** مع `.env.local` محلي (مستثنى من Git)؛ الترحيلات الـ4 مطبقة، و`categories` فيها 3 أقسام و`store_settings` صف واحد و`products` فارغ (0 منتجات حقيقية بعد) |
| حالة الربط | Supabase CLI `3.6.0` مرتبط بمشروع `AbayaBeautyStore` (`ncknmtdrbjoduxljlsii`)؛ الترحيلات الـ4 (`schema`, `rls`, `storage`, `grants`) مطبقة ومسجّلة في `schema_migrations` |
| المصادقة | صفحات تسجيل/دخول/استعادة/حساب + `proxy.ts` + `/auth/callback` **مختبرة فعلياً ضد Supabase الحي** (دخول، خروج، رابط recovery، حماية `/account` بـ307، رفض رمز PKCE غير صالح)؛ **متبقي:** إضافة `http://localhost:3000/auth/callback**` في لوحة Supabase وإرسال بريد فعلي |
| السلة/المفضلة | تعمل في الذاكرة فقط (React Context)، تُفقد عند إعادة التحميل — الحفظ الدائم مؤجل لمرحلة الطلبات |
| حالة النشر | محلي فقط، لا نطاق منشور ولا Remote على Git |
| ما لم يبدأ | Checkout، إنشاء الطلبات، الدفع، رفع الإيصالات من الواجهة، تتبع الطلب، لوحة الإدارة، الإشعارات |

### التقنيات وإصداراتها الفعلية

| التقنية | الإصدار |
| --- | --- |
| Next.js (App Router) — Turbopack | 16.5.1 |
| React / React DOM | 19.3.1 |
| TypeScript (strict) | 5.x |
| Tailwind CSS + `@tailwindcss/turbopack` | 4.3.3 |
| ESLint / `eslint-config-next` | 10.x / 16.5.1 |
| Prettier + `prettier-plugin-tailwindcss` | 3.10.3 |
| Radix UI (accordion, dialog, slot) | 1.3.4 / 1.3.4 / 1.5.3 |
| Sonner (تنبيهات) | 2.0.8 |
| Lucide (أيقونات) | 1.91.0 |
| `@supabase/supabase-js` / `@supabase/ssr` | 2.120.1 / 0.12.7 |
| Supabase CLI (devDependency) | 3.6.0 (مثبّت بدقة؛ الإعداد المحلي `supabase/config.jsonc`) |
| اختبارات | Node.js 26 native test runner (`node --test tests`) + `@electric-sql/pglite@0.6.3` (PostgreSQL محلي داخل العملية لاختبار migrations) |
| الخطوط | Tajawal (نص) + Cairo (عناوين) عبر `next/font/google` |

**إعدادات Next المهمة (لا تُعطَّل):** `cacheComponents: true` و`partialPrefetching: true` في `next.config.ts`. معها تُقرأ `params`/`searchParams`/`cookies` داخل `<Suspense>`، و`generateStaticParams` يجب أن يعيد عنصراً واحداً على الأقل (يُستخدم `__catalog-empty__` كقيمة حارسة عند غياب المنتجات).

---

## 2. الحالة الحالية

| البند | الحالة |
| --- | --- |
| المراحل المكتملة في الكود | 0 (`58dc2ea`) · 1 (`a11984f`) · إعادة التصميم (`730ede6`) · التوثيق (`b646b9d`/`da808aa`/`a61b35e`) · Phase 2.1 (`5bd0dd8`) · Phase 2.2+2.3 (`f158272`) · Phase 2.4+3 (`d106b8c`, `5d2945d`) · Phase 4 (`7099644`) · Phase 5 + اختبارات (`dc009ea`) · تصلب أمني (`bf4b687`) · Phase 2.5A (`7349aa4`) · Phase 2.5C (`60cc0d7`) · Phase 2.6 + 2.7 (`c24fea4` + التحقق الحي الكامل) |
| آخر Commit برمجي/توثيقي | `docs: record Phase 2.7 live Supabase verification results` — بعد `c24fea4` وتطبيق `20261218183000_grants.sql` واجتياز 42/42 اختباراً حياً |
| الفرع / الريموت | `main` / لا Remote |
| حالة Git | working tree clean بعد الإيداع |
| ما لم يُتحقق منه فعلياً | إضافة `http://localhost:3000/auth/callback**` في لوحة Supabase (`additional_redirect_urls` حالياً `[]`) وتأكيد البريد الإلكتروني الفعلي، ترقية أول حساب مدير يدوياً ثم اختبار دور `admin` حياً، إدخال منتجات حقيقية وصورها |
| الاختبارات الآلية | `npm test` → **23/23** اختباراً ناجحاً على PGlite بدون صلاحيات جداول افتراضية (تشمل اختبارات `carts`, `cart_items`, `returned`, `idempotency_key`, `create_order_atomic`, `merge_guest_cart_atomic`, وصلاحيات `SECURITY DEFINER`) |
| الاختبارات اليدوية | اختبار Supabase الحي (Phase 2.7 بعد `grants`): **42/42 ناجح**؛ `has_table_privilege` مطابق لـRLS؛ `npm run build` حي (19 مساراً مع `__catalog-empty__` لخلو جدول `products`)؛ فحص `.next/static` خالٍ من الأسرار؛ اختبار HTTP حي لكل مسارات Next.js (`/`..`/account`..`/auth/callback`) |
| حالة البناء | 30 صفحة/مسار: الرئيسية، 3 أقسام (Partial Prerender)، 12 منتجاً تجريبياً، `/search`، صفحات Auth، `/account`، `/api/search`، `/auth/callback`، `robots.txt`، `sitemap.xml` |

### جدول المراحل

| المرحلة | المخرجات | Commit |
| --- | --- | --- |
| 2.2 + 2.3 | 11 جدولاً + enums + triggers + RLS كامل | `f158272` |
| 2.4 | عملاء Supabase (browser/server/admin/catalog)، أنواع DB/domain، طبقة الكتالوج والبحث | `d106b8c` |
| Phase 3 | صفحات الأقسام على بيانات حقيقية/معاينة، صفحة المنتج، `/search` و`/api/search`، أقسام الرئيسية، `sitemap` | `5d2945d` |
| Phase 4 | تسجيل/دخول/استعادة/إعادة تعيين/حساب، Server Actions، `proxy.ts`، `/auth/callback` | `7099644` |
| Phase 5 | Buckets وسياسات Storage، تحقق الإيصالات، روابط موقعة، اختبارات Node | `dc009ea` |
| تصلب أمني | إصلاح C1–C3 وM2–M5/M7–M14: منع تزوير الإيصالات والرفع المباشر، `safeRedirectPath`، triggers الإجماليات/التدقيق، `search_path = ''`، خدمة رفع خادمية | `fix(security)` |

---

## 3. ملخص الأعمال المنفذة

### Phase 2.2 — المخطط (`f158272`)

- الملف: `supabase/migrations/20261215120000_schema.sql`.
- 11 جدولاً: `profiles`, `categories`, `products`, `product_images`, `product_variants`, `wishlist_items`, `orders`, `order_items`, `order_status_history`, `payment_proofs`, `store_settings`.
- قيود مهمة: `total = subtotal + shipping_fee - discount_total`، `compare_at_price > price`، `line_total` عمود محسوب، إيصال الدفع بحجم ≤ 5 MB وأنواع محددة، triggers لـ`updated_at`، إنشاء profile تلقائياً عند إنشاء مستخدم Auth، trigger `prevent_profile_role_escalation`، trigger `record_order_status_change`، وبذور الأقسام الثلاثة وصـف إعدادات المتجر.
- لا جداول `carts`/`product_reviews`/بائعين.

### Phase 2.3 — RLS (`f158272`)

- الملف: `supabase/migrations/20261215121000_rls.sql`.
- الزائر يقرأ الكتالوج المنشور النشط فقط. العميل يقرأ/يحدّث ملفه (الدور و`id` و`created_at` محمية بـtrigger)، ويدير مفضلته (لمنتج منشور ونشط فقط)، ويقرأ طلباته وبنودها وسجل حالاتها وإيصالاته. `orders` ليس فيها سياسة INSERT للعميل (الإنشاء لاحقاً عبر service role). لا INSERT/UPDATE/DELETE للإيصالات من العميل؛ الرفع عبر خدمة الخادم والإدارة تراجع بـ`UPDATE` فقط، ولا حذف فعلي للطلبات/البنود/السجل/الإيصالات. `is_admin()` security definer، وكل دوال `security definer` بـ`search_path = ''`. صلاحيات تنفيذ الدوال الداخلية وكتابة العميل غير المسموحة مسحوبة من العملاء.

### Phase 2.4 + 3 — الربط والكتالوج (`d106b8c`, `5d2945d`)

- العملاء: `src/lib/supabase/{client,server,admin,catalog,storage,errors}.ts`؛ `env.ts`/`env.server.ts`.
- الأنواع: `src/types/database.ts`, `src/types/domain.ts`؛ المُحوّل `src/lib/catalog/mapper.ts` (مسارات صور Storage → `getPublicStorageUrl`، وإلا رسم `ProductArt`).
- البيانات: `src/lib/data/catalog.ts` (استعلامات مع `use cache` + `cacheLife("hours")` + `cacheTag`، وبديل تجريبي فقط عند غياب إعداد Supabase) و`src/lib/data/demo-fallback.ts` (الجسر الوحيد المسموح له باستيراد بيانات العرض).
- الصفحات: `/abayas`, `/cosmetics`, `/accessories` عبر `CategoryPage`/`CatalogResults` مع فلاتر وبحث وفرز وحالات تحميل/فراغ؛ `/products/[slug]` بمعرض صور ومتغيرات ولوحة شراء ومنتجات مرتبطة و404 عربية؛ `/search`؛ `/api/search`؛ أقسام الرئيسية `Departments`/`FeaturedProducts`/`NewArrivals` أصبحت async وتقرأ البيانات.
- السلة تدعم الآن المتغيرات (`CartVariant`)، وأزرار الإضافة تتكيّف مع الصور/المتغيرات، و`next.config.ts` يسمح بصور Supabase عبر `images.remotePatterns`.
- حاجز ESLint للبيانات التجريبية بقي على `src/lib/data/demo-fallback.ts` فقط.

### Phase 4 — حساب العميل (`7099644`)

- `src/lib/auth/validation.ts`: تحقق من البريد/كلمة المرور/الاسم/الهاتف، و`safeRedirectPath()` لمنع إعادة التوجيه المفتوح.
- `src/lib/auth/actions.ts`: Server Actions (`loginAction`, `registerAction`, `forgotPasswordAction`, `resetPasswordAction`, `updateProfileAction`, `logoutAction`) مع تحقق خادمي ورسائل عربية آمنة عبر `getAuthErrorMessage()`؛ التسجيل يكتب `full_name`/`phone` في metadata ليُنشئ trigger الملف الشخصي.
- `src/lib/auth/types.ts` + مكوّنات `src/components/auth/*`: نماذج RTL متناسقة مع الهوية، مع إعادة عرض القيم عند الخطأ ورسائل نجاح/خطأ/غير مهيأ.
- الصفحات: `/login` (يستقبل `next` و`error`)، `/register`، `/forgot-password`، `/reset-password`، `/account` (محمي داخل `<Suspense>`، يقرأ المستخدم والـprofile، ويتضمن تعديل الاسم/الهاتف وتسجيل الخروج). جميعها `noindex`.
- `src/proxy.ts`: تحديث جلسة Supabase عبر cookies على الطلبات العامة، وحماية `/account` بإعادة توجيه إلى `/login?next=/account`. عند غياب إعداد Supabase يمرّر الطلب بلا تغيير.
- `src/app/auth/callback/route.ts`: تبديل رمز PKCE بجلسة ثم توجيه داخلي آمن (فشل → `/login?error=invalid_link`، غير مهيأ → `/login?error=unconfigured`).
- روابط الدخول في الهيدر (أيقونة حساب) وقائمة الجوال. `account/error.tsx` لمعالجة الأخطاء.
- `@supabase/supabase-js` و`@supabase/ssr` مثبتتان.

### Phase 5 — التخزين (`dc009ea`)

- `supabase/migrations/20261215122000_storage.sql`:
  - `product-images` و`category-images`: عامّان، حد 5 MB، JPEG/PNG/WebP، قراءة عامة وكتابة للإدارة عبر `public.is_admin()`.
  - `payment-proofs`: خاص (`public = false`)، حد 5 MB، JPEG/PNG/WebP/PDF. بعد التصلب الأمني: SELECT لصاحب المجلد أو الإدارة؛ لا INSERT ولا DELETE لأي جلسة عميل (الرفع عبر خدمة الخادم بمفتاح `service role`)؛ UPDATE للإدارة فقط. لا وصول لـ`anon`.
- `src/lib/storage/validation.ts` (نقي، بلا اعتماديات): `detectPaymentProofMime()` بالبايتات السحرية، `validatePaymentProofFile()` للتحقق من الحجم والنوع المعلن والامتداد، `parsePaymentProofStoragePath()` لصيغة المسار، `isPaymentProofUuid()` و`canUserUploadPaymentProof()` و`buildPaymentProofStoragePath()` لخدمة الرفع. الثوابت تطابق قيود القاعدة والـbucket.
- `src/lib/storage/payment-proof-upload.ts` (`server-only`): `uploadPaymentProofForCurrentUser()` تتحقق من جلسة المستخدم وملكية الطلب وحالته وملفه، ثم ترفع بمفتاح service role وتنشئ صف الإيصال بحالة `pending` وبيانات خادمية، وتنظّف الكائن عند فشل حفظ الصف. لا تُستدعى من واجهة بعد.
- `src/lib/storage/payment-proof-url.ts` (`server-only`): `createPaymentProofSignedUrl()` ينشئ رابطاً موقّعاً بجلسة المستخدم (تحترم RLS) عبر `getSupabaseServerClient()`، مدة افتراضية 300 ثانية ومحصورة 30–3600 ثانية، ويعيد `null` عند الفشل/عدم الإعداد. لا يستخدم service role ولا يوجد رابط عام للإيصالات.
- `tests/`: 19 اختباراً عبر Node native TS test runner (`npm test`):
  - `payment-proof.test.ts` (البايتات السحرية، الحجم، التنكّر، المسار، الملكية وبناء المسار)
  - `auth-validation.test.ts` (التحقق وإعادة التوجيه الآمن ومحارف التحكم)
  - `security-boundaries.test.ts` (سياسات Storage/RLS والتصلب الأمني ساكنة، حظر الأسرار، حاجز `server-only`)
- `tsconfig.json`: `allowImportingTsExtensions: true` (لازم لاستيراد `.ts` في اختبارات Node). `package.json`: سكربت `test`.

### تصلب أمني بعد مراجعة ما قبل التطبيق (2026-12-16 — `fix(security)`)

- **C1 — منع تزوير الإيصالات:** أُزيلت سياسة `payment_proofs_insert_own_order` وسُحبت صلاحيات INSERT/DELETE على `payment_proofs` من `anon`/`authenticated`. أُضيف trigger `payment_proofs_prepare_insert` (search_path فارغ) يفرض `status = 'pending'`، ويصفّر `reviewed_by`/`reviewed_at`/`review_note`، ويتحقق من مسار `{user_id}/{order_id}/{file_name}` وتطابق `file_name` مع الكائن وملكية الطلب وعدم إلغائه. أُنشئت خدمة خادمية `src/lib/storage/payment-proof-upload.ts` (`server-only`) تنشئ الصف بقيم خادمية فقط بعد التحقق من الجلسة والملكية والملف.
- **C2 — منع الرفع المباشر:** أُزيلت سياسة INSERT على `storage.objects` لـ`payment-proofs` وسياسة حذف الإدارة، وبقي bucket خاصاً (`public = false`) بلا سياسة `anon`. الخدمة الخادمية ترفع بمفتاح `service role` عبر `getSupabaseAdminClient()` بعد `validatePaymentProofFile()` وتوليد المسار من الخادم عبر `buildPaymentProofStoragePath()` (UUID/امتداد)، وتُنظّف الكائن عند فشل حفظ الصف. لا واجهة رفع بعد.
- **C3 — إعادة التوجيه:** `safeRedirectPath()` ترفض كل محارف التحكم U+0000–U+001F وU+007F، وتتحقق عبر `new URL` مقابل أصل ثابت وترفض أي أصل مختلف؛ اختبارات تغطي `/\t/evil.com` و`/\n/evil.com` وبقية المحارف مع بقاء المسارات الداخلية.
- **M2/M3/M5:** trigger `orders_enforce_totals` يرفض تحديث إجماليات الطلب إن لم تطابق `subtotal` مجموع `order_items.line_total` و`total` المعادلة؛ trigger الملف الشخصي يمنع تغيير `created_at`؛ سياسة إضافة المفضلة تشترط منتجاً `is_published` و`is_active`.
- **M4:** أُزيلت سياسات DELETE للطلبات وبنودها وسجل حالاتها وإيصالاتها (وStorage للإيصالات)، وأُضيفت triggers `*_prevent_delete` ترفض الحذف الفعلي؛ الإلغاء عبر الحالة أو الأرشفة.
- **M7–M10:** توحيد تعليمات تطبيق migrations في `docs/DATABASE.md` (مسار CLI واحد أو يدوي بمعاملة واحدة، و`storage.sql` مرة واحدة)، وإضافة `NEXT_PUBLIC_SITE_URL` وRedirect URLs بصيغة `**` لتغطية `?next=...`، وتحديث `.env.example`.
- **M12–M14:** `handle_new_user` يقتطع `full_name`/`phone` إلى 120/20 بعد `btrim`؛ جميع دوال `security definer` تستخدم `set search_path = ''` مع تأهيل كامل للمراجع؛ توثيق تصميم Checkout المستقبلي (حساب المجاميع في الخادم، معاملة واحدة، مسار الإيصال مربوط بالمستخدم والطلب).
- **الاختبارات:** أُضيفت اختبارات انحدار في `tests/security-boundaries.test.ts` و`tests/auth-validation.test.ts` و`tests/payment-proof.test.ts` (19 اختباراً ناجحاً)، ولا تزال كل الاختبارات الحيوية على Supabase مؤجلة.

### Phase 2.5A — تهيئة CLI وحل صلاحيات `order_items` (2026-12-16 — `chore(supabase)`)

- **القرار المعتمد:** إنشاء الطلبات وبنودها (`orders` + `order_items`) مستقبلاً عبر الخادم الموثوق (`service role`) فقط، وليس من جلسة `authenticated` مباشرة.
- `supabase/migrations/20261215121000_rls.sql`: أُزيلت سياسة `order_items_admin_insert` الميتة (كانت تتعارض مع `revoke insert` من `authenticated`)؛ بقيت سياسة `order_items_admin_update` وسحب INSERT/DELETE من `anon` و`authenticated`.
- `docs/DATABASE.md` و`tests/security-boundaries.test.ts`: توثيق أن `order_items` للإدارة بـ`UPDATE` فقط والإنشاء عبر الخادم، وإضافة تأكيدات ساكنة لغياب سياسة INSERT وعدم وجود `order_items_admin_insert`.
- `package.json`/`package-lock.json`: `supabase@3.6.0` كـdevDependency؛ `npx supabase init` أنشأ `supabase/config.jsonc` و`.gitignore` و`README.md` (إعداد محلي فقط). `.env.local` و`.temp/` و`.branches/` مستثناة من Git.
- لم يُنفَّذ `login` أو `link` أو `db push` أو أي اتصال بقاعدة البيانات، ولم تُنشأ `.env.local`، ولم يبدأ Checkout/خدمة إنشاء الطلبات.

### Phase 2.5C — مراجعة وإصلاح Supabase Migrations (2026-12-16)

- **السبب الجذري لفشل `db push`:** الدالة `public.is_admin()` مكتوبة بـ`language sql`، وفي PostgreSQL يُفحص جسم دوال `sql` وقت الإنشاء (`CREATE FUNCTION`). ولأنها كانت مُعرَّفة قبل `create table public.profiles`، فشل تطبيق `20261215120000_schema.sql` بالخطأ `relation "public.profiles" does not exist (42P01)`.
- **`supabase/migrations/20261215120000_schema.sql`:** نقل `create table public.profiles` قبل `public.is_admin()` مع توثيق السبب؛ بقية الدوال (`handle_new_user`, `prevent_profile_role_escalation`, `enforce_order_totals`, `record_order_status_change`, `prepare_payment_proof_insert`, `prevent_order_audit_delete`) موضوعة بعد الجداول التي تشير إليها.
- **`supabase/migrations/20261215121000_rls.sql`:** إضافة `revoke` لصلاحيات الكتابة غير المسموحة على `profiles` (`insert, delete`) و`wishlist_items` (`update`) و`store_settings` (`insert, delete`) وسحب صلاحيات الكتابة من `anon` على كل الجداول، ليتوافق مستوى الامتيازات مع سياسات RLS.
- **`package.json` / `package-lock.json` / `tests/migrations.test.ts`:** إضافة `@electric-sql/pglite@0.6.3` كـdevDependency واختبارات تطبق migrations الثلاثة داخل معاملات على PostgreSQL نظيف (مع محاكاة `auth`/`storage`/`anon`/`authenticated` عبر `SUPABASE_SHIM`) وتتحقق من الجداول والأنواع والدوال والـtriggers والسياسات و`GRANT`/`REVOKE` وسلوك الأدوار الفعلي.
- لم تُنفَّذ أي أوامر على قاعدة Supabase السحابية (`db push`, `db reset`, `migration repair`, إلخ).

### Phase 6.1 — قاعدة بيانات السلة والطلبات الذرية (2026-12-18 — محلياً فقط)

- **الملف:** `supabase/migrations/20261218230000_phase6_cart_orders.sql` (**إضافية بالكامل وغير مدمرة — لم تُطبَّق على السحابة بعد**).
- إضافة `'returned'` إلى `public.order_status` وتوسعة `orders` بـ`idempotency_key` (فهرس فريد جزئي) و`guest_access_token_hash` (SHA-256).
- Trigger `orders_enforce_guest_cod_only` (`BEFORE INSERT OR UPDATE`) يمنع طلب الزائر بغير `cod` أو إرفاق رمز زائر بطلب مستخدم مسجّل، دون تعطيل `ON DELETE SET NULL` عند حذف حساب عميل سابق.
- جدولا `carts` (`carts_owner_xor`) و`cart_items` (بلا أسعار، `quantity` 1..99، فهرس فريد جزئي، وtrigger `validate_cart_item`) مع `revoke all` من `public, anon` وRLS كامل لـ`authenticated`.
- الدالتان الذريتان (`security definer`, `set search_path = ''`, متاحتان لـ**`service_role` فقط**):
  - `create_order_atomic`: تحقق كل عنصر خام قبل التجميع (يمنع الكميات السالبة والكسرية)، قفل استشاري بنطاق مخصص لـ`idempotency_key`، ترتيب حتمي للأقفال (`FOR UPDATE`) لمنع deadlock، شرط `stock_quantity >= quantity` في `UPDATE`، حساب `bigint` لمنع overflow، حساب السعر والشحن على الخادم، وتفريغ السلة بعد قفلها والتحقق من ملكيتها.
  - `merge_guest_cart_atomic`: أقفال استشارية بترتيب ثابت، دمج البنود بحد `least(qty, stock, 99)`، تخطي المنتجات غير المتاحة/النافدة دون إفشال تسجيل الدخول، وحذف سلة الزائر في نفس المعاملة.
- تحديث `src/types/database.ts` و`tests/migrations.test.ts` (**23/23 ناجحة** على PGlite).

### ملفات أساسية إضافية

| المسار | الدور |
| --- | --- |
| `docs/DATABASE.md` | تصميم الجداول والعلاقات وRLS وStorage وخطوات الإعداد اليدوي |
| `docs/CACHING.md` | قواعد الكاش والحالة الحالية بعد ربط الكتالوج والمصادقة |
| `src/lib/data/catalog.ts` | استعلامات الكتالوج المخزَّنة مؤقتاً + بديل المعاينة |
| `src/lib/supabase/catalog.ts` | عميل anon بلا cookies للكتالوج القابل للتخزين |
| `src/lib/supabase/admin.ts` | عميل service role (server-only) — غير مستخدم في أي مسار عام حتى الآن |
| `src/lib/auth/actions.ts` | Server Actions للمصادقة وتعديل الملف الشخصي |
| `src/proxy.ts` | تحديث الجلسة وحماية `/account` |
| `src/lib/storage/*` · `tests/*` | تحقق الإيصالات والرابط الموقّع والاختبارات |

---

## 4. الخطوة التالية

> **توقف عند هذا الحد.** لا تبدأ Checkout أو إنشاء الطلبات أو الدفع أو رفع الإيصالات من الواجهة أو لوحة الإدارة أو الإشعارات قبل عرض التصميم على صاحب المشروع وأخذ موافقته.

### ما يلزم قبل أي اختبار حقيقي

1. ربط المشروع الموجود: `npx supabase login` ثم `npx supabase link --project-ref <PROJECT_REF>` (CLI والإعداد المحلي جاهزان؛ لا يُنشأ مشروع جديد). ثم `npx supabase migration list --remote` و`npx supabase db push --dry-run --remote` للمعاينة فقط.
2. إنشاء `.env.local` من `.env.example` وملء: `NEXT_PUBLIC_SITE_URL` (نطاق الموقع في الإنتاج)، `NEXT_PUBLIC_SUPABASE_URL`، `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`، `SUPABASE_SECRET_KEY` (لا تُرسل القيم في المحادثة ولا تُودَع في Git).
3. بعد موافقة صاحب المشروع فقط: تطبيق migrations الثلاثة مرة واحدة عبر `npx supabase db push --remote` (أو يدوياً داخل معاملة لكل ملف مع الالتزام بمسار واحد)؛ راجع `docs/DATABASE.md` §1 و§7 ولا تخلط المسارين.
4. ضبط Authentication → URL Configuration: Site URL، وRedirect URLs مثل `http://localhost:3000/auth/callback**` و`https://<النطاق>/auth/callback**` لتغطية `?next=...`.
5. إنشاء أول مستخدم مدير من لوحة Supabase ثم ترقيته يدوياً داخل معاملة مع التحقق من صف واحد:
   `update public.profiles set role = 'admin' where id = '<AUTH_USER_ID>' returning id, role;`
6. إدخال تصنيفات فرعية ومنتجات حقيقية ورفع صورها إلى buckets؛ لا تُحذف بيانات المعاينة من الكود قبل التحقق من الربط الحقيقي.
7. تشغيل `npm test` ثم `npm run format && npm run lint && npm run typecheck && npm run build` واختبار RLS/Auth/Storage فعلياً بحسابات زائر/عميل/مدير، ومحاولة رفع إيصال مباشرة (يجب أن تفشل) وإدخال إيصال بحالة `approved` من العميل (يجب أن يفشل)، ورفض `next=/\t/evil.com`.

### ما هو غير مختبر بعد (يجب ذكره في أي تقرير)

- تطبيق SQL الفعلي على بيئة Supabase السحابية المُدارة (`auth`/`storage` الحقيقيان)، إذ تم الاختبار المحلي على `@electric-sql/pglite` باستخدام shim لـ`auth` و`storage` والأدوار (Docker غير مثبت).
- تسجيل حساب/تأكيد بريد/دخول/خروج/استعادة كلمة مرور فعلياً.
- استعلامات وفلاتر الكتالوج على بيانات حقيقية (حالياً فقط بيانات المعاينة).
- إنشاء روابط موقعة للإيصالات ورفع ملفات فعلياً.
- أي نشر على نطاق حقيقي.

---

## 5. قواعد العمل

1. العمل **مرحلة بمرحلة**، وبدفعات صغيرة قابلة للمراجعة.
2. **لا إعادة بناء من الصفر**: المشروع قائم على Next.js/React/TS/Tailwind مع RTL وسلة ومفضلة وبحث — تُحسَّن ولا تُستبدل، والحفاظ على الهوية البصرية الحالية.
3. **اقرأ الملفات وتوثيق Next 16** داخل `node_modules/next/dist/docs/` قبل أي API جديد.
4. **لا تنفّذ تغييرات خارج نطاق المهمة**، ولا تحذف ميزة قائمة.
5. **حدّث `PROJECT_CHANGELOG.md` و`HANDOFF.md`** بعد كل دفعة وقبل إعلان الاكتمال.
6. **شغّل الاختبارات**: `npm run format` → `npm run lint` → `npm test` → `npm run typecheck` → `npm run build` (أوقف أي خادم إنتاج/تطوير يعمل قبل البناء).
7. **لا تنشئ Commit** قبل التأكد من `git status` وأن الشجرة كانت نظيفة قبل بدء العمل وبعد نجاح الاختبارات.
8. **لا تعدّل migration سبق تطبيقها** (متى طُبّقت فعلاً)؛ التعديلات تكون عبر migration جديدة.
9. **لا تبدأ مرحلة جديدة دون موافقة صاحب المشروع**.
10. الأسرار في `.env.local` فقط — لا مفاتيح ولا بيانات حقيقية داخل المستودع. الاختبارات تفحص المصدر آلياً ضد أنماط التسريب.
11. لا تُجرِ Checkout/إنشاء طلبات/دفع/إشعارات قبل عرض التصميم وأخذ الموافقة؛ ولا تحذف بيانات المعاينة حتى يُتحقق من الربط الحقيقي.
12. إنشاء الطلبات وبنودها عبر الخادم الموثوق فقط؛ مجاميع الطلب تُحسب في الخادم، و`order_items` يحفظ نسخة الاسم والسعر والكمية، والإيصالات خاصة دائماً؛ لا كتابة مباشرة للعميل على الطلبات أو الإيصالات، ولا حذف فعلي لسجل التدقيق.

---

## 6. بيئة التشغيل والمراجع السريعة

### خريطة الملفات

| المسار | المحتوى |
| --- | --- |
| `src/app/` | الرئيسية، الأقسام الثلاثة، `products/[slug]`، `search`، `login`، `register`، `forgot-password`، `reset-password`، `account`، `auth/callback`، `api/search`، `layout.tsx`، `globals.css`، `robots.ts`، `sitemap.ts` |
| `src/components/home/` | أقسام الصفحة الرئيسية (بعضها يقرأ بيانات الكتالوج الآن) |
| `src/components/product/` | بطاقة المنتج، الرسم الخطي، شبكة المنتجات، أزرار السلة/المفضلة، معرض الصور، لوحة الشراء |
| `src/components/catalog/` | `category-page`، `category-hero`، `catalog-results`، `catalog-filters`، `catalog-empty`، `search-dialog` |
| `src/components/auth/` | بطاقات ونماذج الدخول/التسجيل/الاستعادة/الملف الشخصي |
| `src/components/layout/` | الهيدر (مع رابط الحساب)، الفوتر، الشريط الإعلاني، القوائم والأدراج |
| `src/components/cart/` · `wishlist/` | سياق السلة والمفضلة في الذاكرة |
| `src/components/ui/` | مكوّنات أساسية (زر، شارة، إدخال، حوار، درج، أكورديون، ترويسة قسم) |
| `src/data/demo/` | 12 منتجاً تجريبياً — **محظور استيرادها خارج `src/lib/data/demo-fallback.ts`** |
| `src/lib/` | `env.ts`، `env.server.ts`، `catalog/*`، `data/*`، `supabase/*`، `auth/*`، `storage/*`، `constants.ts`، `site.ts`، `utils.ts` |
| `src/types/` | `domain.ts`، `database.ts`، `server-only.d.ts` |
| `supabase/migrations/` | `20261215120000_schema.sql`، `20261215121000_rls.sql`، `20261215122000_storage.sql` |
| `supabase/config.jsonc` · `.gitignore` · `README.md` | إعداد CLI المحلي المُنشأ عبر `supabase init`؛ `.temp/` و`.branches/` و`.env.local` مستثناة من Git |
| `tests/` | اختبارات Node: ملفات الإيصالات، تحقق Auth وإعادة التوجيه، حدود الأمان والتصلب الأمني (RLS/Storage/Auth) |
| `docs/` | `CACHING.md`، `DATABASE.md` |
| `public/patterns/` | زخارف SVG مستخدمة في الخلفيات |

### ملاحظات بيئة محلية

- التشغيل: `npm run dev` ثم `http://localhost:3000`. لا حاجة إلى `.env.local`: كل متغيرات Supabase اختيارية، والتطبيق يعمل على المعاينة عند غيابها.
- Supabase CLI: `npx supabase --version` → `3.6.0` (devDependency). `supabase init` أُنشئ الإعداد المحلي فقط؛ **لا تنفّذ** `login` أو `link` أو `db push` دون موافقة، ولا تُنشئ `.env.local` بقيم وهمية.
- Docker غير مثبت؛ لا يلزم لتطبيق migrations عن بُعد عبر CLI، لكنه مطلوب لـ`supabase start` والتحقق المحلي الكامل.
- **أوقف خادم التطوير/الإنتاج قبل `npm run build`** لتفادي تعارض ملفات `.next` وإغلاق المنفذ المستخدم.
- على Windows/PowerShell قد يكون `PATH` قديماً: أضف `C:\Program Files\nodejs` و`C:\Program Files\git\cmd`.
- PowerShell `Invoke-WebRequest` قد يشوّه إخراج UTF-8 للعربية؛ استخدم `curl.exe` أو فحص النص في Node عند التحقق من المحتوى العربي.
- في Next 16 مع `cacheComponents` قد يعيد مسار منتج غير موجود جسم 404 مع رمز HTTP 200 إذا جرى تدفق الهيكل الثابت أولاً؛ `notFound()` + `error.tsx` + `<title>` تعمل كما هي.

### مشكلات معروفة (مختصر)

- لا مشروع Supabase بعد؛ كل ما يخص القاعدة/RLS/Auth/Storage غير مختبر حياً.
- بيانات التواصل في `src/lib/constants.ts` تجريبية (هاتف/بريد/عنوان/ساعات).
- السلة/المفضلة تُفقد عند إعادة التحميل والمفضلة غير مرتبطة بحساب المستخدم بعد.
- `README.md` يذكر «تسعة أقسام» والصحيح عشرة، ولا يوثّق المراحل الجديدة بعد.
- لا Remote على Git، و`embla-carousel-react` وأصول Next الافتراضية غير مستخدمة.
- لا توجد واجهة إدارة ولا Checkout/طلبات/دفع/إشعارات بعد.

---

## 7. تعليمات استئناف العمل

1. اقرأ `HANDOFF.md` (هذا الملف) أولاً.
2. اقرأ `PROJECT_CHANGELOG.md` لمعرفة تاريخ التعديلات والقرارات والأسباب، و`docs/CACHING.md` و`docs/DATABASE.md` قبل أي عمل على البيانات أو التخزين.
3. افحص الحالة الفعلية: `git log --oneline -8`، `git status --short`، ثم الملفات التي ستعمل عليها.
4. لا تطلب من صاحب المشروع إعادة شرح ما هو موثّق هنا؛ اطلب فقط القرارات غير المحسومة (مثل بيانات الاتصال الحقيقية، واعتماد تصميم Checkout/الطلبات).
5. **المرحلة التالية المحتملة هي Checkout/الطلبات/الدفع/لوحة الإدارة** — لا تبدأها قبل عرض التصميم وأخذ الموافقة.
6. عند اكتمال كل بند: حدّث `PROJECT_CHANGELOG.md` وقسم الحالة هنا، ثم أبلغ بما نُفِّذ وما لم يُتحقق منه.

### أوامر سريعة للتحقق

```bash
git log --oneline -8
git status --short
npm test
npm run format
npm run lint
npm run typecheck
npm run build
npm run dev        # http://localhost:3000
```
