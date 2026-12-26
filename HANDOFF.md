# HANDOFF — سياق تسليم مشروع الصيني للعبايات

> اقرأ هذا الملف أولاً قبل أي عمل. الغرض منه أن يستأنف أي مساعد أو مطور جديد العمل من آخر نقطة موثّقة دون قراءة محادثات سابقة.
> **آخر تحديث:** 2026-12-26 · **الفرع:** `main` · **المرحلة الحالية:** **المرحلة 1 (تنظيف المحتوى وتوحيد المخزون ومنع Demo في Production) والمرحلة 2 (الطلب عبر واتساب) والمرحلة 3 (إدارة الطلبات اليدوية والانتقالات الذرية) — محلياً فقط فوق `b31b8b1`، بلا Commit وبلا تطبيق على Production** — **المرحلة 1:** إزالة بيانات التواصل الوهمية وتوحيد رقم واتساب المعتمد `967774598155` في `STORE.whatsappUrl`، وتنظيف النصوص من وعود الدفع/الإيصال/الاستبدال غير المعتمدة، ومنع رجوع بيانات المعاينة في Production عبر `isDemoFallbackAllowed()`، وتوحيد قاعدة التوفر `isStockAvailable()` (كمية موجبة منتهية فقط) في `mapper.ts` و`demo-fallback.ts` ولوحة الشراء؛ **المرحلة 2:** `src/lib/cart/whatsapp.ts` (بناء رسالة الطلب ورابط واتساب والتحقق من السلة دون إنشاء طلب أو تعديل المخزون) وربط زر «متابعة الطلب عبر واتساب» في `cart-sheet.tsx`؛ **المرحلة 3:** migration `20261226120000_admin_orders.sql` (أعمدة `order_source`/`stock_deducted`/`stock_restored_at`، حارس `orders_guard_writes`، ودالتا `create_manual_order_atomic` و`transition_order_status_atomic` المحميتان بـ`is_admin()`) وصفحات `/admin/orders` و`/admin/orders/new` و`/admin/orders/[id]` مع البحث والتصفية وإنشاء الطلب اليدوي وتفاصيل الطلب وتغيير الحالة وفق مصفوفة «بدون إلغاء بعد الشحن» و«بدون إعادة مخزون للمرتجع»، وخصم المخزون ذرياً عند «قيد التجهيز» وإعادته مرة واحدة عند إلغاء طلب سبق خصمه. **`npm test` → 106/106 ناجحة**، و`lint`/`typecheck` ناجحان، و`git diff --check` نظيف؛ لم يُشغَّل `build` عمداً لوجود `.env.local` (تفادي أي اتصال بـProduction)، ولم تُطبَّق أي migration جديدة على Production. **المراحل 1 و2 و4 من إعادة تصميم الكتالوج/الرئيسية ملتزمة في `b31b8b1`.** **قرار نموذج البيع المعتمد (2026-12-26):** الاستمرار عبر واتساب فقط وتأجيل Checkout الإلكتروني والدفع الإلكتروني إلى المستقبل (خارج النطاق الحالي)؛ **المرحلة التالية:** المرحلة 4 — استكمال جاهزية المتجر والاختبارات المحلية والتكامل، ثم المرحلة 5 (بيانات المنتجات الحقيقية والصور والأسعار)، ثم المرحلة 6 (الاختبار النهائي والإطلاق) — راجع `PROJECT_ROADMAP.md`.

---

## 1. تعريف المشروع

| البند | القيمة |
| --- | --- |
| اسم المشروع | AbayaBeautyStore (مشروع Supabase — لم يُغيَّر) |
| الاسم التجاري | الصيني للعبايات |
| الفكرة | متجر إلكتروني عربي (RTL) لمالك واحد، متخصص في بيع العبايات الراقية فقط — قصّات يومية ومناسبات وبشوت خليجية |
| الأقسام | العبايات `/abayas` فقط (أُزيل `/cosmetics` و`/accessories` من الكود والواجهة) |
| العملة | الريال اليمني (YER) — أسعار صحيحة بلا كسور |
| حالة البيانات | **متصل فعلياً بـSupabase السحابي (`ncknmtdrbjoduxljlsii`)** مع `.env.local` محلي (مستثنى من Git)؛ **الترحيلات الستة مطبقة** (آخرها `20261220120000_admin_product_sort_order.sql`)، وتوجد **ترحيلتان محليتان غير مطبقتين على Production**: `20261222100000_catalog_redesign_phase1.sql` و`20261226120000_admin_orders.sql`. فحص قراءة فقط في 2026-12-22 أظهر `categories=3` (`abayas` نشط، و`cosmetics` و`accessories` أصبحا `is_active=false` مع بقاء السجلين)، `products=1` («عباية نصف القمر» منشورة ونشطة داخل `abayas`)، `orders=0`، و`store_settings` صف واحد باسم `الصيني للعبايات` (حُدِّث في 2026-12-22 بعد موافقة صاحب المشروع). الكود والاستعلامات العامة والإدارة مقيّدة برمجياً بقسم `abayas` |
| حالة الربط | Supabase CLI `3.6.0` مرتبط بمشروع `AbayaBeautyStore` (`ncknmtdrbjoduxljlsii`)؛ الترحيلات الستة (`schema`, `rls`, `storage`, `grants`, `phase6_cart_orders`, `admin_product_sort_order`) مطبقة ومسجّلة بعيدةً ومحلياً |
| المصادقة | صفحات تسجيل/دخول/استعادة/حساب + `proxy.ts` + `/auth/callback` **مختبرة فعلياً ضد Supabase الحي** (دخول، خروج، رابط recovery، حماية `/account` بـ307، رفض رمز PKCE غير صالح)؛ **رابط «إدارة المتجر»** يظهر في الهيدر وقائمة الجوال وصفحة الحساب للأدمن فقط (يُقرَّر خادمياً عبر `getAdminContext()`). استعلام قراءة فقط على Production أكد وجود **مستخدم واحد وملف شخصي واحد بدور `admin`** («أحمد مطهر خالد»)، ولم تُعدَّل أي صلاحيات. **متبقي:** إضافة `http://localhost:3000/auth/callback**` في لوحة Supabase وإرسال بريد فعلي واختبار الرابط حياً في المتصفح |
| السلة/المفضلة | **السلة دائمة (Phase 6.2):** مسجّل الدخول عبر Supabase/RLS والزائر عبر Cookie HttpOnly (بصمة SHA-256 فقط في القاعدة)، مع دمج سلة الزائر عند الدخول/التسجيل/تأكيد البريد؛ تبقى المعاينة التجريبية بالذاكرة عند غياب إعداد Supabase. **المفضلة** ما زالت في الذاكرة فقط |
| حالة النشر | محلي فقط، لا نطاق منشور؛ يوجد Remote على GitHub (`origin`) لكن أحدث الدفعات لم تُدفع (Push) |
| ما لم يبدأ | **مؤجل — خارج النطاق الحالي (بقرار نموذج البيع المعتمد 2026-12-26):** Checkout الإلكتروني وإنشاء الطلبات من المتجر، الدفع الإلكتروني/رفع الإيصالات، تتبع الطلب، الإشعارات، المفضلة الدائمة. **ضمن النطاق الحالي ولم يبدأ:** المرحلة 4 (استكمال جاهزية المتجر والاختبارات المحلية والتكامل)، والمرحلة 5 (تجهيز بيانات المنتجات الحقيقية والصور والأسعار)، والمرحلة 6 (الاختبار النهائي والإطلاق) — لوحة إدارة المنتجات مكتملة وملتزَمة ومطبَّق migration `sort_order`، ورابط الوصول إليها ظاهر للأدمن؛ الطلب عبر واتساب وإدارة الطلبات اليدوية من لوحة الإدارة منفذان محلياً في المرحلتين 2 و3 بانتظار اعتماد Commit وتطبيق migration `20261226120000_admin_orders.sql` |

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
| المراحل المكتملة في الكود | 0 (`58dc2ea`) · 1 (`a11984f`) · إعادة التصميم (`730ede6`) · التوثيق (`b646b9d`/`da808aa`/`a61b35e`) · Phase 2.1 (`5bd0dd8`) · Phase 2.2+2.3 (`f158272`) · Phase 2.4+3 (`d106b8c`, `5d2945d`) · Phase 4 (`7099644`) · Phase 5 + اختبارات (`dc009ea`) · تصلب أمني (`bf4b687`) · Phase 2.5A (`7349aa4`) · Phase 2.5C (`60cc0d7`) · Phase 2.6 + 2.7 (`c24fea4` + التحقق الحي الكامل) · Phase 6.1 (`8137e74` + تصلب `c079d35` مطبَّق سحابياً) · Phase 6.2 (`0a2ae30`) · لوحة إدارة المنتجات ورفع الصور (`ecf1ff2` + migration `sort_order` مطبقة سحابياً) · إعادة تصميم الكتالوج والصفحة الرئيسية — المراحل 1 و2 و4 (`b31b8b1`) · **المرحلة 1 (تنظيف المحتوى وتوحيد المخزون) والمرحلة 2 (الطلب عبر واتساب) والمرحلة 3 (إدارة الطلبات) — محلياً بلا Commit** |
| آخر Commit برمجي/توثيقي | `b31b8b1 feat: add redesign phases 1, 2, and 4 (categories, specs, homepage)` — بعد `5f85b50` و`baafada` و`ce2eaea` و`ecf1ff2` و`0a2ae30` |
| الفرع / الريموت | `main` / `origin` (`https://github.com/Ahmed-almasnycoder/alshini-abaya-store.git`) — أحدث الدفعات غير مدفوعة (Push) |
| حالة Git | تغييرات محلية غير ملتزمة فوق `b31b8b1`: المرحلة 1 (تنظيف المحتوى/واتساب/المخزون/Demo) والمرحلة 2 (الطلب عبر واتساب) والمرحلة 3 (إدارة الطلبات) في الكود والاختبارات + ملفات جديدة: `src/lib/cart/whatsapp.ts`، `src/lib/catalog/stock.ts`، `src/lib/data/demo-mode.ts`، `src/lib/admin/orders.ts`، `src/lib/admin/order-status.ts`، `src/components/admin/{manual-order-form,order-badges,order-filters,order-status-actions}.tsx`، `src/app/admin/orders/{page,new/page,[id]/page}.tsx`، `supabase/migrations/20261226120000_admin_orders.sql`، `tests/{phase1-content,cart-whatsapp,admin-orders}.test.ts`. لا Commit ولا Push. |
| ما لم يُتحقق منه فعلياً | حالات إدارة متقدمة لم تُختبر حياً بعد (مثل حذف منتج مرتبط بطلب/`has_orders`، وحذف/استبدال الصور)، إضافة `http://localhost:3000/auth/callback**` في لوحة Supabase (`additional_redirect_urls` حالياً `[]`) وتأكيد البريد الإلكتروني الفعلي، إدخال منتجات حقيقية وصورها، والتحقق الحي من مسارات السلة (إضافة/تحديث/إزالة/دمج) عبر المتصفح، واختبار `/account` بجلسة تسجيل دخول حقيقية بعد إصلاح `connection()` (تمت إعادة إنتاج الخطأ وإصلاحه عبر مسار اختبار مؤقت بجلسة وهمية ثم أُزيل؛ واختُبرت لوحة الإدارة حياً بحسب تأكيد صاحبة المشروع)، والمرحلة 4 من إعادة التصميم لم تُختبر ضد Supabase Production، والمرحلتان 2 و3 الجديدتان (واتساب وإدارة الطلبات) لم تُختبرا حياً ضد Production ولم تُطبَّق migration `20261226120000_admin_orders.sql` بعد |
| الاختبارات الآلية | `npm test` → **106/106** اختباراً ناجحاً (تشمل اختبارات إدارة الأقسام في `tests/admin-categories.test.ts`، وواجهة الكتالوج في `tests/catalog-ui.test.ts`، والرئيسية في `tests/home-ui.test.ts`، و`tests/phase1-content.test.ts` (5 اختبارات)، و`tests/cart-whatsapp.test.ts` (8 اختبارات)، و`tests/admin-orders.test.ts` (6 اختبارات)، وتحديث `tests/admin-security.test.ts` و`tests/migrations.test.ts` باختبار PGlite للمرحلة 3: الطلبات اليدوية والانتقالات الذرية وخصم/إرجاع المخزون مرة واحدة والحماية) |
| الاختبارات اليدوية | اختبار Supabase الحي (Phase 2.7 بعد `grants`): **42/42 ناجح**؛ آخر `npm run build` ناجح كان قبل المرحلة 3 (37 مساراً وفق تقرير التحقق السابق)؛ فحص HTML للصفحة الرئيسية كزائر عبر `next start` لم يُظهر رابط «إدارة المتجر» ولا `/admin/products`؛ **اختبار واجهة الكتالوج والرئيسية محلياً (2026-12-24):** بناء إنتاجي مع تعطيل متغيرات Supabase العامة (وضع المعاينة، دون أي اتصال بـSupabase أو Production)، فحص على عرض 390px وسطح المكتب: صفر تجاوز أفقي، 17/17 صورة محمّلة بنسبة 2:3 و`contain`، لا نصوص محظورة ولا تقييمات، لوحة التصفية والقائمة المنسدلة والرقائق وشريط الأقسام وحالة «براقع» الفارغة تعمل، وأقسام الرئيسية الخمسة وروابطها تعمل بلا أخطاء كونسول وبلا طلبات خارجية أو إلى Supabase؛ استعلام قراءة فقط سابق على Production في 2026-12-22: `categories=3`، `products=1`، `orders=0`، `order_items=0`، `wishlist_items=0`، `cart_items=0`؛ **لم يُشغَّل `npm run build` في المرحلة 3 عمداً** لوجود `.env.local` (تفادي أي اتصال بـProduction) |
| حالة البناء | آخر بناء ناجح كان قبل المرحلة 3: الصفحات العامة ◐ Partial Prerender (بسبب فتحة رابط الإدارة الديناميكية داخل Suspense في `RootLayout`) + `/account` + `/admin` و`/admin/products` و`/admin/products/new` و`/admin/products/[id]/edit` + `/admin/categories` و`/admin/categories/new` و`/admin/categories/[id]/edit` + صفحة المنتج الحقيقي `/products/product-ec33db5e` + مسارات المنتجات التجريبية المحلية + المسارات الديناميكية `/api/admin/products/[id]/images` و`/api/cart` و`/api/search` و`/auth/callback`؛ **37 مساراً**. لم يُعَد البناء بعد إضافة مسارات `/admin/orders` و`/admin/orders/new` و`/admin/orders/[id]` (لم يُشغَّل `build` عمداً لوجود `.env.local`) |

### جدول المراحل

| المرحلة | المخرجات | Commit |
| --- | --- | --- |
| 2.2 + 2.3 | 11 جدولاً + enums + triggers + RLS كامل | `f158272` |
| 2.4 | عملاء Supabase (browser/server/admin/catalog)، أنواع DB/domain، طبقة الكتالوج والبحث | `d106b8c` |
| Phase 3 | صفحات الأقسام على بيانات حقيقية/معاينة، صفحة المنتج، `/search` و`/api/search`، أقسام الرئيسية، `sitemap` | `5d2945d` |
| Phase 4 | تسجيل/دخول/استعادة/إعادة تعيين/حساب، Server Actions، `proxy.ts`، `/auth/callback` | `7099644` |
| Phase 5 | Buckets وسياسات Storage، تحقق الإيصالات، روابط موقعة، اختبارات Node | `dc009ea` |
| تصلب أمني | إصلاح C1–C3 وM2–M5/M7–M14: منع تزوير الإيصالات والرفع المباشر، `safeRedirectPath`، triggers الإجماليات/التدقيق، `search_path = ''`، خدمة رفع خادمية | `fix(security)` |
| Phase 6.1 | جداول `carts`/`cart_items` وحالة `returned` ومفاتيح idempotency ودوال `create_order_atomic`/`merge_guest_cart_atomic` وتصلب حماية طلب الزائر COD | `8137e74` + `c079d35` (مطبَّقة سحابياً) |
| Phase 6.2 | السلة الدائمة: تحقق/أنواع، استعلامات server-only، Server Actions، `GET /api/cart`، دمج بعد المصادقة، ربط الواجهة، اختبارات أمان وتكامل | `0a2ae30` |
| لوحة إدارة المنتجات | CRUD وبحث/تصفية ونشر/إخفاء وحذف آمن، رفع صور متعددة مع تحقق وضغط وترتيب/رئيسية/استبدال، حماية خادمية للأدمن عبر RLS، migration `sort_order`، اختبارات | `ecf1ff2` (وmigration مطبقة سحابياً) |
| رابط الإدارة + إصلاح `Date.now()` | رابط «إدارة المتجر» للأدمن عبر `getAdminContext()` في الهيدر والجوال والحساب، و`await connection()` في `getCurrentUser()` | `ce2eaea` |
| إعادة التسمية وقصر النطاق | «الصيني للعبايات» + إزالة التجميل والإكسسوارات من الواجهة والكود والبيانات التجريبية + تقييد الكتالوج والإدارة بـ`abayas` | `baafada` + `5f85b50` (2026-12-22) |
| المرحلة 1 — إعادة التصميم (أساس البيانات والإدارة) | `20261222100000_catalog_redesign_phase1.sql`، حقول المواصفات الاختيارية الخمسة + `categories.image_path` + بذر الأقسام الخمسة + فهرس البحث، تحديث الأنواع وZod وخدمات الكتالوج والإدارة و`ProductForm` وDemo والاختبارات | `b31b8b1` (migration محلية فقط، غير مطبقة سحابياً) |
| المرحلة 2 — إدارة الأقسام وتلميع واجهة الكتالوج (محلياً) | صفحات وإجراءات وخدمات CRUD للأقسام، إخفاء/إظهار دون حذف المنتجات، صور الأقسام في `category-images` عبر Server Actions فقط، حماية الجذر `abayas` من التعديل والإخفاء والصور، لا حذف للتصنيفات، ربط الكتالوج بالأقسام النشطة واستبعاد الجذر، وتلميع واجهة الفلاتر والبطاقات والأقسام والهوية العنابية، واستعادة اختبارات المرحلة 1 وتسوية واجهة الإدارة — **77/77** | `b31b8b1` (migration محلية فقط، غير مطبقة سحابياً) |
| المرحلة 4 — إعادة تصميم الصفحة الرئيسية (محلياً) | 16 صورة محلية في `public/images/abayas/`، `src/lib/home-content.ts`، `src/components/home/contact-cta.tsx`، تحديث مكونات الرئيسية وبطاقات المنتجات بإطارات 2:3 و`object-contain`، بيانات معاينة 13 منتجاً بدلاً من 4، واختبارات `tests/home-ui.test.ts` — **86/86** | `b31b8b1` |
| المرحلة 1 — تنظيف المحتوى وتوحيد المخزون ومنع Demo في Production (محلياً) | رقم واتساب مركزي `967774598155` في `STORE.whatsappUrl` وإزالة الهاتف/البريد الوهميين، تنظيف النصوص من وعود الدفع/الإيصال/الاستبدال غير المعتمدة، `isDemoFallbackAllowed()` يمنع Demo في Production، `isStockAvailable()` موحّد في `mapper.ts`/`demo-fallback.ts`/لوحة الشراء، و`tests/phase1-content.test.ts` (5 اختبارات) | غير مودَعة (محلي فقط) |
| المرحلة 2 — الطلب عبر واتساب (محلياً) | `src/lib/cart/whatsapp.ts` (بناء الرسالة والرابط والتحقق دون إنشاء طلب أو تعديل المخزون)، زر «متابعة الطلب عبر واتساب» في `cart-sheet.tsx`، و`tests/cart-whatsapp.test.ts` (8 اختبارات) | غير مودَعة (محلي فقط) |
| المرحلة 3 — إدارة الطلبات (محلياً) | migration `20261226120000_admin_orders.sql` (أعمدة المصدر/تتبع المخزون، حارس الكتابة، `create_manual_order_atomic` و`transition_order_status_atomic` المحميتان بـ`is_admin()`)، صفحات `/admin/orders` و`new` و`[id]` مع البحث والتصفية والطلب اليدوي وتفاصيل الطلب وتغيير الحالة، مصفوفة «بدون إلغاء بعد الشحن» و«بدون إعادة مخزون للمرتجع»، خصم ذري عند «قيد التجهيز» وإعادة مرة واحدة عند الإلغاء، و`tests/admin-orders.test.ts` (6 اختبارات) + اختبار PGlite — **106/106** | غير مودَعة (محلي فقط، migration غير مطبقة سحابياً) |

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

- **الملف:** `supabase/migrations/20261218230000_phase6_cart_orders.sql` (إضافية بالكامل وغير مدمرة — **طُبِّقت على Supabase Production** بعد تصلبها في `c079d35 fix(db): harden guest COD order update protection`، وتم التحقق من وجود الجداول والدوال).
- تصلب `orders_enforce_guest_cod_only`: دالة `security definer` تمنع تحويل طلب الزائر إلى غير `cod` أو تغيير طريقة الدفع بعد الإنشاء، مع السماح الوحيد بـ`ON DELETE SET NULL` عند حذف حساب العميل (بغياب صف `profiles` لـ`old.user_id`).
- إضافة `'returned'` إلى `public.order_status` وتوسعة `orders` بـ`idempotency_key` (فهرس فريد جزئي) و`guest_access_token_hash` (SHA-256).
- Trigger `orders_enforce_guest_cod_only` (`BEFORE INSERT OR UPDATE`) يمنع طلب الزائر بغير `cod` أو إرفاق رمز زائر بطلب مستخدم مسجّل، دون تعطيل `ON DELETE SET NULL` عند حذف حساب عميل سابق.
- جدولا `carts` (`carts_owner_xor`) و`cart_items` (بلا أسعار، `quantity` 1..99، فهرس فريد جزئي، وtrigger `validate_cart_item`) مع `revoke all` من `public, anon` وRLS كامل لـ`authenticated`.
- الدالتان الذريتان (`security definer`, `set search_path = ''`, متاحتان لـ**`service_role` فقط**):
  - `create_order_atomic`: تحقق كل عنصر خام قبل التجميع (يمنع الكميات السالبة والكسرية)، قفل استشاري بنطاق مخصص لـ`idempotency_key`، ترتيب حتمي للأقفال (`FOR UPDATE`) لمنع deadlock، شرط `stock_quantity >= quantity` في `UPDATE`، حساب `bigint` لمنع overflow، حساب السعر والشحن على الخادم، وتفريغ السلة بعد قفلها والتحقق من ملكيتها.
  - `merge_guest_cart_atomic`: أقفال استشارية بترتيب ثابت، دمج البنود بحد `least(qty, stock, 99)`، تخطي المنتجات غير المتاحة/النافدة دون إفشال تسجيل الدخول، وحذف سلة الزائر في نفس المعاملة.
- تحديث `src/types/database.ts` و`tests/migrations.test.ts` (**23/23 ناجحة** على PGlite آنذاك).

### Phase 6.2 — السلة الدائمة (Persistent Cart) — 2026-12-19 (ملتزمة في `0a2ae30`)

- **التحقق والأنواع:** `src/lib/cart/validation.ts` (توليد رمز زائر 32 بايت base64url، بصمة SHA-256، UUID، كميات 1..99، حصر بالمخزون/سقف السلة، إعدادات Cookie) و`src/lib/cart/types.ts` (أنواع اللقطة/البند/نتيجة الإجراء) و`tests/cart-validation.test.ts` (7/7).
- **الاستعلامات (`server-only`):** `src/lib/cart/queries.ts` — `CartActor` (مستخدم عبر RLS أو زائر عبر Admin Client ببصمة الرمز فقط)، تحميل المنتجات والمتغيرات وحساب الأسعار من القاعدة، تعليم غير المتاح/المخفي، حصر الكميات، معالجة سباق `23505`، وتغليف أخطاء موحّد بلا تسريب تفاصيل. يشمل `mergeGuestCartForUser` التي تستدعي `merge_guest_cart_atomic` بـ`userId` الموثوق فقط.
- **Cookie والدمج:** `src/lib/cart/cookies.ts` (`server-only`) يقرأ/يضبط/يحذف `GUEST_CART_COOKIE` (HttpOnly, SameSite=Lax, Secure في الإنتاج)؛ `src/lib/cart/merge.ts` (`server-only`) يدمج سلة الزائر بعد `signInWithPassword`/`signUp`/`exchangeCodeForSession` ثم يحذف Cookie، وفشل الدمج يُسجَّل ولا يُفشل المصادقة.
- **Server Actions:** `src/lib/cart/actions.ts` (`"use server"`) — `addCartItemAction` / `updateCartItemAction` / `removeCartItemAction` / `clearCartAction` تتحقق من المدخلات، تحدد الهوية (جلسة Supabase لها الأولوية)، تولّد رمز زائر عند أول إضافة، وتعيد `CartActionResult` مع `notice` عند حصر الكمية؛ لا تُصدَّر أي رموز أو أسرار.
- **Route Handler:** `src/app/api/cart/route.ts` — `GET` فقط، يستدعي `await connection()` ليبقى ديناميكياً مع Cache Components، يعيد `{ configured, cart }` مع `Cache-Control: private, no-store`، ولقطة فارغة/`configured: false` عند غياب Supabase.
- **الواجهة:** `src/components/cart/cart-provider.tsx` يجلب اللقطة من `GET /api/cart` ويستدعي Server Actions (مع حماية من التزامن وحالة `isPending`)، ويحتفظ بسلة المعاينة في الذاكرة عند غياب الإعداد؛ رُبطت `add-to-cart-button.tsx` و`cart-sheet.tsx` و`wishlist-sheet.tsx` بالحالة الجديدة (غير المتاح/الكمية المعدّلة/الإزالة).
- **الاختبارات (Phase 7):** `tests/cart-security.test.ts` (7 اختبارات ساكنة للأسرار/`server-only`/السياسات/الدمج/المسار) + اختبار تكامل PGlite في `tests/migrations.test.ts` يعزل RLS لسلات المستخدمين ويمنع كتابة الزائر ويكرر دمج `service_role`؛ الإجمالي **38/38 ناجحاً**، مع `format`/`lint`/`typecheck`/`build` ناجحة. **لم يُختبر التدفق حياً في المتصفح بعد.**

### لوحة إدارة المنتجات ورفع الصور — 2026-12-20 (ملتزمة في `ecf1ff2` → `feat(admin): add product management and image uploads`)

- **migration ترتيب الظهور:** `supabase/migrations/20261220120000_admin_product_sort_order.sql` تضيف `products.sort_order integer not null default 0` بقيد `products_sort_order_non_negative` (`>= 0`) وفهرس `products_sort_order_idx` على `(sort_order asc, created_at desc)`؛ **طُبِّقت على Supabase Production (`ncknmtdrbjoduxljlsii`) في 2026-12-20** بعد موافقة صريحة عبر `npx supabase db push --remote --yes` بعد `--dry-run` أظهر أنها الوحيدة المطلوبة، وتم التحقق من العمود (integer, NOT NULL, default 0) والفهرس والقيد ومن `migration list` (المحلي = البعيد `20261220120000`). أُضيف `sort_order: number` إلى `ProductRow` في `src/types/database.ts`. لا تغيير على RLS/GRANTs لأن سياسات `admin_all` تغطي العمود. الكتالوج العام (`src/lib/data/catalog.ts`) بقي دون تغيير عمداً؛ بعد التطبيق يمكن ربط ترتيبه بـ`sort_order` في خطوة لاحقة.
- **الخدمات الخادمية (`server-only`):** `src/lib/admin/auth.ts` (`getAdminContext` يتحقق من الجلسة ثم `profiles.role === "admin"`)، `src/lib/admin/cache.ts` (إبطال وسوم الكتالوج بـ`revalidateTag(tag, "max")` لـ`catalog`/`products`/`categories`/`featured`/`new-arrivals`/`product:<slug>` + `revalidatePath` للوحة)، `src/lib/admin/service.ts` (قراءة/إنشاء/تعديل/نشر/إخفاء/حذف آمن/رفع صور/ترتيبها/تعيين الرئيسية/حذفها)، و`src/lib/admin/actions.ts` (Server Actions). كل عملية تستدعي `getAdminContext` خادمياً، وتستخدم Supabase Server Client بجلسة الأدمن مع RLS — **لا `getSupabaseAdminClient` ولا `SUPABASE_SECRET_KEY`**.
- **الحذف الآمن:** `deleteAdminProduct` يفحص وجود `order_items` المرتبطة ويرفض الحذف برسالة `has_orders` حفاظاً على سجل الطلبات؛ وإلا يحذف المنتج (cascade للصور/المتغيرات/السلة) ثم يزيل ملفات Storage التي تُثبت ملكيتها للمسار عبر `isOwnedProductImagePath` مع تحذير إن فشل حذف بعض الملفات. حذف الصورة الرئيسية يرقّي أول صورة متبقية تلقائياً.
- **رفع الصور:** `src/lib/admin/image-validation.ts` (نقّي: كشف النوع من البايتات السحرية، حد 5 MB، JPEG/PNG/WebP، حد 12 صورة/منتج، توليد مسار `{productId}/{uuid}.{ext}`، والتحقق من الملكية)، `src/lib/admin/client-upload.ts` (تحقق عميل + ضغط/تحسين بالـCanvas مع الحفاظ على النسبة والجودة + رفع XHR مع تقدم)، و`src/app/api/admin/products/[id]/images/route.ts` (POST فقط، `server-only`، `await connection()`، يتحقق من الأدمن عبر `getAdminContext` **قبل** قراءة الملف ثم يفحص الحجم/النوع ويرفع عبر الخدمة). الرفع والتعديل والحذف عبر جلسة الأدمن وRLS؛ القراءة عامة. عند فشل حفظ صف الصورة بعد الرفع يُزال الكائن من Storage وتُستعاد الرئيسية السابقة.
- **النموذج والواجهة:** `src/app/admin/layout.tsx`، `src/app/admin/page.tsx` (تحويل إلى `/admin/products`)، `src/app/admin/products/page.tsx` (جدول سطح مكتب + بطاقات جوال، بحث بالاسم، تصفية بالتصنيف وحالة النشر، نشر/إخفاء/حذف)، `new/page.tsx` و`[id]/edit/page.tsx` (داخل `<Suspense>` مع `guardAdminPage` و`AdminAccessDenied`)، و`src/components/admin/*`: `ProductForm` (الحقول المطلوبة: الاسم، التصنيف، السعر، المخزون؛ اختياري: الرابط المختصر، الوصف المختصر/الكامل، السعر السابق، SKU، الشارة، ترتيب الظهور، حالة النشر، الإبراز؛ متحكم به مع تحقق عبر `parseProductWriteInput` وخريطة أخطاء عربية)، `ProductImageManager` (معاينات قبل الرفع، سحب/إفلات وإعادة ترتيب، اختيار رئيسية، حذف بتأكيد Dialog، استبدال)، `VariantEditor` (مقاسات/ألوان/SKU/فرق سعر/مخزون)، `FormField`، `ProductFilters`، `DeleteProductButton`، `ProductRowActions` والت skeletons.
- **الحماية:** `src/proxy.ts` يحمي `/account` و`/admin` بإعادة توجيه غير المسجّل إلى `/login?next=...` (مع بقاء فحص الدور خادمياً في الصفحات والخدمات). `src/app/admin/products/[id]/edit/page.tsx` يصدّر `export const instant = false` لتفادي خطأ Next 16 (`usePathname` في `CartProvider` الجذري على مسار ديناميكي) أثناء البناء.
- **الاختبارات:** `tests/admin-validation.test.ts` (9 اختبارات: تحقق المنتج/المتغيرات/الفلاتر/slug + الصور والبايتات السحرية والمسارات والملكية)، `tests/admin-security.test.ts` (5 اختبارات: `server-only`، فحص كل دوال الخدمة لـ`getAdminContext`، حظر الأسرار ووحدات الخادم في ملفات العميل، فحص مسار الرفع وترتيب التحقق قبل `formData()`، فحص فحص `order_items` والملكية، وmigration)، واختبار PGlite جديد في `tests/migrations.test.ts` يثبت RLS/Storage للزائر والمستخدم العادي والأدمن وقيد `sort_order`. الإجمالي **53/53 ناجحاً**؛ وأُعيد التحقق بعد التطبيق والـCommit (2026-12-20): `npm run typecheck` و`npm run lint` و`npm test` (**53/53**) ناجحة. **ثم أُبلغ عن نجاح الاختبار الحي للوحة الإدارة** (إضافة/تعديل/رفع صور/نشر/إخفاء) بحسب تأكيد صاحبة المشروع في 2026-12-22.

### رابط الوصول إلى لوحة الإدارة — 2026-12-21 (مُلتزَم في Commit هذه الدفعة)

- **سبب عدم ظهور الرابط:** لم يكن هناك أي رابط أو زر إلى `/admin/*` في الواجهة؛ `SiteHeader` كان يحتوي أيقونة «حسابي» فقط، و`MobileMenu` لا يضم روابط إدارة، وصفحة `/account` تعرض شارة الدور فقط دون زر. الحماية الخادمية كانت موجودة (`guardAdminPage` + `getAdminContext` + `proxy.ts`) لكن الوصول كان يتطلب كتابة `/admin/products` يدوياً.
- **حالة حساب المدير:** استعلام قراءة فقط على Supabase Production أظهر `auth_users=1` و`profiles=1` و`admins=1`؛ الملف الشخصي الوحيد «أحمد مطهر خالد» يحمل `role = 'admin'`، أي أن حساب المتجر الحالي يملك صلاحية الأدمن. لم تُنفَّذ أي SQL لتعديل الصلاحيات.
- **التنفيذ:**
  - `src/components/layout/admin-nav.tsx` (جديد، `server-only`): مكوّنان خادميان `AdminHeaderLink` و`AdminMobileMenuItem` يستدعيان `getAdminContext()` ويعيدان `null` إن لم يكن المستخدم أدمن، وإلا يعرضان رابطاً بعنوان «إدارة المتجر» إلى `/admin/products`.
  - `src/app/layout.tsx`: تمرير المكوّنين كفتحتين داخل `<Suspense fallback={null}>` إلى `SiteHeader`، فلا يظهر أي HTML للإدارة لغير الأدمن.
  - `src/components/layout/site-header.tsx`: عرض `adminLink` بجانب أيقونة الحساب على الشاشات الكبيرة (`lg:inline-flex`)، وتمرير `adminMobileItem` إلى `MobileMenu`.
  - `src/components/layout/mobile-menu.tsx`: عرض عنصر الإدارة داخل قائمة الجوال وإغلاق القائمة تلقائياً عند تغيّر المسار.
  - `src/app/account/page.tsx`: بطاقة «صلاحيات الإدارة» مع زر «إدارة المتجر» إلى `/admin/products` تظهر فقط عندما `role === "admin"` (الدور مقروء من `profiles` في الخادم).
- **الأمان:** إخفاء الرابط ليس حماية؛ بقيت `guardAdminPage()` على كل صفحات `/admin/*` و`getAdminContext()` في كل عملية خادمية و`proxy.ts` يحمي المسارات. لا تُمرَّر قيمة الدور إلى أي مكوّن عميل.
- **الاختبارات:** `tests/admin-nav.test.ts` (جديد، 3 اختبارات): تحقق أن الرابطين خادميان ويستدعيان `getAdminContext()` ويعيدان `null` لغير الأدمن ويشيران إلى `/admin/products`، وأن الفتحات تمر عبر `Suspense` دون كشف الدور للعميل، وأن بطاقة الحساب مشروطة بـ`role === "admin"` مع بقاء `guardAdminPage`.
- **التحقق:** `npm run format` و`npm run lint` و`npm run typecheck` و`npm test` (**58/58**) و`npm run build` (24 صفحة/مسار، مع بقاء `cacheComponents` و`partialPrefetching` مفعّلين) كلها ناجحة؛ وفحص HTML للصفحة الرئيسية كزائر عبر `next start` لم يُظهر «إدارة المتجر» أو `/admin/products`. أُبلغ عن نجاح الاختبار الحي للوحة الإدارة (وصول وإضافة/تعديل/رفع صور/نشر/إخفاء) بحسب تأكيد صاحبة المشروع في 2026-12-22.

### إصلاح خطأ `Date.now()` في `/account` مع Cache Components — 2026-12-21 (مُلتزَم في Commit هذه الدفعة)

- **الأعراض:** `Next.js encountered the unstable value Date.now() while prerendering` مع الإشارة إلى `src/app/account/page.tsx` السطر 179 (`<AccountContent />`)، وكذلك ظهر نفس الخطأ لمسار `/admin/products`.
- **السبب الفعلي:** لا يوجد استدعاء `Date.now()` أو `new Date()` بلا وسيط في `page.tsx`؛ `formatMemberSince` يستخدم `new Date(value)` بقيمة تاريخ من القاعدة (لا يقرأ الساعة). المصدر الحقيقي هو `getCurrentUser()` في `src/app/account/page.tsx:51` → `src/lib/supabase/server.ts:49` (`supabase.auth.getUser()`) → `@supabase/auth-js` (`GoTrueClient.js`، السطر 2538 في نسخة ESM/2541 في CJS) الذي يقارن `currentSession.expires_at * 1000 - Date.now()` عند قراءة الجلسة من cookies. مع `cacheComponents` و`partialPrefetching` تُنفَّذ هذه القراءة المتزامنة للساعة أثناء prerender/التحقق من التنقل فتُرفض. السطر 179 مجرد حد `<Suspense>` الذي ظهر فيه الخطأ. المسارات الإدارية تتأثر بالسبب نفسه عبر `getAdminContext()` → `getCurrentUser()`.
- **التعديل:** في `src/lib/supabase/server.ts` أُضيف `import { connection } from "next/server"` و`await connection()` في بداية `getCurrentUser()` قبل إنشاء عميل Supabase وقبل `auth.getUser()`، لأن صلاحية الجلسة مرتبطة بالطلب الحالي ويجب ألا تُقرأ أثناء prerender. لم يُستخدم `"use cache"` (القيمة يجب أن تكون حديثة لكل طلب)، ولم يُغيَّر `Suspense` أو `cacheComponents` أو `partialPrefetching`، وبقيت الصفحة Partial Prerender كما هي.
- **فحص الاستخدامات الأخرى:** `Date.now()` في `src/components/admin/product-form.tsx:75` و`src/lib/admin/client-upload.ts:149` داخل مكوّنات/وحدات عميل فقط؛ `new Date().toISOString()` في `src/lib/admin/service.ts:612,732` داخل Server Actions (طلب حقيقي). لا توجد استخدامات أخرى لـ`Date.now()`/`new Date()` في مكوّنات سيرفر، و`getCurrentUser()` هو المدخل الموحّد للمصادقة في صفحات الحساب والإدارة.
- **الاختبار:** `tests/session-request-time.test.ts` (اختباران): يتحقق أن `getCurrentUser` يستدعي `await connection()` قبل `getSupabaseServerClient()` و`supabase.auth.getUser()` ولا يستخدم `use cache`، وأن صفحة الحساب تُبقي `<AccountContent />` داخل `<Suspense>` بلا `use cache` ولا قراءة ساعة غير مستقرة.
- **التحقق:** أُعيد إنتاج الخطأ في `next dev` عبر مسار اختبار مؤقت (جلسة وهمية داخل cookie) ثم اختفى بعد إعادة `connection()` وأُزيل المسار المؤقت. `npm run format` و`npm run lint` و`npm run typecheck` و`npm test` (**55/55**) و`npm run build` (24 صفحة/مسار، `/account` و`/admin/*` ما زالت Partial Prerender ◐) كلها ناجحة. لم يُختبر `/account` بجلسة مستخدم حقيقية بعد.

### إعادة التسمية إلى «الصيني للعبايات» وقصر المتجر على العبايات — 2026-12-22 (دفعة 2026-12-22)

- **الفحص قبل التنفيذ:** Git على `main` عند `ce2eaea` والشجرة نظيفة. فحص قراءة فقط على Supabase Production (`ncknmtdrbjoduxljlsii`) أظهر `categories=3` (`abayas`، `cosmetics`، `accessories`)، `products=1` («عباية نصف القمر» داخل `abayas`، منشورة ونشطة)، `orders=0`، `order_items=0`، `wishlist_items=0`، `cart_items=0`، و`store_settings` صف واحد باسم `الأوائل`. لا توجد منتجات تجميل/إكسسوارات تحتاج أرشفة، ولم تُنفَّذ أي كتابة على Production.
- **الهوية:** تغيير الاسم إلى «الصيني للعبايات» في `src/lib/constants.ts` (`STORE`)، `Logo` (الحرف «ص»، التاقلاين «عبايات مختارة بعناية»)، Metadata/OG/Keywords، نصوص الصفحات والمكوّنات، `README.md`، `.env.example`، `docs/CACHING.md`، `docs/DATABASE.md`. أُبقي اسم مشروع Supabase `AbayaBeautyStore` ومعرّفه وإعداداته واسم كوكي سلة الزائر التقني `awael_guest_cart` دون تغيير.
- **قصر النطاق على العبايات:** `DepartmentSlug = "abayas"`، `ProductArtKey = "abaya" | "dress"` مع إزالة فروع الرسم الأخرى من `product-art.tsx`؛ `DEPARTMENTS` و`NAV_LINKS` و`FOOTER_LINKS` بلا مسارات تجميل/إكسسوارات؛ حذف `src/app/cosmetics` و`src/app/accessories` وإزالتهما من `sitemap.ts`؛ تحديث `mapper.ts` و`demo-fallback.ts` و`catalog.ts`؛ إبقاء 4 منتجات عبايات تجريبية في `src/data/demo/products.ts`؛ تقييد استعلامات الكتالوج العامة والإدارة برمجياً بقسم `abayas`؛ تحديث مكوّنات الرئيسية والبحث والفلاتر والسلة ولوحة الإدارة ونصوصها لإزالة التجميل/الإكسسوارات (مع إبقاء الهوية البصرية: فحمي + ذهبي + عاجي). `cacheComponents` و`partialPrefetching` لم يتغيرا.
- **الاختبارات:** `tests/store-identity.test.ts` (جديد، 3 اختبارات). لم تُعدَّل migrations سابقة، وبقي اختبار PGlite لتوقعات seed التصنيفات الثلاثة كما هو.
- **التحقق:** `npm run format` و`npm run lint` و`npm run typecheck` و`npm test` (**61/61**) و`npm run build` (**22 صفحة/مسار**؛ اختفى `/cosmetics` و`/accessories` وبقيت صفحة المنتج الحقيقي) كلها ناجحة. **وبعد موافقة صاحب المشروع («نفذ») نُفِّذ SQL الإنتاج عبر `db query --remote --yes`** (داخل معاملة، دون migration جديدة): `store_settings.store_name = 'الصيني للعبايات'` وبقي `currency = 'YER'`؛ `categories`: `cosmetics` و`accessories` أصبحا `is_active=false` مع بقاء سجليهما و`abayas` نشطاً؛ وتحقّق قراءة فقط بعد التنفيذ من القيم. لم يُنفَّذ push.

### المرحلة 1 والمرحلة 2 من إعادة التصميم — محلياً فقط (2026-12-22، بلا Commit/تطبيق سحابي)

- **المرحلة 1 (أساس البيانات والإدارة):** `supabase/migrations/20261222100000_catalog_redesign_phase1.sql` (محلية فقط، غير مطبقة على Production) تضيف حقول المواصفات الاختيارية الخمسة `model_number`/`fabric`/`cut`/`sleeve`/`tarha` مع قيود طول، و`categories.image_path`، وبذر الأقسام الخمسة `black-abayas`/`colored-abayas`/`girls-abayas`/`khimars`/`niqabs` تحت `abayas` بـ`on conflict do nothing`، وتحديث `products_search_trgm_idx`. الترحيلة غير مدمرة ولا تحذف/تعدّل/تنقل المنتج «عباية نصف القمر» ولا أي طلب أو تصنيف قائم.
- **التوافق قبل/بعد الترحيلة:** `src/lib/catalog/specs.ts` يوفّر `pickProductSpecs` و`isMissingColumnError`، وتستخدمه `mapper.ts` و`catalog.ts` و`service.ts` مع رجوع آمن إلى استعلامات الأعمدة الأساسية إذا لم تكن أعمدة المواصفات مطبقة بعد.
- **التحقق:** `src/lib/admin/validation.ts` أُعيد بناؤه بـ`Zod` (مع `.optional()` للحقول غير الموجودة) ويشمل حقول المواصفات و`parseCategoryWriteInput` و`CATEGORY_LIMITS`؛ `src/lib/admin/image-validation.ts` يضيف `CATEGORY_IMAGE_BUCKET = "category-images"` و`CATEGORY_IMAGE_MAX_BYTES` و`buildCategoryImageStoragePath`/`parseCategoryImageStoragePath`/`isOwnedCategoryImagePath`؛ `src/components/admin/product-form.tsx` يربط حقول المواصفات الخمسة.
- **المرحلة 2 (إدارة الأقسام):**
  - الخدمة في `src/lib/admin/service.ts`: `listAdminCategories`، `getAdminCategory`، `saveAdminCategory` (تحقق `parseCategoryWriteInput`، قسم `abayas` فقط، منع تكرار الـslug، إنشاء/تعديل)، `setAdminCategoryActive` (إخفاء/إظهار دون حذف المنتجات)، `uploadAdminCategoryImage` و`deleteAdminCategoryImage` (رفع/حذف داخل `category-images` مع التحقق من الملكية والمسار وتنظيف الصور القديمة). التصنيف الجذري `abayas` محمي من التعديل أو الإخفاء أو تغيير الصورة.
  - `src/lib/admin/actions.ts` يبدأ بـ`"use server"`: `saveCategoryAction`، `setCategoryActiveAction`، `uploadCategoryImageAction` (تستقبل `FormData` وتتحقق من الملف)، `deleteCategoryImageAction`.
  - الصفحات: `src/app/admin/categories/page.tsx` (قائمة الأقسام الفرعية فقط دون الجذر، حالة ظاهر/مخفي، إجراءات)، `new/page.tsx`، `[id]/edit/page.tsx`، ومكوّنات `category-form.tsx` (نموذج عربي كامل مع صورة القسم) و`category-row-actions.tsx` (تعديل/إخفاء/إظهار)، ورابط «الأقسام» في `src/app/admin/layout.tsx` مع إبقاء التنقل الحالي.
  - الكتالوج: `src/lib/data/catalog.ts` يستبعد الأقسام المخفية من المرشحات (`categories.is_active = true`) ويستبعد الجذر `abayas` من قائمة الأقسام الفرعية، ويفلتر صفحة القسم الفرعي بالأقسام النشطة فقط؛ `catalog-empty.tsx` يعرض اسم القسم عند الفراغ؛ `demo-fallback.ts` يحدّث أقسام المعاينة الخمسة.
  - **مسار API مستقل لصورة القسم لم يُنفَّذ بعد:** الرفع حالياً عبر Server Action `uploadCategoryImageAction` من نموذج القسم فقط (لا يوجد `src/app/api/admin/categories/[id]/image/route.ts`)؛ إن لزم رفع مباشر لاحقاً يُضاف مسار محمي على نمط مسار صور المنتجات.
- **التوثيق والاختبارات:** أُضيفت اختبارات CRUD/صلاحيات/إخفاء-إظهار/تصفية/استبعاد الجذر/حفظ المنتج/توافق الترحيلة في `tests/admin-categories.test.ts`، واختبارات `parseCategoryWriteInput` ومسارات صور الأقسام والمواصفات في `tests/admin-validation.test.ts`، وتحديث `tests/admin-security.test.ts` ليشمل الدوال الخادمية الـ15 والإجراءات الـ10 والصفحات الـ6. المجموع **72/72** آنذاك.

### استكمال المرحلة 2 وتلميع واجهة الكتالوج — 2026-12-24 (محلياً فقط)

- **حماية الجذر `abayas`:** `saveAdminCategory` يرفض أي `id` غير صالح كـ`not_found` ويمنع تعديل الجذر، و`setAdminCategoryActive`/`uploadAdminCategoryImage`/`deleteAdminCategoryImage` تمنع الإخفاء أو تغيير الصورة للجذر؛ صفحة القائمة تستبعد الجذر، ونموذج `category-form.tsx` يعطّل الحقول والأزرار عند `isRoot`. لا توجد دالة `deleteAdminCategory` ولا إجراء `deleteCategoryAction` (لا حذف للتصنيفات أصلاً).
- **صور الأقسام:** الرفع/الحذف عبر `uploadCategoryImageAction`/`deleteCategoryImageAction` فقط (قرار معتمد، بلا مسار API مستقل)، داخل bucket `category-images` وبتحقق خادمي كامل من الصورة والمسار والملكية، مع إزالة الصورة القديمة عند الاستبدال وإرجاع تحذير عند فشل التنظيف.
- **واجهة الكتالوج:** `catalog-filters.tsx` أعيد كتابته إلى زرّي «التصفية» (يفتح `Sheet` جانبياً) و«الأحدث» (قائمة منسدلة صغيرة)، مع رقائق فلاتر نشطة قابلة للإزالة تحافظ على بقية معايير URL، ونموذج بحث؛ `catalog-results.tsx` يربط القسم النشط والفلاتر وشريط `CategoryNav`. أُزيلت العبارات التسويقية المطوّلة من `constants.ts` وعناوين الصفحات وحالات الفراغ (رسالة فراغ مختصرة مع اسم القسم).
- **الأقسام في الواجهة:** `category-nav.tsx` يعرض الأقسام الفرعية النشطة فقط (دون الجذر `abayas`) بروابط `/abayas?category=<slug>` مع إبراز النشط عبر `aria-current="page"`؛ `getCatalogCategories` يستبعد المخفي والجذر، وفلترة المنتجات تتحقق من `categories.is_active = true`؛ `catalog-empty.tsx` يعرض حالة فراغ مختصرة لكل قسم؛ `demo-fallback.ts` يوزّع منتجات المعاينة على الأقسام الفرعية (`niqabs` بلا منتجات لاختبار الفراغ).
- **بطاقات المنتجات وصفحة المنتج:** بطاقة 4:5 داخل `media-frame` بخلفية عاجية `#f4efe6` و`object-fit: contain` دون قص أو إطار/ظل ثقيل؛ أُزيل `Rating` من البطاقة ولوحة الشراء، وأُخفيت شارات «الأكثر مبيعاً» لانعدام بيانات مبيعات حقيقية؛ CTA الشراء والتفاصيل تستخدم عنابي `burgundy`، وأُضيفت توكنات `burgundy` وفئتا `Button`/`Badge` العنابيتان؛ الصفحة الرئيسية لم تعد تعرض `Testimonials` (الملف القديم غير المستخدم بقي على القرص).
- **واجهة الجوال:** تصغير الشعار وأزرار الهيدر وإخفاء أيقونة «حسابي» على الشاشات الصغيرة أزال تجاوزاً أفقياً بقياس 390px.
- **التحقق:** `npm run lint` ناجح، `npm run typecheck` ناجح، `npm test` → **77/77** (منها 5 اختبارات جديدة في `tests/catalog-ui.test.ts`)، `npm run build` ناجح مع متغيرات Supabase العامة معطّلة (وضع المعاينة)، وفحص المتصفح على البناء الإنتاجي المحلي عند 390×844 و1280×900: صفر تجاوز أفقي، شبكة 2/4 أعمدة، بطاقة 4:5 عاجية، لوحة التصفية والقائمة المنسدلة والرقائق تعمل وتحدّث URL بالمعايير الصحيحة، `/abayas?category=niqabs` يعرض حالة الفراغ، `/abayas?category=black-abayas` و`khimars` يفلتران المنتجات، صفحة البحث تعمل، صفحة المنتج بلا تقييم/الأكثر مبيعاً وبزر عنابي (`rgb(94, 37, 50)`)، بلا أخطاء كونسول وبلا أي طلبات خارجية أو إلى Supabase. فحص الترميز exit 0 و`git diff --check` نظيف. لم يُنفَّذ Commit/Push ولا أي استعلام أو migration على Production.

### المرحلة 4 — إعادة تصميم الصفحة الرئيسية — 2026-12-24 (محلياً فقط)

- **الصور المحلية:** نُسخت **16 صورة فريدة** من `import-assets/abayas/` إلى `public/images/abayas/` بأسماء ASCII منظمة (`hero-abaya.webp`، `story-abaya.webp`، صور منتجات وأغلفة أقسام) دون تعديل الأصل أو حذف المكرر، وبقيت العلامات المائية/العناصر الجانبية كما هي بحسب تعليمات صاحب المشروع. الصور أصول معاينة محلية لم تُرفع إلى Supabase Storage، وما زال `import-assets/abayas/` غير متتبّع في Git.
- **المحتوى:** `src/lib/home-content.ts` (جديد) يحدد صور الهيرو/القصة ويبني `HOME_CATEGORIES` من الأقسام الفرعية الخمسة المعتمدة مع أغلفة محلية (ويُستخدم `ProductArt` مؤقتاً لقسمَي «عبايات ملونة» و«عبايات بناتي» لعدم توفر صور مطابقة). `src/components/home/contact-cta.tsx` (جديد) يستبدل نموذج النشرة التجريبي بدعوة واتساب وتصفح العبايات.
- **الواجهة:** أُعيد ترتيب `src/app/page.tsx` إلى `Hero → TrustStrip → Departments → NewArrivals → FeaturedProducts → BrandStory → Faq → ContactCta`، واستُبعدت `PromoDuo` و`NewsletterCta` و`Testimonials` من العرض مع بقاء ملفاتها القديمة على القرص. حُدّثت مكونات الرئيسية (`hero`, `hero-art`, `trust-strip`, `departments`, `new-arrivals`, `featured-products`, `brand-story`, `faq`) بالهوية العنابية/العاجية وإطارات 2:3 مع `object-contain`، وعُرضت الأقسام الخمسة بروابط `/abayas?category=<slug>`، ومُنع تكرار المنتجات بين «وصل حديثاً» و«قطع مختارة».
- **بطاقات المنتجات:** `src/components/product/product-card.tsx` و`product-grid.tsx` يدعمان `mediaAspect` (الافتراضي `4/5` للكتالوج مع دعم `2/3` للرئيسية) دون كسر منطق الكتالوج الحالي.
- **بيانات المعاينة:** أصبحت `src/data/demo/products.ts` تضم **13 منتجاً** بدلاً من 4 (11 عباية سوداء + خمار + خمار مع نقاب) بأسماء عربية وأسعار وصور محلية، وحُدّثت خريطة الأقسام الفرعية في `demo-fallback.ts` (`demo-001`…`demo-011` → `black-abayas`، `demo-012` → `khimars`، `demo-013` → `niqabs`) وربط صور تفاصيل المنتج بـ`imageUrl`.
- **التحقق (وفق تقرير التحقق السابق، دون إعادة تشغيل أثناء تحديث التوثيق):** `npm run lint` ناجح، `npm run typecheck` ناجح، **`npm test` → 86/86 اختباراً ناجحاً** عبر 15 ملف اختبار (منها `tests/home-ui.test.ts` الجديد بـ4 اختبارات وتحديث `tests/store-identity.test.ts`)، و`npm run build` ناجح (**37 مساراً**) مع تعطيل متغيرات Supabase العامة. فحص الترميز UTF-8/عدم وجود BOM (170 ملفاً) و`git diff --check` نظيفان. فحص المتصفح المحلي على البناء الإنتاجي عند 390×844 وسطح المكتب: 17/17 صورة محمّلة بنسبة 2:3 و`object-contain`، صفر تجاوز أفقي، صفر أخطاء كونسول، صفر طلبات خارجية أو إلى Supabase، وأُوقف خادم الاختبار على المنفذ 3001.
- **غير ملتزم (وقتها):** كل تغييرات المرحلة 4 (بما فيها `public/images/abayas/` و`src/lib/home-content.ts` و`src/components/home/contact-cta.tsx` و`tests/home-ui.test.ts`) كانت غير ملتزمة في Git فوق `5f85b50`، ولا تزال `import-assets/abayas/` غير متتبعة. **تحديث لاحق:** التُزمت المراحل 1 و2 و4 من إعادة التصميم في `b31b8b1`.
- **ما لم يُتحقق منه:** المرحلة 4 محلية للمعاينة فقط ولم تُختبر ضد Supabase Production، ولم تُرفع الصور المحلية إلى Storage، وقسمَا «عبايات ملونة» و«عبايات بناتي» يستخدمان رسماً خطياً مؤقتاً لعدم توفر صور مطابقة.

### المرحلة 1 — تنظيف المحتوى وتوحيد المخزون ومنع Demo في Production — 2026-12-26 (محلياً فقط)

- **واتساب والتواصل:** `src/lib/constants.ts` يعرّف `WHATSAPP_NUMBER = "967774598155"` و`STORE.whatsappUrl = "https://wa.me/967774598155"` كمصدر مركزي وحيد، وأُزيل `phone`/`email` الوهميان من `STORE`؛ الفوتر وقائمة الجوال والأسئلة الشائعة ودعوة التواصل تستخدم `STORE.whatsappUrl` دون تكرار الرابط.
- **تنظيف النصوص:** أُزيلت من الواجهة والثوابت وعود «التحويل البنكي/رفع الإيصال/الدفع عند الاستلام/الاستبدال خلال 3 أيام/الشحن الآمن/جميع المحافظات/استرداد القيمة» غير المعتمدة، واستُبدلت بعبارات «تأكيد الطلب عبر واتساب» و«الدفع والتوصيل بالاتفاق عبر واتساب» في الفوتر والأسئلة الشائعة ولوحة الشراء.
- **منع Demo في Production:** `src/lib/data/demo-mode.ts` (`isDemoFallbackAllowed`) يسمح ببيانات المعاينة في التطوير/الاختبار فقط ويمنعها في `production`؛ `src/lib/data/catalog.ts` يعيد قيماً فارغة بدلاً من Demo عند غياب إعداد Supabase في Production.
- **توحيد المخزون:** `src/lib/catalog/stock.ts` (`isStockAvailable`: رقم منتهٍ وموجب فقط) يُستخدم في `mapper.ts` و`demo-fallback.ts` (مخزون معاينة 5 بدلاً من `inStock: true` الثابت) ولوحة الشراء (`product.inStock === true && product.stockQuantity > 0`).
- **الاختبارات:** `tests/phase1-content.test.ts` (5 اختبارات) يغطي مركزية رقم واتساب، غياب بيانات التواصل الوهمية، النصوص المحظورة، منع Demo في Production، وقاعدة المخزون.

### المرحلة 2 — الطلب عبر واتساب — 2026-12-26 (محلياً فقط)

- **المنطق النقي:** `src/lib/cart/whatsapp.ts` يوفّر `buildWhatsAppOrderMessage` و`buildWhatsAppOrderUrl` و`openWhatsAppOrder` مع `WHATSAPP_ORDER_MAX_QUANTITY = 99`؛ يتحقق من السلة الفارغة والمنتجات غير المتاحة والكميات/الأسعار/الإجماليات غير الصالحة، ويبني رسالة عربية منظمة (المنتج، الخيار، الكمية، السعر، الإجمالي) ورابط `wa.me` مرمّزاً بالكامل. لا يتصل بالشبكة ولا ينشئ طلباً ولا يغيّر المخزون ولا يعدّل السلة.
- **الواجهة:** `src/components/layout/cart-sheet.tsx` يستبدل زر «إتمام الطلب» المعطّل بزر «متابعة الطلب عبر واتساب» يستدعي `openWhatsAppOrder` مع `STORE.whatsappUrl` ويفتح الرابط في تبويب جديد، ويعرض تنبيهاً يوضح أن فتح واتساب لا يرسل الطلب ولا يؤكده وأن العميلة ترسل الرسالة بنفسها.
- **الاختبارات:** `tests/cart-whatsapp.test.ts` (8 اختبارات) يغطي منتجاً واحداً ومتعدد المنتجات والخيارات الفارغة وترميز الرابط والسلة الفارغة والمنتج غير المتاح والبيانات غير الصالحة وعدم تعديل السلة/تأكيد الطلب.

### المرحلة 3 — إدارة الطلبات — 2026-12-26 (محلياً فقط)

- **Migration:** `supabase/migrations/20261226120000_admin_orders.sql` (محلية فقط، غير مطبقة على Production) تضيف `orders.order_source` (`online`/`manual`)، `stock_deducted`، `stock_restored_at` مع قيود وفهرس، وتُحدِّث `enforce_guest_cod_only()` للسماح بالطلب اليدوي بالتحويل البنكي مع إبقاء قيود طلب الزائر، وتضيف حارس `orders_guard_writes` الذي يمنع تعديل `id`/`order_number`/`placed_at`/`order_source`/تتبع المخزون أو تغيير الحالة خارج الإجراءات المعتمدة، وتضيف دالتين `security definer` محميتين بـ`public.is_admin()` ومتاحتين لـ`authenticated` فقط (لا `anon`):
  - `create_manual_order_atomic`: إنشاء طلب يدوي (`order_source='manual'`، `stock_deducted=false`، `stock_restored_at=null`) مع تحقق من المنتجات المنشورة/النشطة والمتغيرات والكميات، وحساب الأسعار والشحن والإجماليات في الخادم فقط، ودون خصم مخزون عند الإنشاء.
  - `transition_order_status_atomic`: قفل الطلب والتحقق من مصفوفة الحالات المعتمدة «بدون إلغاء بعد الشحن» (`pending → confirmed|cancelled`، `confirmed → processing|cancelled`، `processing → shipped|cancelled`، `shipped → delivered`، `delivered → returned`، و`cancelled`/`returned` نهائيتان)، وخصم المخزون ذرياً عند «قيد التجهيز» فقط إن لم يُخصم سابقاً مع منع الخصم الجزئي/المكرر، وإعادة المخزون مرة واحدة فقط عند إلغاء طلب `stock_deducted=true` و`stock_restored_at is null` ثم ضبط `stock_deducted=false` و`stock_restored_at=now()`؛ `returned` بلا أثر على المخزون وفق القرار المعتمد.
- **الأنواع والتحقق:** `src/types/database.ts` يضيف `OrderSourceDb` وأعمدة `OrderRow` وتوقيعات RPC؛ `src/lib/admin/types.ts` يضيف أنواع قائمة/تفاصيل/فلاتر/الطلب اليدوي؛ `src/lib/admin/validation.ts` يضيف `MANUAL_ORDER_LIMITS` و`sanitizeOrderSearchQuery` و`parseAdminOrderFilters` و`parseManualOrderInput`؛ `src/lib/admin/order-status.ts` يوفّر التسميات العربية ومصفوفة `ALLOWED_ORDER_TRANSITIONS` و`getNextOrderStatuses`/`isValidOrderStatusTransition`؛ `src/lib/utils.ts` يضيف `formatDateTime` بتوقيت اليمن.
- **الخدمة والإجراءات:** `src/lib/admin/orders.ts` (`server-only`) يوفّر `listAdminOrders` و`getAdminOrder` و`listManualOrderProductOptions` و`createAdminManualOrder` و`transitionAdminOrderStatus`، وكلها تتحقق عبر `getAdminContext()` وتستخدم جلسة الأدمن مع RLS دون `getSupabaseAdminClient`؛ `src/lib/admin/actions.ts` يضيف `createManualOrderAction` و`transitionOrderStatusAction`.
- **الواجهة:** `src/app/admin/orders/page.tsx` (بحث برقم الطلب/الاسم/الهاتف وتصفية بالحالة والمصدر، جدول سطح مكتب وبطاقات جوال)، `src/app/admin/orders/new/page.tsx` (نموذج الطلب اليدوي)، `src/app/admin/orders/[id]/page.tsx` (تفاصيل الطلب والبنود والأسعار وسجل الحالات وبيانات العميلة والشحن وتتبع المخزون وإجراءات الحالة)، والمكوّنات `manual-order-form.tsx` و`order-filters.tsx` و`order-badges.tsx` و`order-status-actions.tsx`، وإضافة `AdminOrdersSkeleton`/`AdminOrderDetailSkeleton`، ورابط «الطلبات» في `src/app/admin/layout.tsx`.
- **الاختبارات:** `tests/admin-orders.test.ts` (6 اختبارات: مصفوفة الحالات، تنظيف البحث/التصفية، تطبيع الطلب اليدوي وتجاهل الأسعار المرسلة، رفض المدخلات غير الصالحة، حماية الخدمة/الصفحات وعدم كشف الأسرار، وفحص الـmigration)، وتحديث `tests/admin-security.test.ts` و`tests/migrations.test.ts` باختبار PGlite شامل (رفض `anon` والمستخدم العادي، إنشاء الطلب اليدوي والأسعار الخادمية، رفض البنود غير الصالحة، الخصم الذري ومنع التكرار، التراجع الكامل عند نقص المخزون، إعادة المخزون مرة واحدة، سلوك طلب المتجر، الحالات النهائية، وحارس الكتابة).

### ملفات أساسية إضافية

| المسار | الدور |
| --- | --- |
| `docs/DATABASE.md` | تصميم الجداول والعلاقات وRLS وStorage وخطوات الإعداد اليدوي |
| `docs/CACHING.md` | قواعد الكاش والحالة الحالية بعد ربط الكتالوج والمصادقة |
| `src/lib/data/catalog.ts` | استعلامات الكتالوج المخزَّنة مؤقتاً + بديل المعاينة |
| `src/lib/supabase/catalog.ts` | عميل anon بلا cookies للكتالوج القابل للتخزين |
| `src/lib/supabase/admin.ts` | عميل service role (server-only) — يُستخدم الآن لسلة الزائر ودمجها خادمياً فقط |
| `src/lib/cart/*` | `validation.ts` (تحقق/رمز/بصمة)، `types.ts`، `queries.ts` و`cookies.ts` و`merge.ts` (`server-only`)، `actions.ts` (Server Actions) |
| `src/app/api/cart/route.ts` | `GET /api/cart` — قراءة لقطة السلة الحالية بلا تخزين |
| `src/lib/admin/*` | `auth.ts` (بوابة دور الأدمن)، `cache.ts` (إبطال الكاش)، `service.ts` (عمليات المنتجات والأقسام والصور)، `orders.ts` (قراءة/إنشاء الطلبات اليدوية وانتقالات الحالة عبر RPC)، `order-status.ts` (مصفوفة الحالات)، `actions.ts` (Server Actions)، `validation.ts` و`image-validation.ts` (وحدات نقية)، `client-upload.ts` (عميل)، `types.ts` |
| `src/app/admin/*` · `src/components/admin/*` · `src/app/api/admin/*` | صفحات لوحة إدارة المنتجات والأقسام والطلبات (`/admin/orders`، `new`، `[id]`) ومكوناتها وRoute Handler رفع الصور |
| `src/lib/cart/whatsapp.ts` | بناء رسالة طلب واتساب ورابطها والتحقق من السلة (دوال نقية بلا شبكة أو تعديل للسلة/المخزون) |
| `src/lib/catalog/stock.ts` · `src/lib/data/demo-mode.ts` | قاعدة التوفر الموحّدة `isStockAvailable()`، وسياسة السماح ببيانات المعاينة في التطوير/الاختبار فقط |
| `src/lib/auth/actions.ts` | Server Actions للمصادقة وتعديل الملف الشخصي |
| `src/proxy.ts` | تحديث الجلسة وحماية `/account` و`/admin` |
| `src/lib/storage/*` · `tests/*` | تحقق الإيصالات والرابط الموقّع والاختبارات |

---

## 4. الخطوة التالية

> **قرار نموذج البيع المعتمد (2026-12-26):** **الاستمرار عبر واتساب فقط**، و**تأجيل Checkout الإلكتروني والدفع الإلكتروني إلى المستقبل — خارج النطاق الحالي**. لا تبدأ Checkout أو الدفع أو رفع الإيصالات أو الإشعارات أو تتبع الطلب أو المفضلة الدائمة. **المرحلة التالية المعتمدة هي المرحلة 4 — استكمال جاهزية المتجر والاختبارات المحلية والتكامل** (ثم المرحلة 5: بيانات المنتجات الحقيقية والصور والأسعار، ثم المرحلة 6: الاختبار النهائي والإطلاق)؛ التفاصيل الكاملة في `PROJECT_ROADMAP.md` — لا تبدأ المرحلة 4 قبل موافقة صاحب المشروع.

**حالة المراحل 1–3 (لم تتغير):** **لوحة إدارة المنتجات ملتزَمة في `ecf1ff2` وmigration `sort_order` مطبقة على Production، واختُبرت حياً بنجاح (إضافة/تعديل/رفع صور/نشر/إخفاء) بحسب تأكيد صاحبة المشروع.** المراحل 1 و2 و4 من إعادة تصميم الكتالوج/الرئيسية ملتزمة في `b31b8b1`. المتبقي الفوري ضمن المرحلة 4: مراجعة واعتماد Commit دفعات المرحلة 1 (تنظيف المحتوى وتوحيد المخزون) والمرحلة 2 (الطلب عبر واتساب) والمرحلة 3 (إدارة الطلبات) المحلية غير الملتزمة فوق `b31b8b1` ودفعها إلى `origin`، ثم عند الموافقة تشغيل `npm run build` في بيئة آمنة، وتحديث `docs/DATABASE.md` و`docs/CACHING.md`، وتطبيق migration `20261222100000_catalog_redesign_phase1.sql` وmigration `20261226120000_admin_orders.sql` على Production (بعد `--dry-run`)، وضبط Redirect URLs واختبار السلة الحية وإدارة الطلبات حياً وبقية الحالات المتقدمة (حذف مرتبط بالطلبات/حذف واستبدال الصور).

### حالة الربط الحالية (منجزة) وما يتبقى

- **منجز:** `.env.local` موجود ومستثنى من Git؛ `npx supabase link` تم للمشروع `ncknmtdrbjoduxljlsii`؛ **الترحيلات الستة** (`schema`, `rls`, `storage`, `grants`, `phase6_cart_orders`, `admin_product_sort_order`) مطبقة على Production ومسجلة (تحقق `migration list` في 2026-12-20)، ومُتحقق من `carts`/`cart_items`/الدوال ومن العمود `products.sort_order` وفهرسه `products_sort_order_idx`. توجد ترحيلتان محليتان إضافيتان غير مطبقتين على Production: `20261222100000_catalog_redesign_phase1.sql` و`20261226120000_admin_orders.sql`. **لا تُطبَّق أي migration جديدة (`db push`) إلا بعد موافقة صاحب المشروع.**
- **متبقٍ فوراً (إعداد المصادقة):** ضبط Authentication → URL Configuration: Site URL، وRedirect URLs مثل `http://localhost:3000/auth/callback**` و`https://<النطاق>/auth/callback**` لتغطية `?next=...`. **حساب الأدمن الحالي مؤكد:** استعلام قراءة فقط على Production أظهر حساباً واحداً (`auth_users=1`) وملفاً شخصياً واحداً (`profiles=1`) بدور `admin` («أحمد مطهر خالد»)، فلا حاجة إلى ترقية جديدة حالياً. لأي حساب مستقبلي تُستخدم الترقية اليدوية في SQL Editor بعد إعادة تشغيل مخزون المخطط (schema cache) إن لزم:
  ```sql
  update public.profiles set role = 'admin' where id = '<AUTH_USER_ID>' returning id, role;
  ```
  (دور المستخدم العادي يُرفض خادمياً في `getAdminContext` وRLS؛ لا يكفي إخفاء الأزرار.)
- **متبقٍ للاختبار الحي:** اختبار حالات الإدارة المتقدمة (حذف منتج مرتبط بطلب يجب أن يُرفض بـ`has_orders`، حذف/استبدال الصور) إن لم تكن جُرّبت ضمن الجلسة الحية، ثم اختبار السلة كزائر وبعد تسجيل الدخول. **قاعدة البيانات:** نُفِّذ في 2026-12-22 تحديث `store_settings.store_name = 'الصيني للعبايات'` وإخفاء التصنيفين `cosmetics`/`accessories` عبر `is_active=false` (دون حذف أي صف/جدول/عمود/طلب، ودون migration جديدة). **لا تُطبَّق أي migration جديدة (`db push`) إلا بعد موافقة صاحب المشروع.**
- **متبقٍ قبل النشر:** إدخال تصنيفات فرعية ومنتجات عبايات حقيقية ورفع صورها إلى buckets؛ لا تُحذف بيانات المعاينة من الكود قبل التحقق من الربط الحقيقي.
- **التحقق الآلي الموصى به بعد أي تعديل:** `npm run format` ثم `npm run lint` ثم `npm run typecheck` ثم `npm test` ثم `npm run build`.

### ما هو غير مختبر بعد (يجب ذكره في أي تقرير)

- **لوحة إدارة المنتجات:** أُبلغ عن نجاح الاختبار الحي (وصول لوحة الإدارة، إضافة/تعديل/رفع صور/نشر/إخفاء) بحسب تأكيد صاحبة المشروع في 2026-12-22؛ تبقى حالات متقدمة مثل حذف منتج مرتبط بطلب (`has_orders`) وحذف/استبدال الصور ضمن الاختبارات الآلية ما لم تُجرَّب حياً، والاختبار الحي للوحة أُجري بحساب المدير المؤكد.
- **المرحلة 2 وإدارة الأقسام:** واجهة الكتالوج اختُبرت محلياً على بناء إنتاجي في وضع المعاينة فقط (بلا اتصال بـSupabase)؛ لم تُختبر إدارة الأقسام حياً ضد Production بعد تطبيق migration المرحلة 1 (CRUD/إخفاء/إظهار/رفع صورة/حذفها على Storage الحقيقي)، ولم تُطبَّق الترحيلة الجديدة بعد.
- **المرحلة 4 من إعادة التصميم (الصفحة الرئيسية):** اختُبرت محلياً على البناء الإنتاجي في وضع المعاينة فقط؛ لم تُختبر ضد Supabase Production، وصور `public/images/abayas/` أصول معاينة محلية غير مرفوعة إلى Storage، وقسمَا «عبايات ملونة» و«عبايات بناتي» يستخدمان رسماً خطياً مؤقتاً لعدم توفر صور مطابقة، وتبقى العلامات المائية/العناصر الجانبية في الصور كما هي دون معالجة.
- **المرحلة 1 الجديدة (تنظيف المحتوى وتوحيد المخزون):** مغطاة باختبارات وحدة/ساكنة (`tests/phase1-content.test.ts`)؛ لم تُختبر حياً ضد Production بعد.
- **المرحلة 2 (الطلب عبر واتساب):** منطق الرسالة/الرابط مغطى باختبارات وحدة (`tests/cart-whatsapp.test.ts`)؛ فتح واتساب الفعلي من المتصفح ووصول الرسالة إلى الرقم المعتمد لم يُختبرا حياً بعد.
- **المرحلة 3 (إدارة الطلبات):** مغطاة باختبارات وحدة/ساكنة وPGlite (`tests/admin-orders.test.ts` و`tests/migrations.test.ts`)؛ لم تُطبَّق migration `20261226120000_admin_orders.sql` على Production ولم تُختبر صفحات `/admin/orders` حياً ضد Supabase Production، ولم يُشغَّل `npm run build` بعد إضافتها.
- التدفق الحي الكامل لـPhase 6.2 في المتصفح ضد Supabase Production (إضافة/تحديث/إزالة/تفريغ السلة، Cookie الزائر عبر إعادة التحميل، الدمج بعد الدخول/التسجيل/تأكيد البريد) — المختبر حالياً هو الاختبارات الساكنة/الوحدية وتكامل PGlite والبناء فقط.
- تسجيل حساب/تأكيد بريد فعلي بعد إضافة Redirect URL (الدخول/الخروج/الاستعادة سبق اختبارها حياً في Phase 2.7).
- استعلامات وفلاتر الكتالوج على بيانات حقيقية (حالياً جدول `products` فارغ وبيانات المعاينة هي المعروضة).
- إنشاء الطلبات/`create_order_atomic` حياً ورفع إيصالات فعلياً ورابط موقّع من المتصفح.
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
11. نموذج البيع المعتمد **واتساب فقط**: Checkout الإلكتروني/إنشاء الطلبات من المتجر/الدفع/الإشعارات **مؤجلة — خارج النطاق الحالي** ولا تُبدأ؛ ولا تحذف بيانات المعاينة حتى يُتحقق من الربط الحقيقي.
12. إنشاء الطلبات وبنودها عبر الخادم الموثوق فقط؛ مجاميع الطلب تُحسب في الخادم، و`order_items` يحفظ نسخة الاسم والسعر والكمية، والإيصالات خاصة دائماً؛ لا كتابة مباشرة للعميل على الطلبات أو الإيصالات، ولا حذف فعلي لسجل التدقيق.

---

## 6. بيئة التشغيل والمراجع السريعة

### خريطة الملفات

| المسار | المحتوى |
| --- | --- |
| `src/app/` | الرئيسية، `/abayas`، `products/[slug]`، `search`، `login`، `register`، `forgot-password`، `reset-password`، `account`، `admin` (منتجات، أقسام، **طلبات: `/admin/orders`، `new`، `[id]`**)، `auth/callback`، `api/search`، `api/cart`، `api/admin/products/[id]/images`، `layout.tsx`، `globals.css`، `robots.ts`، `sitemap.ts` (أُزيل `/cosmetics` و`/accessories`) |
| `src/components/home/` | أقسام الصفحة الرئيسية (بعضها يقرأ بيانات الكتالوج الآن) — محتواها مقتصر على العبايات؛ تشمل `contact-cta.tsx` الجديد، وصور الهيرو/القصة عبر `home-content.ts` |
| `src/components/product/` | بطاقة المنتج، الرسم الخطي (`abaya`/`dress` فقط)، شبكة المنتجات، أزرار السلة/المفضلة، معرض الصور، لوحة الشراء |
| `src/components/catalog/` | `category-page`، `category-hero`، `category-nav`، `catalog-results`، `catalog-filters`، `catalog-empty`، `search-dialog` |
| `src/components/auth/` | بطاقات ونماذج الدخول/التسجيل/الاستعادة/الملف الشخصي |
| `src/components/layout/` | الهيدر (مع رابط الحساب)، الفوتر، الشريط الإعلاني، القوائم والأدراج؛ `admin-nav.tsx` يعرض رابطي «إدارة المتجر» للأدمن فقط عبر `getAdminContext()` |
| `src/components/cart/` · `wishlist/` | مزوّد السلة الدائم (API + Server Actions + معاينة محلية) ومزوّد المفضلة بالذاكرة |
| `src/components/ui/` | مكوّنات أساسية (زر، شارة، إدخال، حوار، درج، أكورديون، ترويسة قسم) |
| `src/data/demo/` | 13 منتج معاينة للعبايات (صور محلية في `public/images/abayas/`) — **محظور استيرادها خارج `src/lib/data/demo-fallback.ts`** |
| `src/lib/` | `env.ts`، `env.server.ts`، `catalog/*` (منها `stock.ts`)، `data/*` (منها `demo-mode.ts`)، `supabase/*`، `auth/*`، `cart/*` (منها `whatsapp.ts`)، `admin/*` (منها `orders.ts` و`order-status.ts`)، `storage/*`، `constants.ts`، `site.ts`، `utils.ts` |
| `src/types/` | `domain.ts`، `database.ts` (يشمل `sort_order`)، `server-only.d.ts` |
| `supabase/migrations/` | `20261215120000_schema.sql`، `20261215121000_rls.sql`، `20261215122000_storage.sql`، `20261218183000_grants.sql`، `20261218230000_phase6_cart_orders.sql`، `20261220120000_admin_product_sort_order.sql` (الستة مطبقة على السحابة) + `20261222100000_catalog_redesign_phase1.sql` و`20261226120000_admin_orders.sql` (محليتان فقط غير مطبقتين) |
| `supabase/config.jsonc` · `.gitignore` · `README.md` | إعداد CLI المحلي المُنشأ عبر `supabase init`؛ `.temp/` و`.branches/` و`.env.local` مستثناة من Git |
| `tests/` | اختبارات Node: تحقق السلة (`cart-validation`)، أمان السلة (`cart-security`)، **الطلب عبر واتساب (`cart-whatsapp`)**، **تنظيف المحتوى وتوحيد المخزون (`phase1-content`)**، تحقق لوحة الإدارة (`admin-validation`)، أمان لوحة الإدارة (`admin-security`)، **إدارة الطلبات (`admin-orders`)**، إدارة الأقسام والمرحلة 2 (`admin-categories`)، واجهة الكتالوج والبطاقات وحماية الجذر (`catalog-ui`)، نظام التصميم (`design-system`)، واجهة الصفحة الرئيسية (`home-ui`)، رابط لوحة الإدارة (`admin-nav`)، هوية «الصيني للعبايات» وقصر النطاق (`store-identity`)، الإيصالات، تحقق Auth، طلب الجلسة (`session-request-time`)، migrations/RLS/الدمج/RLS الإدارية/طلبات المرحلة 3 على PGlite، حدود الأمان |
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

- migration لوحة الإدارة `20261220120000_admin_product_sort_order.sql` **مطبقة على Supabase Production** (عمود `sort_order` + فهرس `products_sort_order_idx` + قيد `products_sort_order_non_negative`)، لكن الكتالوج العام (`src/lib/data/catalog.ts`) ما زال لا يعتمد `sort_order` في الترتيب (خطوة لاحقة اختيارية). اختبارات PGlite تستخدم shim لـ`auth`/`storage` والأدوار (Docker غير مثبت).
- بيانات التواصل في `src/lib/constants.ts`: رقم واتساب التاجر المعتمد `967774598155` مركزي عبر `STORE.whatsappUrl`، وأُزيل الهاتف/البريد الوهميان؛ العنوان وساعات العمل ما زالا نصين تعريفيين (`صنعاء` و`السبت – الخميس · 9 صباحاً – 9 مساءً`) لم يُؤكَّد حياً.
- المفضلة ما زالت تُفقد عند إعادة التحميل وغير مرتبطة بحساب المستخدم؛ السلة أصبحت دائمة (مع بقاء المعاينة بالذاكرة دون إعداد Supabase).
- **إدارة الأقسام (المرحلة 2):** مغطاة باختبارات وحدة/ساكنة واختبار PGlite والبناء واختبار واجهة الكتالوج محلياً في وضع المعاينة؛ لم تُختبر إدارة الأقسام حياً في المتصفح ضد Supabase Production بعد تطبيق الترحيلة المحلية (CRUD قسم/إخفاء/إظهار/رفع صورة/حذفها). **قرار معتمد:** الرفع/الحذف عبر Server Actions فقط ولا يوجد مسار API مستقل لصورة القسم.
- **قاعدة البيانات (منفَّذ 2026-12-22):** بعد موافقة صاحب المشروع حُدِّث `store_settings.store_name` إلى «الصيني للعبايات»، وأُخفي التصنيفان `cosmetics`/`accessories` بـ`is_active=false` مع بقاء السجلين (الاستعلامات مقيّدة أصلاً بـ`abayas`)، دون حذف أي صف أو جدول أو عمود أو طلب، ودون migration جديدة.
- `README.md` و`docs/CACHING.md` و`docs/DATABASE.md` حُدِّثت للاسم الجديد وقصر النطاق.
- **الاسم القديم:** لم يبقَ أي ظهور له في `src/` أو بيانات المعاينة أو قاعدة البيانات؛ يظهر فقط في تاريخ `PROJECT_CHANGELOG.md`/`HANDOFF.md`. اسم كوكي سلة الزائر التقني `awael_guest_cart` أُبقي كما هو لتفادي كسر جلسات الزوار.
- يوجد Remote على Git (`origin`) لكن أحدث الدفعات لم تُدفع (Push)، و`embla-carousel-react` وأصول Next الافتراضية غير مستخدمة.
- لوحة إدارة المنتجات أُبلغ عن نجاح اختبارها الحي (إضافة/تعديل/رفع صور/نشر/إخفاء) بحسب تأكيد صاحبة المشروع في 2026-12-22؛ **Checkout الإلكتروني والدفع/رفع الإيصالات/التتبع/الإشعارات مؤجلة — خارج النطاق الحالي** بقرار معتمد (2026-12-26)، ولا توجد لها واجهات بعد.
- **إدارة الطلبات (المرحلة 3):** منفذة محلياً فوق `b31b8b1` مع migration `20261226120000_admin_orders.sql` غير المطبقة على Production؛ لم تُختبر الصفحات حياً بعد، و`npm run build` لم يُعَد بعد إضافتها. رابط «الطلبات» في `src/app/admin/layout.tsx` أُضيف دون تمييز تلقائي للرابط النشط (تمييز «المنتجات» ما زال ثابتاً في التخطيط).

---

## 7. تعليمات استئناف العمل

1. اقرأ `HANDOFF.md` (هذا الملف) أولاً.
2. اقرأ `PROJECT_CHANGELOG.md` لمعرفة تاريخ التعديلات والقرارات والأسباب، و`docs/CACHING.md` و`docs/DATABASE.md` قبل أي عمل على البيانات أو التخزين.
3. افحص الحالة الفعلية: `git log --oneline -8`، `git status --short`، ثم الملفات التي ستعمل عليها.
4. لا تطلب من صاحب المشروع إعادة شرح ما هو موثّق هنا؛ اطلب فقط القرارات غير المحسومة (مثل اعتماد Commit المراحل 1–3 وبدء المرحلة 4، وبيانات الاتصال والعنوان وساعات العمل، وسياسة الشحن، والبيانات والصور الحقيقية، والاستضافة والنطاق — راجع `PROJECT_ROADMAP.md` القسم 8).
5. **الخطوة التالية الفورية (المرحلة 4 — استكمال جاهزية المتجر والاختبارات المحلية والتكامل):** مراجعة واعتماد Commit تغييرات المرحلة 1 (تنظيف المحتوى وتوحيد المخزون) والمرحلة 2 (الطلب عبر واتساب) والمرحلة 3 (إدارة الطلبات) المنفذة محلياً فوق `b31b8b1` ودفعها إلى `origin`، ثم عند الموافقة: تشغيل `npm run build` في بيئة آمنة، تحديث `docs/DATABASE.md` و`docs/CACHING.md`، تطبيق الـmigrations على Production بعد `--dry-run` (`20261222100000_catalog_redesign_phase1.sql` و`20261226120000_admin_orders.sql` محليتان فقط غير مطبقتين)، ضبط Redirect URLs واختبار السلة الحية وإدارة الطلبات حياً وبقية حالات الإدارة المتقدمة (راجع القسم 4). ثم المرحلة 5 (بيانات المنتجات الحقيقية والصور والأسعار) فالمرحلة 6 (الاختبار النهائي والإطلاق). **Checkout الإلكتروني والدفع الإلكتروني مؤجلان — خارج النطاق الحالي** ولا تبدأهما. لا تبدأ المرحلة 4 قبل موافقة صاحب المشروع.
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
