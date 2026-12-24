# PROJECT_CHANGELOG — الصيني للعبايات (مشروع Supabase: AbayaBeautyStore)

> هذا الملف هو المرجع الأساسي لتوثيق كل تعديل يُجرى على المشروع من الآن.
> يُقرأ قبل بدء أي مهمة جديدة، ويُحدَّث **قبل** إعلان اكتمال المهمة.
> لا يُسجَّل فيه إلا ما نُفِّذ فعلاً، ولا تُسجَّل أي اختبارات لم تُشغَّل.

**آخر تحديث:** 2026-12-24 (المرحلتان 1 و2 وتلميع واجهة الكتالوج والمرحلة 4 من خطة إعادة تصميم متجر «الصيني للعبايات» — الصفحة الرئيسية — محلياً فقط، بدون Commit أو تطبيق سحابي)
**الفرع:** `main`
**آخر Commit مودَع:** `5f85b50 docs: record SQL rename and category hide applied to production`
**إيداع برمجي سابق:** `baafada feat: rename store to Al-Sini Abayas and focus catalog on abayas`
**حالة Migration الجديدة:** `20261222100000_catalog_redesign_phase1.sql` **محلية فقط ومختبرة على PGlite** — لم تُطبَّق على Supabase Production (`ncknmtdrbjoduxljlsii`)، ولم يُنقل المنتج الحالي «عباية نصف القمر».
**حالة المرحلة 2 (إدارة الأقسام وتلميع الكتالوج):** **منجزة محلياً وغير ملتزمة** — الخدمات والإجراءات والصفحات وصور الأقسام عبر Server Actions فقط وحماية الجذر `abayas` واستبعاد الأقسام المخفية، وتلميع واجهة الكتالوج (لوحة التصفية وقائمة الترتيب والرقائق وشريط الأقسام وبطاقات 4:5 بلا تقييمات/مبيعات وهمية وهوية عنابية)؛ **`npm test` → 77/77** و`lint`/`typecheck`/`build` ناجحة، واختُبرت الواجهة محلياً في وضع المعاينة على 390px و1280px دون اتصال بـSupabase؛ لم تُختبر إدارة الأقسام حياً ضد Production.
**حالة المرحلة 4 (إعادة تصميم الصفحة الرئيسية):** **منجزة محلياً وغير ملتزمة** — 16 صورة محلية في `public/images/abayas/`، و`src/lib/home-content.ts` و`src/components/home/contact-cta.tsx`، وتحديث مكونات الرئيسية وبطاقات المنتجات بإطارات 2:3 و`object-contain`، وزيادة بيانات المعاينة إلى 13 منتجاً بدلاً من 4؛ **`npm test` → 86/86** و`lint`/`typecheck`/`build` ناجحة (37 مساراً) وفق تقرير التحقق المحلي السابق؛ لم تُختبر ضد Supabase Production.

---

## أ. معلومات المشروع

| البند | القيمة |
| --- | --- |
| اسم المشروع | AbayaBeautyStore |
| الاسم التجاري | الصيني للعبايات (مشروع Supabase: `AbayaBeautyStore`) |
| نوع المشروع | متجر إلكتروني عربي (RTL) — مالك واحد |
| نطاق البيع | العبايات فقط (أُزيل قسمَا مستحضرات التجميل والإكسسوارات من الواجهة والكود والبيانات التجريبية) |
| العملة | الريال اليمني (YER) — مبالغ صحيحة بدون كسور |
| حالة المنتجات | متصلة بـSupabase السحابي؛ فحص Production (قراءة فقط، 2026-12-22): `categories=3` (منها `abayas` إضافة إلى تصنيفين قديمين غير مستخدمين)، `products=1` («عباية نصف القمر» في `abayas`، منشورة ونشطة)، `orders=0`؛ الكود والاستعلامات العامة والإدارة مقيّدة برمجياً بقسم `abayas`؛ لوحة إدارة المنتجات ورفع الصور ملتزمة في `ecf1ff2` ورابط «إدارة المتجر» يظهر للأدمن فقط |
| حالة السلة والمفضلة والبحث | السلة دائمة (Phase 6.2) للمستخدم عبر RLS وللزائر عبر Cookie HttpOnly مع الدمج بعد المصادقة؛ المفضلة ما زالت في الذاكرة فقط؛ البحث عبر `/api/search` يقرأ طبقة الكتالوج |
| حالة المصادقة والتخزين | Auth/RLS/Storage مطبقة على Supabase السحابي ومختبرة حياً في Phase 2.7 (42/42)؛ Redirect URLs وتأكيد البريد يحتاجان إعداداً يدوياً؛ migration لوحة الإدارة (`sort_order`) مطبقة سحابياً؛ استعلام قراءة فقط على Production أكد وجود مستخدم واحد وملف شخصي واحد بدور `admin` («أحمد مطهر خالد») دون أي تعديل على الصلاحيات |
| ما لم يبدأ | Checkout، إنشاء الطلبات، الدفع، رفع الإيصالات من الواجهة، التتبع، مراجعة الطلبات، الإشعارات (لوحة إدارة المنتجات مكتملة وملتزَمة ومطبَّقة الـmigration، واختُبرت حياً بنجاح: إضافة/تعديل/رفع صور/نشر/إخفاء) |

### التقنيات المستخدمة

| التقنية | الإصدار | ملاحظة |
| --- | --- | --- |
| Next.js (App Router) | 16.5.1 | `cacheComponents` و`partialPrefetching` مُفعّلان في `next.config.ts` |
| React | 19.3.1 | — |
| TypeScript | 5.x | strict |
| Tailwind CSS | 4.3.3 | عبر `@tailwindcss/turbopack`، والتوكنات في `src/app/globals.css` |
| ESLint | 10.x | `eslint-config-next` + حاجز استيراد البيانات التجريبية |
| Prettier | 3.10.3 | مع `prettier-plugin-tailwindcss` |
| Radix UI | accordion / dialog / slot | مكوّنات الواجهة الأساسية |
| Sonner | 2.0.8 | نظام التنبيهات (Toaster) |
| خطوط | Tajawal (نص) + Cairo (عناوين) | عبر `next/font/google`، متغيّرا CSS: `--font-tajawal`, `--font-cairo` |
| `@supabase/supabase-js` / `@supabase/ssr` | 2.120.1 / 0.12.7 | عميل المتصفح/السيرفر/الإدارة وكتالوج anon؛ إدارة الجلسة عبر cookies |
| Supabase CLI | 3.6.0 (devDependency) | `supabase@3.6.0`؛ `supabase/config.jsonc` مهيأ محلياً عبر `supabase init`، لم يُنفَّذ login/link |
| اختبارات Node | Node.js 26 native test runner + `@electric-sql/pglite@0.6.3` | `npm test` → `node --test tests` مع محرك PostgreSQL محلي داخل العملية لاختبار migrations |

### المكتبات المثبّتة وغير المستخدمة (تحقّق فعلي)

- `embla-carousel-react@^8.6.0` — مثبّتة ولا يوجد أي استيراد لها في `src`.
- أصول Next الافتراضية في `public/`: `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` — غير مُشار إليها في الكود.

---

## ب. سجل المراحل

| المرحلة | الحالة | Commit | التاريخ |
| --- | --- | --- | --- |
| المرحلة 0 — تهيئة البيئة والمشروع | منجزة | `58dc2ea` | 2026-12-14 |
| المرحلة 1 — نظام التصميم والصفحة الرئيسية | منجزة | `a11984f` | 2026-12-14 |
| إعادة التصميم — الطابع التحريري الفاخر | منجزة | `730ede6` | 2026-12-15 |
| نظام التوثيق — إنشاء هذا الملف | منجزة | `b646b9d` | 2026-12-15 |
| نقل السياق — إنشاء `HANDOFF.md` | منجزة | `da808aa` | 2026-12-15 |
| مراجعة الملفين وإصلاح التعارضات | منجزة | `da808aa` | 2026-12-15 |
| إنهاء حالة السجل | منجزة | `a61b35e` | 2026-12-15 |
| Phase 2.1 — تحضير المعمارية (M1–M4) | منجزة | `5bd0dd8` | 2026-12-15 |
| Phase 2.2 + 2.3 — مخطط قاعدة البيانات وRLS | منجزة في الكود — لم تُطبَّق على مشروع حقيقي | `f158272` | 2026-12-15 |
| Phase 2.4 — ربط Supabase وطبقة الكتالوج | منجزة في الكود — غير مختبرة حياً | `d106b8c` | 2026-12-16 |
| Phase 3 — الكتالوج الحقيقي وصفحة المنتج والبحث | منجزة (بيانات معاينة محلياً) | `5d2945d` | 2026-12-16 |
| Phase 4 — مصادقة العملاء والحساب | منجزة في الكود — غير مختبرة على مشروع حقيقي | `7099644` | 2026-12-16 |
| Phase 5 — Storage والتحقق والاختبارات | منجزة في الكود + اختبارات ناجحة — لم تُطبَّق حياً | `dc009ea` | 2026-12-16 |
| تصلب أمني قبل التطبيق (C1–C3 + M2–M5/M7–M14) | منجز في الكود + 19 اختباراً ناجحاً — لم يُطبَّق حياً | `fix(security)` | 2026-12-16 |
| Phase 2.5A — تهيئة CLI وحل صلاحيات `order_items` | منجزة محلّياً — لم يُنفَّذ login/link/db push | `7349aa4` | 2026-12-16 |
| Phase 2.5C — مراجعة وإصلاح migrations واختبارها على PGlite | منجزة محلياً — 22/22 اختباراً ناجحاً | `60cc0d7` | 2026-12-16 |
| Phase 2.6 + تشخيص 2.7 — تطبيق migrations واختبار حي وإضافة `grants` | منجزة — `grants` مطبَّقة على السحابة | `c24fea4` | 2026-12-18 |
| Phase 2.7 — الاختبار الحي الكامل لـSupabase ومسارات Next.js | **منجزة — 42/42 اختباراً حياً + فحص البناء والمسارات** | `c8679b8` | 2026-12-18 |
| Phase 6.1 — قاعدة بيانات السلة والطلبات الذرية | **منجزة ومطبَّقة سحابياً — 23/23 اختباراً على PGlite (بعد التصلب)** | `8137e74` + `c079d35` | 2026-12-18/19 |
| Phase 6.2 — السلة الدائمة (Persistent Cart) | **منجزة وملتزمة — 38/38 اختباراً** | `0a2ae30` | 2026-12-19 |
| لوحة إدارة المنتجات ورفع الصور | **منجزة وملتزَمة — 53/53، migration `sort_order` مطبقة على Production** | `ecf1ff2` | 2026-12-20 |
| رابط لوحة الإدارة + إصلاح `Date.now()` | **منجز وملتزَم — 58/58** | `ce2eaea` | 2026-12-21/22 |
| إعادة التسمية إلى «الصيني للعبايات» وقصر المتجر على العبايات | **منجزة وملتزَمة + SQL الاسم/إخفاء التصنيفين منفذ — 61/61** | `baafada` + `5f85b50` | 2026-12-22 |
| إعادة التصميم — المرحلة 1 (أساس البيانات والإدارة) | **منجزة محلياً (غير مودَعة، لم تُطبَّق سحابياً) — 72/72** | — | 2026-12-22 |
| إعادة التصميم — المرحلة 2 (إدارة الأقسام والتصنيفات) | **منجزة محلياً (غير مودَعة، لم تُطبَّق سحابياً) — 77/77 بعد تلميع الكتالوج** | — | 2026-12-22/24 |
| إعادة التصميم — تلميع واجهة الكتالوج والتحقق المحلي | **منجزة محلياً (غير مودَعة) — 77/77 + lint/typecheck/build + فحص متصفح 390/1280** | — | 2026-12-24 |
| إعادة التصميم — المرحلة 4 (إعادة تصميم الصفحة الرئيسية) | **منجزة محلياً (غير مودَعة) — 86/86 + lint/typecheck/build (37 مساراً) + فحص متصفح 390/سطح المكتب** | — | 2026-12-24 |
| Phase 6.3–6.5 — الطلبات/الدفع/الواجهة | **بانتظار الموافقة** | — | — |

### 1. الأعمال المنفذة فعلياً

- تهيئة مشروع Next.js/TypeScript/Tailwind/ESLint/Prettier، ملفات البيئة، قراءة سريعة في `AGENTS.md` و`README.md`.
- هوية بصرية كاملة وRTL أصلي، مكوّنات UI أساسية، هيدر/فوتر/شريط تنقل سفلي، سلة ومفضلة تجريبيتان في الذاكرة.
- الصفحة الرئيسية بعشرة أقسام، وبطاقات منتجات، وصفحات معاينة لثلاثة أقسام، و404 عربية، و`robots.txt` + `sitemap.xml`.
- عزل البيانات التجريبية خلف حاجز ESLint (`no-restricted-imports`).
- إعادة تصميم شاملة إلى الطابع التحريري الفاخر (سطح وسائط موحّد، بطاقات أنظف، هيرو تحريري، صفحات أقسام أكبر).
- إنشاء نظام توثيق مستمر (`PROJECT_CHANGELOG.md`) وملف نقل سياق بين الجلسات (`HANDOFF.md`).
- **Phase 2.1:** وحدة بيئة مركزية مع `server-only`، وفصل `Product`/`ProductCardData` عبر Mapper، وتضييق استثناءات ESLint إلى ملفات المعاينة، وتوثيق قواعد الكاش في `docs/CACHING.md` — دون أي تغيير بصري.
- **Phase 2.2 + 2.3:** مخطط PostgreSQL كامل (11 جدولاً + enums + triggers + بذور) وسياسات RLS لكل الجداول مع حماية الأدوار ومنع إنشاء الطلبات من العميل.
- **Phase 2.4 + 3:** عملاء Supabase وطبقة كتالوج مخزَّنة مؤقتاً مع بديل معاينة معزول، صفحات أقسام حقيقية بفلاتر وفرز، صفحة منتج بمعرض ومتغيرات، صفحة `/search` و`/api/search`، أقسام رئيسية على البيانات، `sitemap` بالمنتجات.
- **Phase 4:** تسجيل/دخول/استعادة/إعادة تعيين كلمة المرور/حساب العميل عبر Server Actions، تحديث الجلسة وحماية `/account` في `proxy.ts`، `/auth/callback`، روابط الحساب في الهيدر والقائمة.
- **Phase 5:** ثلاث buckets وسياسات Storage (صور عامة للإدارة وإيصالات خاصة للعميل/الإدارة)، تحقق من بايتات الإيصالات وحجمها، رابط موقّع قصير العمر، و13 اختبار Node ناجحاً.
- **Phase 2.5A:** تثبيت Supabase CLI `3.6.0` كـdevDependency، تهيئة `supabase/config.jsonc` عبر `supabase init` مع استثناء `.temp/` و`.branches/`، إزالة سياسة `order_items_admin_insert` الميتة وتوثيق أن إنشاء الطلبات وبنودها عبر الخادم الموثوق فقط.
- **Phase 2.5C:** إصلاح ترتيب `public.profiles` قبل `public.is_admin()` في `20261215120000_schema.sql`، توحيد صلاحيات `REVOKE` مع سياسات RLS في `20261215121000_rls.sql`، وإضافة اختبارات PGlite (`@electric-sql/pglite@0.6.3`) في `tests/migrations.test.ts` لتنفيذ migrations الثلاثة داخل معاملات والتحقق من السلوك الفعلي للأدوار والـtriggers.
- **المرحلة 4 من إعادة التصميم — الصفحة الرئيسية:** 16 صورة محلية في `public/images/abayas/`، `src/lib/home-content.ts`، `contact-cta.tsx`، تحديث مكونات الرئيسية وبطاقات المنتجات بإطارات 2:3 و`object-contain`، وزيادة بيانات المعاينة إلى 13 منتجاً بدلاً من 4؛ 86/86 اختباراً و`lint`/`typecheck`/`build` (37 مساراً) ناجحة محلياً.
- **Phase 6.1/6.2:** قاعدة السلة والطلبات الذرية مطبقة سحابياً؛ السلة الدائمة (مسجّل + زائر) ودمجها بعد المصادقة ملتزمة في `0a2ae30`.
- **لوحة إدارة المنتجات ورفع الصور (`ecf1ff2`):** CRUD كامل مع بحث/تصفية/نشر/إخفاء/حذف آمن، نموذج تحقق عربي، إدارة صور متعددة (معاينة/ضغط/تقدم/ترتيب/رئيسية/استبدال/حذف)، خدمات خادمية `server-only` بجلسة الأدمن وRLS، واختبارات آمنة، مع migration `sort_order` مطبقة على Production.
- تحسينات إمكانية وصول ضمن المرحلة 1: `role="img"` على دوائر الألوان والتقييم، ورفع تباين نص `ink-400` وشارة الخصم الوردية.

### 2. الأعمال المخطط لها ولم تُنفَّذ

- Checkout وإنشاء الطلبات (بما فيه رفع الإيصالات من الواجهة)، الدفع، تتبع الطلب، مراجعة الطلبات والإيصالات في الإدارة، الإشعارات — **بانتظار عرض التصميم والموافقة**.
- حفظ المفضلة في قاعدة البيانات/الحساب (السلة أصبحت دائمة؛ المفضلة مؤجلة مع Checkout).
- صفحات «وصل حديثاً» و«قصتنا» و«الأسئلة الشائعة» كمسارات مستقلة (الأقسام الحالية روابط قسم/مراسي).

### 3. الأعمال التي لم يتم التحقق منها

- **migration لوحة الإدارة:** `20261220120000_admin_product_sort_order.sql` طُبِّقت على Supabase Production في 2026-12-20 بعد `db push --dry-run --remote` (أظهر أنها الوحيدة المطلوبة) ثم `db push --remote --yes`، وتم التحقق من العمود `products.sort_order` (integer, NOT NULL, default 0) والفهرس `products_sort_order_idx` والقيد `products_sort_order_non_negative` ومن `migration list` (المحلي = البعيد)؛ الترحيلات الستة (`schema`, `rls`, `storage`, `grants`, `phase6_cart_orders`, `admin_product_sort_order`) مطبقة على المشروع السحابي. اختبار PGlite مرّ محلياً أيضاً.
- **لوحة إدارة المنتجات ورفع الصور:** مغطاة باختبارات وحدة/ساكنة وPGlite وبناء الإنتاج فقط؛ لم تُختبر حياً في المتصفح ضد Supabase Production (رفع/استبدال/حذف صور، نشر/إخفاء، حذف منتج مرتبط بطلب) ولا وُجد حساب `admin` بعد.
- **إدارة الأقسام وتلميع الكتالوج (المرحلة 2):** مغطاة باختبارات وحدة/ساكنة/واجهة وPGlite وفحص متصفح محلي على بناء الإنتاج في وضع المعاينة (390px و1280px)؛ لم تُختبر إدارة الأقسام حياً ضد Production بعد تطبيق migration المرحلة 1، ولم تُختبر صور الأقسام على Storage الحقيقي.
- **السلة الدائمة (Phase 6.2):** لم يُختبر تدفقها الحي الكامل في المتصفح (إضافة/إعادة تحميل/دمج/عزل مستخدمين) رغم نجاح البناء والاختبارات الآلية.
- **رفع الإيصالات:** التحقق في `validation.ts` مغطى باختبارات وحدة؛ الرفع الفعلي والرابط الموقّع لم يُختبرا على Storage حقيقي بعد، وواجهة الرفع مؤجلة.
- **درجات Lighthouse** المذكورة في سياق المرحلة 1 (100/100/100) لم تُعَد تشغيلها في مهمة التوثيق هذه، ولا يوجد تقرير محفوظ داخل المستودع.
- **سجل أخطاء المرحلتين 0 و1**: لا يوجد سجل أخطاء مكتوب في المستودع لهاتين المرحلتين، لذلك لم تُوثَّق أخطاء تاريخية غير قابلة للتحقق.
- **سلوك الإنتاج الفعلي** (بعد النشر): لا يوجد نطاق منشور ولا خادم إنتاج، والتحقق كله محلي.

---

## ج. سجل التعديلات

### 2026-12-24 — المرحلة 4 من إعادة التصميم: الصفحة الرئيسية — محلياً فقط

**النطاق:** تعديلات محلية غير ملتزمة فوق `5f85b50`؛ لم يُنفَّذ Commit/Push، ولم تُطبَّق أي migration أو كتابة على Supabase Production (`ncknmtdrbjoduxljlsii`)، ولم يُعدَّل `.env*`، ولم تُغيَّر منطق السلة أو المفضلة أو البحث أو التصفية أو لوحة الإدارة. لم تُعَدَّل الصور الأصلية في `import-assets/abayas/`.

**الصور والأصول المحلية:**
- نُسخت **16 صورة محلية فريدة** من `import-assets/abayas/` إلى `public/images/abayas/` بأسماء ASCII منظمة (`hero-abaya.webp`، `story-abaya.webp`، صور منتجات، وأغلفة أقسام) دون تعديل الأصل أو حذف المكرر.
- أُبقيت الصور كما هي بما فيها العلامات المائية/العناصر الجانبية بحسب تعليمات صاحب المشروع، ولم تُرفع إلى Supabase Storage.

**المحتوى والواجهة:**
- `src/lib/home-content.ts` (جديد): مراجع صور الهيرو والقصة، و`HOME_CATEGORIES` المبنية من `ABAYAS_SUBCATEGORIES` الخمسة مع أغلفة محلية (ويُستخدم `ProductArt` مؤقتاً للقسمين «عبايات ملونة» و«عبايات بناتي» لعدم توفر صور مطابقة).
- `src/components/home/contact-cta.tsx` (جديد): دعوة تواصل عبر واتساب وتصفح العبايات، واستُبدل بها نموذج النشرة التجريبي في الصفحة الرئيسية.
- أُعيد ترتيب الصفحة الرئيسية في `src/app/page.tsx` إلى: `Hero → TrustStrip → Departments → NewArrivals → FeaturedProducts → BrandStory → Faq → ContactCta`، واستُبعدت `PromoDuo` و`NewsletterCta` و`Testimonials` من العرض (ملفاتها القديمة باقية على القرص).
- تحديث `hero.tsx` و`hero-art.tsx` و`trust-strip.tsx` و`departments.tsx` و`new-arrivals.tsx` و`featured-products.tsx` و`brand-story.tsx` و`faq.tsx` بالهوية العنابية/العاجية وإطارات 2:3 مع `object-contain`، وعرض الأقسام الخمسة بروابط `/abayas?category=<slug>`.
- `product-card.tsx` و`product-grid.tsx`: إضافة خاصية `mediaAspect` (الافتراضي `4/5` مع دعم `2/3`) دون كسر بطاقات الكتالوج الحالية؛ تستخدم الرئيسية إطار 2:3 للمنتجات، مع منع تكرار المنتجات بين «وصل حديثاً» و«قطع مختارة».

**بيانات المعاينة:**
- `src/data/demo/products.ts`: أصبحت **13 منتجاً** بدلاً من 4، بأسماء عربية محلية وأسعار وصور محلية (11 عباية سوداء + خمار + خمار مع نقاب).
- `src/lib/data/demo-fallback.ts`: تحديث خريطة الأقسام الفرعية للمنتجات التجريبية (`demo-001`…`demo-011` → `black-abayas`، `demo-012` → `khimars`، `demo-013` → `niqabs`) وربط صور تفاصيل المنتج بـ`imageUrl`.

**الاختبارات والتحقق:**
- `tests/home-ui.test.ts` (جديد، 4 اختبارات): ترتيب أقسام الرئيسية والدعوات، إطارات 2:3 و`object-contain`، الأقسام الخمسة ووجود الصور المحلية، والهوية العنابية وتفاصيل المنتج التجريبي.
- `tests/store-identity.test.ts`: تحديث فحص بيانات المعاينة ليواكب 13 منتجاً بدلاً من 4.
- وفق تقرير التحقق السابق: `npm run lint` ناجح، `npm run typecheck` ناجح، **`npm test` → 86/86 اختباراً ناجحاً** عبر 15 ملف اختبار، و`npm run build` ناجح (**37 مساراً**) مع تعطيل متغيرات Supabase العامة، وفحص الترميز UTF-8/عدم وجود BOM (170 ملفاً) و`git diff --check` نظيف.
- فحص المتصفح على البناء الإنتاجي المحلي عند 390×844 وسطح المكتب: 17/17 صورة محمّلة بنسبة 2:3 و`object-contain`، صفر تجاوز أفقي، صفر أخطاء كونسول، صفر طلبات خارجية أو إلى Supabase، وأُوقف خادم الاختبار على المنفذ 3001.

**ما لم يُتحقق منه:** المرحلة 4 محلية للمعاينة فقط ولم تُختبر ضد Supabase Production، ولا تزال صور `public/images/abayas/` أصول معاينة محلية غير مرفوعة إلى Storage، وقسمَا «عبايات ملونة» و«عبايات بناتي» بلا صور مطابقة (رسم خطي مؤقت)، ولا تزال كل تغييرات المرحلة 4 غير ملتزمة في Git.

### 2026-12-24 — استكمال المرحلة 2 وتلميع واجهة الكتالوج — محلياً فقط

**النطاق:** تعديلات محلية غير ملتزمة فوق `5f85b50`؛ لم يُنفَّذ Commit/Push، ولم تُطبَّق أي migration أو كتابة على Supabase Production (`ncknmtdrbjoduxljlsii`)، ولم يُعدَّل `.env*` ولا بيانات المنتجات/الطلبات/السلة/المفضلة، ولم يُنقل المنتج «عباية نصف القمر» ولم يُحذف أي قسم قديم.

**إدارة الأقسام والحماية:**
- `saveAdminCategory` يرفض `id` غير الصالح كـ`not_found` ويمنع تعديل الجذر `abayas`؛ `setAdminCategoryActive` و`uploadAdminCategoryImage` و`deleteAdminCategoryImage` تمنع الإخفاء/تغيير الصورة/الحذف للجذر. القائمة الإدارية تستبعد الجذر، و`category-form.tsx` يعطّل الحقول والأزرار للجذر. لا توجد دالة `deleteAdminCategory` ولا إجراء `deleteCategoryAction` (لا حذف للتصنيفات).
- صور الأقسام تُرفع وتُحذف عبر `uploadCategoryImageAction`/`deleteCategoryImageAction` فقط داخل bucket `category-images` (قرار معتمد: بلا مسار API مستقل)، مع تحقق خادمي من الصورة والمسار والملكية وحذف الصورة القديمة عند الاستبدال وتحذير عند فشل التنظيف.

**واجهة الكتالوج والمنتجات:**
- `catalog-filters.tsx`: زرّا «التصفية» (يفتح `Sheet` جانبياً) و«الترتيب» (قائمة منسدلة صغيرة)، نموذج بحث، ورقائق فلاتر نشطة قابلة للإزالة تحافظ على بقية معايير URL؛ الإرسال عبر `router.push` مع إغلاق اللوحة.
- `catalog-results.tsx` + `category-nav.tsx`: شريط أقسام فرعية نشطة فقط (دون الجذر) بروابط `/abayas?category=<slug>` وإبراز النشط؛ `catalog-empty.tsx` بحالة فراغ مختصرة تحمل اسم القسم أو عبارة البحث.
- إزالة العبارات التسويقية المطوّلة من `constants.ts` و`category-hero.tsx` و`category-page.tsx` و`abayas/page.tsx` و`search/page.tsx` و`search-dialog.tsx` و`catalog-empty.tsx` و`departments.tsx`.
- `product-card.tsx` و`product-purchase-panel.tsx`: إزالة `Rating` وإخفاء شارة «الأكثر مبيعاً» لانعدام بيانات مبيعات حقيقية؛ بطاقة 4:5 داخل `media-frame` بخلفية عاجية `#f4efe6` و`object-fit: contain` دون إطار/ظل ثقيل؛ زر الشراء عنابي.
- `globals.css` + `button.tsx` + `badge.tsx` + `sheet.tsx`: توكنات `burgundy` وفئتا زر/شارة عنابيتان وتركيز عنابي؛ مكوّنات الكتالوج والمنتج تستخدم العنابي بدل الذهبي/الوردي. `HomePage` لم تعد تعرض `Testimonials` (الملف القديم غير المستخدم بقي على القرص).
- `logo.tsx` و`site-header.tsx`: تصغير الشعار وأزرار الهيدر وإخفاء أيقونة «حسابي» على الشاشات الصغيرة لإزالة تجاوز أفقي على 390px.
- `catalog.ts` و`demo-fallback.ts`: الأقسام النشطة فقط دون الجذر، وفلترة المنتجات بقسم نشط، وتوزيع منتجات المعاينة على الأقسام الخمسة مع إبقاء `niqabs` فارغاً لاختبار حالة الفراغ.

**الاختبارات والتحقق:**
- `tests/catalog-ui.test.ts` (5 اختبارات): إزالة العبارات المحظورة، وجود لوحة التصفية والقائمة والرقائق، بطاقة 4:5 عاجية `contain` بلا تقييم/الأكثر مبيعاً، روابط الأقسام النشطة دون الجذر وفلترة المعاينة، وحماية الجذر وغياب حذف التصنيفات.
- `npm run lint` ناجح، `npm run typecheck` ناجح، `npm test` → **77/77** ناجحة، `npm run build` ناجح (28 صفحة مولّدة، ويشمل `/admin/categories` و`new` و`[id]/edit`) مع تعطيل متغيرات Supabase العامة (وضع المعاينة).
- فحص متصفح محلي على البناء الإنتاجي (`next start` مع تعطيل متغيرات Supabase): `/abayas` على 390×844 و1280×900 — صفر تجاوز أفقي، شبكة 2/4 أعمدة، بطاقات 4:5 بخلفية `rgb(244, 239, 230)`، بلا نصوص محظورة أو تقييمات؛ فتح لوحة التصفية وإرسال `minPrice=25000&maxPrice=40000&inStock=1` حدّث URL؛ قائمة الترتيب «السعر: من الأعلى» أضافت `sort=price-desc`؛ إزالة رقاقة السعر الأدنى أبقت بقية المعايير؛ `/abayas?category=niqabs` عرض حالة الفراغ، و`black-abayas`/`khimars` فلترا المنتجات؛ `/search?q=عباية` و`/products/abaya-flared-gold-embroidery` يعملان بلا أخطاء كونسول، وزر الشراء بخلفية `rgb(94, 37, 50)` بلا تقييم/الأكثر مبيعاً؛ **صفر طلبات خارجية أو إلى Supabase**.
- `git diff --check` نظيف، وفحص الترميز UTF-8/عدم وجود BOM أعاد exit 0، ولا ملفات `.tmp_*`. لم يُشغَّل `npm run format` تجنباً لتعديل ملفات خارج النطاق، و`git diff --check` يؤكد سلامة المسافات.

**ما لم يُتحقق منه:** لم تُختبر إدارة الأقسام حياً ضد Production بعد تطبيق migration المرحلة 1 (CRUD/إخفاء/إظهار/رفع صورة/حذفها على Storage الحقيقي)؛ اختبار الواجهة جرى في وضع المعاينة المحلي فقط.

### 2026-12-22 — إعادة تصميم الكتالوج: المرحلة 1 (أساس البيانات والإدارة) والمرحلة 2 (إدارة الأقسام) — محلياً فقط

**النطاق:** تعديلات محلية غير ملتزمة فوق `5f85b50`؛ لم يُنفَّذ Commit/Push، ولم تُطبَّق أي migration أو كتابة على Supabase Production (`ncknmtdrbjoduxljlsii`)، ولم يُعدَّل `.env` ولا بيانات المنتجات/الطلبات/السلة، ولم يُنقل المنتج «عباية نصف القمر».

**المرحلة 1 — أساس البيانات والإدارة:**
- **Migration:** `supabase/migrations/20261222100000_catalog_redesign_phase1.sql` غير مدمرة: تضيف `products.model_number`, `products.fabric`, `products.cut`, `products.sleeve`, `products.tarha` (نصوص اختيارية بقيود طول)، و`categories.image_path`، وبذر الأقسام الفرعية الخمسة (`black-abayas`, `colored-abayas`, `girls-abayas`, `khimars`, `niqabs`) تحت `abayas` بـ`on conflict (department, slug) do nothing`، وتحديث فهرس البحث `products_search_trgm_idx`؛ لا تحتوي أي `DELETE`/`TRUNCATE`/`UPDATE` للمنتجات أو الأقسام.
- **الأنواع والتوافق قبل/بعد الترحيلة:** `src/types/database.ts` و`src/types/domain.ts` يعرّفان حقول المواصفات الاختيارية؛ `src/lib/catalog/specs.ts` يوفّر `PRODUCT_SPEC_COLUMNS` و`EMPTY_PRODUCT_SPECS` و`pickProductSpecs` و`isMissingColumnError`، وتستخدمه `src/lib/catalog/mapper.ts` و`src/lib/data/catalog.ts` و`src/lib/admin/service.ts` مع رجوع آمن للاستعلامات الأساسية إذا لم تُطبَّق الأعمدة بعد.
- **التحقق بـZod:** `src/lib/admin/validation.ts` أُعيد بناؤه بمخططات Zod للمنتج (`parseProductWriteInput`) والقسم (`parseCategoryWriteInput`, `CATEGORY_LIMITS`) مع تطبيع الحقول، وتجاهل الحقول غير المعروفة، وقبول غياب الحقول الاختيارية (`.optional()`) للحفاظ على التوافق مع النماذج القديمة؛ ونموذج المنتج `src/components/admin/product-form.tsx` يربط حقول المواصفات الخمسة.
- **صور الأقسام:** `src/lib/admin/image-validation.ts` يضيف `CATEGORY_IMAGE_BUCKET`/`CATEGORY_IMAGE_MAX_BYTES` و`buildCategoryImageStoragePath`/`parseCategoryImageStoragePath`/`isOwnedCategoryImagePath` (bucket `category-images` الموجود في `storage.sql`).

**المرحلة 2 — إدارة الأقسام:**
- **الخدمة (`src/lib/admin/service.ts`):** `listAdminCategories` (أقسام `department = abayas` الفرعية فقط دون الجذر، مع `image_path`)، `getAdminCategory` (تحقق UUID)، `saveAdminCategory` (تحقق `parseCategoryWriteInput`، قسم `abayas` فقط، منع تكرار `slug` عبر `.neq("id", id)`، إنشاء/تعديل، ومنع تعديل الجذر `abayas`)، `setAdminCategoryActive` (إخفاء/إظهار دون حذف المنتجات، مع منع إخفاء الجذر `abayas`)، `uploadAdminCategoryImage`/`deleteAdminCategoryImage` (تحقق من الصورة والمسار والملكية، إزالة الصورة القديمة عند الاستبدال، وإرجاع `warning` عند فشل التنظيف، ومنع تغيير صورة الجذر `abayas`)، وإبطال الكاش عبر `revalidateCatalogCache()`.
- **الإجراءات (`src/lib/admin/actions.ts`):** الملف يبدأ بـ`"use server"` ويصدّر `saveCategoryAction` و`setCategoryActiveAction` و`uploadCategoryImageAction` (تستقبل `FormData` وتُمرّرها للخدمة) و`deleteCategoryImageAction` إلى جانب إجراءات المنتجات.
- **الصفحات والمكوّنات:** `src/app/admin/categories/page.tsx` (قائمة الأقسام الفرعية مع حالة ظاهر/مخفي، واستبعاد الجذر)، `src/app/admin/categories/new/page.tsx`، `src/app/admin/categories/[id]/edit/page.tsx`، `src/components/admin/category-form.tsx` (نموذج القسم مع صورة القسم)، `src/components/admin/category-row-actions.tsx` (تعديل/إخفاء/إظهار)، ورابط «الأقسام» في `src/app/admin/layout.tsx` مع الإبقاء على التنقل السابق.
- **الكتالوج:** `src/lib/data/catalog.ts` يستبعد الأقسام المخفية من المرشحات وفلترة صفحة القسم (`categories.is_active = true`)، ويستبعد الجذر `abayas` من قائمة الأقسام الفرعية، ويفلتر المنتجات بقسم `abayas`؛ `src/components/catalog/catalog-empty.tsx` يعرض اسم القسم عند عدم وجود نتائج؛ `src/lib/data/demo-fallback.ts` يعرض الأقسام الخمسة الجديدة؛ `src/lib/admin/cache.ts` يضيف مسار `/admin/categories` إلى إعادة التحقق.
- **غير منفَّذ بعد:** مسار API مستقل لصورة القسم (مثل `src/app/api/admin/categories/[id]/image/route.ts`)؛ الرفع/الحذف حالياً عبر Server Actions فقط، ويمكن إضافته لاحقاً على نمط مسار صور المنتجات المحمي.

**الاختبارات:** `tests/admin-categories.test.ts` جديد يغطي CRUD الأقسام، الصلاحيات (`getAdminContext` في كل دالة/إجراء/صفحة)، الإخفاء/الإظهار، حماية الجذر `abayas`، مسارات صور الأقسام، تصفية الكتالوج بالأقسام النشطة، استبعاد الجذر، حفظ «عباية نصف القمر» (الـmigration غير مدمرة)، والتوافق قبل/بعد الترحيلة؛ وتُحدِّث `tests/admin-validation.test.ts` و`tests/admin-security.test.ts` لتغطية `parseCategoryWriteInput` ومسارات صور الأقسام والدوال/الإجراءات/الصفحات الجديدة. أُصلحت أيضاً BOM في عدة ملفات مصدرية. **`npm test` → 77/77** بعد إضافة اختبارات واجهة الكتالوج، مع نجاح `lint`/`typecheck`/`build` (التفاصيل الكاملة في إدخال 2026-12-24).

### 2026-12-22 — إعادة التسمية إلى «الصيني للعبايات» وقصر المتجر على العبايات (دفعة 2026-12-22 + SQL إنتاج بعد الموافقة)

**الفحص قبل التنفيذ:** Git على `main` عند `ce2eaea` والشجرة نظيفة. فحص قراءة فقط على Supabase Production (`ncknmtdrbjoduxljlsii`): `categories=3` (`abayas`, `cosmetics`, `accessories`)، `products=1` (عباية منشورة ونشطة داخل `abayas`)، `orders=0`، `order_items=0`، `wishlist_items=0`، `cart_items=0`، و`store_settings` صف واحد باسم `الأوائل`. لا توجد منتجات تجميل/إكسسوارات حالياً تحتاج أرشفة، ولم تُنفَّذ أي كتابة أو migration على Production قبل الموافقة.

**التعديل:**
- **الهوية:** `STORE` في `src/lib/constants.ts` و`Logo` والنصوص التعريفية وMetadata/OG/Keywords ووصف الصفحات و404 والحساب والدخول والتسجيل والإدارة ونشرة البريد ورسائل الواجهة والتوثيق (`README.md`، `.env.example`، `docs/CACHING.md`، `docs/DATABASE.md`) إلى «الصيني للعبايات». أُبقي اسم مشروع Supabase `AbayaBeautyStore` ومعرّفه `ncknmtdrbjoduxljlsii` وإعداداته دون تغيير، وأُبقي اسم كوكي سلة الزائر التقني `awael_guest_cart` كما هو (معرّف تقني لا يظهر للمستخدم).
- **حصر النطاق بالعبايات:** تقليص `DepartmentSlug` إلى `"abayas"` و`ProductArtKey` إلى `"abaya" | "dress"` وإزالة فروع الرسم للمنتجات المحذوفة من `ProductArt`/`ArtGlyph`؛ تقليص `DEPARTMENTS` و`NAV_LINKS` و`FOOTER_LINKS`؛ حذف مجلدَي `src/app/cosmetics` و`src/app/accessories` وإزالتهما من `sitemap.ts`؛ تحديث `mapper.ts` و`catalog.ts` و`demo-fallback.ts` و`src/data/demo/products.ts` (أُبقيت 4 منتجات عبايات تجريبية فقط من أصل 12)؛ تقييد استعلامات الكتالوج العامة (المنتجات، التصنيفات، المنتجات المميزة، وصل حديثاً، `sitemap`، صفحة المنتج) واستعلامات لوحة الإدارة (`listAdminCategories` والتحقق من التصنيف) بقسم `abayas` برمجياً.
- **الواجهة:** إزالة لوحة التجميل الوردية من `promo-duo.tsx` وبطاقة التجميل من `hero-art.tsx` مع إحلال محتوى عبايات بنفس الهوية البصرية؛ تحديث `departments.tsx` و`featured-products.tsx` و`brand-story.tsx` و`testimonials.tsx` و`faq.tsx` و`newsletter-cta.tsx` و`newsletter-form.tsx` و`cart-sheet.tsx` و`mobile-bottom-nav.tsx` و`mobile-menu.tsx` و`search-dialog.tsx` و`catalog-filters.tsx` و`product-form.tsx` و`admin/products/page.tsx` و`admin/layout.tsx` و`hero.tsx` و`globals.css` لتخدم العبايات فقط. `cacheComponents` و`partialPrefetching` لم يتغيرا.
- **الاختبارات:** إضافة `tests/store-identity.test.ts` (3 اختبارات) تتحقق من الاسم الجديد وقصر الأقسام ومن عدم وجود مسارات/روابط/رموز للأقسام المحذوفة ومن تقييد استعلامات الكتالوج والإدارة بـ`abayas` وبيانات المعاينة. لم تُعدَّل migrations السابقة (ومنها توقعات seed التصنيفات الثلاثة في `tests/migrations.test.ts`).
- **مقترح قاعدة البيانات (نُفِّذ بعد الموافقة في 2026-12-22):** طُبِّق يدوياً عبر `db query --remote --yes` داخل معاملة دون migration جديدة: تحديث `store_settings.store_name` إلى «الصيني للعبايات» (بقي `currency = 'YER'`) وإخفاء `categories` بقسمَي `cosmetics`/`accessories` عبر `is_active=false` مع بقاء السجلين و`abayas` نشطاً، دون حذف أي صف أو جدول أو عمود أو طلب؛ وأي منتج قديم مستقبلاً يُؤرشف بـ`is_published=false`/`is_active=false` بدلاً من الحذف. تم التحقق قراءةً فقط بعد التنفيذ.

**التحقق:** `npm run format` نجح، `npm run lint` نجح، `npm run typecheck` نجح، `npm test` → **61/61** ناجحاً (58 سابقة + 3 جديدة)، `npm run build` نجح (22 صفحة/مسار؛ اختفى `/cosmetics` و`/accessories` وبقيت صفحة المنتج الحقيقي `/products/[slug]` والصفحات العامة ◐ Partial Prerender). بعد موافقة صاحب المشروع («نفذ») نُفِّذ SQL الإنتاج عبر `npx supabase db query --remote --yes` داخل معاملة، وتحقّق قراءة فقط من `store_settings.store_name='الصيني للعبايات'` و`currency='YER'` ومن أن `abayas` نشط و`cosmetics`/`accessories` أصبحا `is_active=false` مع بقاء السجلين. التغييرات البرمجية والتوثيقية التُزمت في دفعة 2026-12-22؛ لم يُنفَّذ push.

### 2026-12-21 — إظهار رابط «إدارة المتجر» للأدمن فقط (مُلتزَم في Commit هذه الدفعة)

**المشكلة:** صفحات `/admin/*` كانت موجودة ومحمية خادمياً، لكن لم يكن هناك أي رابط أو زر للوصول إليها من واجهة الموقع؛ `SiteHeader` يضم أيقونة «حسابي» فقط، و`MobileMenu` لا يضم عنصر إدارة، وصفحة `/account` تعرض شارة الدور دون زر. لذلك لم يكن مدير المتجر يجد مدخلاً للوحة من الواجهة.

**التحقق من صلاحية الحساب:** استعلام قراءة فقط (`db query --remote --read-only`) على Supabase Production `ncknmtdrbjoduxljlsii` أعاد `auth_users=1` و`profiles=1` و`admins=1`، والملف الشخصي الوحيد «أحمد مطهر خالد» يحمل `role = 'admin'`. لم تُنفَّذ أي SQL لتعديل الصلاحيات.

**التعديل:**
- `src/components/layout/admin-nav.tsx` (جديد، `server-only`): `AdminHeaderLink` و`AdminMobileMenuItem` — كلاهما يستدعي `getAdminContext()` (الذي يتحقق من الجلسة ثم `profiles.role === "admin"` في الخادم) ويعيد `null` لغير الأدمن، وإلا يعرض رابط «إدارة المتجر» إلى `/admin/products` بتصميم عربي RTL متناسق.
- `src/app/layout.tsx`: تمرير المكوّنين داخل `<Suspense fallback={null}>` كفتحتين إلى `SiteHeader`؛ لا يُرسل أي HTML إداري لغير الأدمن.
- `src/components/layout/site-header.tsx`: عرض `adminLink` بجانب أيقونة الحساب على الشاشات الكبيرة (`lg:inline-flex`) وتمرير `adminMobileItem` إلى `MobileMenu`؛ لا يحسب المكوّن العميل الدور إطلاقاً.
- `src/components/layout/mobile-menu.tsx`: عرض `adminItem` داخل قائمة الجوال وإغلاق القائمة تلقائياً عند تغيّر المسار.
- `src/app/account/page.tsx`: بطاقة «صلاحيات الإدارة» مع زر «إدارة المتجر» إلى `/admin/products` تظهر فقط عندما `role === "admin"` (الدور مقروء من `profiles` في الخادم).
- **الحماية الخادمية:** بقيت كما هي؛ `guardAdminPage()` على كل صفحات `/admin/*` و`getAdminContext()` في كل عملية خادمية و`proxy.ts` يحمي `/admin` و`/account`. إخفاء الرابط ليس وسيلة حماية.
- `tests/admin-nav.test.ts` (جديد، 3 اختبارات): يتحقق من أن الرابطين خادميان ويستدعيان `getAdminContext()` ويعيدان `null` لغير الأدمن ويشيران إلى `/admin/products`، وأن الفتحات تمر عبر `Suspense` دون كشف الدور لمكوّنات العميل، وأن بطاقة الحساب مشروطة بـ`role === "admin"` مع بقاء `guardAdminPage`.

**التحقق:** `npm run format` نجح، `npm run lint` نجح، `npm run typecheck` نجح، `npm test` → **58/58** ناجحاً (53 سابقة + اختباران لطلب الجلسة/صفحة الحساب + 3 جديدة لرابط الإدارة)، `npm run build` نجح (24 صفحة/مسار، مع بقاء `cacheComponents` و`partialPrefetching` مفعّلين؛ الصفحات العامة أصبحت ◐ Partial Prerender بسبب فتحة رابط الإدارة داخل `RootLayout`). فحص HTML للصفحة الرئيسية كزائر عبر `next start` على المنفذ 3100 لم يُظهر «إدارة المتجر» ولا `/admin/products`. أُبلغ عن نجاح الاختبار الحي للوحة الإدارة عملياً (وصول وإضافة/تعديل/رفع صور/نشر/إخفاء) بحسب تأكيد صاحبة المشروع في 2026-12-22.

### 2026-12-21 — إصلاح خطأ `Date.now()` في صفحة الحساب مع Cache Components (مُلتزَم في Commit هذه الدفعة)

**السبب الجذري:** الخطأ `Next.js encountered the unstable value Date.now() while prerendering` ظهر عند `src/app/account/page.tsx:179` داخل `<AccountContent />` (وكذلك لمسار `/admin/products`). لا يوجد `Date.now()` ولا `new Date()` بلا وسيط في `page.tsx`؛ `formatMemberSince` تستخدم `new Date(value)` بقيمة تاريخ قادمة من القاعدة. المصدر الفعلي هو `getCurrentUser()` (`src/app/account/page.tsx:51` → `src/lib/supabase/server.ts:49` → `supabase.auth.getUser()`) الذي يقرأ الجلسة من cookies عبر `@supabase/ssr`، ثم يقارن `@supabase/auth-js` (`GoTrueClient.js`، السطر 2538 في نسخة ESM/2541 في CJS) `currentSession.expires_at * 1000 - Date.now()`. مع `cacheComponents` و`partialPrefetching` تُرفض قراءة الساعة المتزامنة أثناء prerender/التحقق من التنقل. السطر 179 ليس إلا حد `<Suspense>` الذي ظهر فيه الخطأ؛ ولوحة الإدارة تتأثر بالسبب نفسه لأن `getAdminContext()` يستدعي `getCurrentUser()`.

**التعديل:**
- `src/lib/supabase/server.ts`: إضافة `import { connection } from "next/server"` و`await connection()` في بداية `getCurrentUser()` قبل إنشاء عميل Supabase وقبل `supabase.auth.getUser()`. التحقق من صلاحية الجلسة مرتبط بالطلب الحالي ولا يجوز أن يُنفَّذ أثناء prerender؛ `connection()` يضمن ذلك داخل حدود `<Suspense>` القائمة.
- لم يُستخدم `"use cache"` لأن صلاحية الجلسة يجب أن تكون حديثة لكل طلب، ولم يُعطَّل `cacheComponents` أو `partialPrefetching`، ولم تتغير بنية `Suspense` أو سلوك الصفحة. `/account` و`/admin/*` بقيت Partial Prerender (◐).
- `tests/session-request-time.test.ts` (جديد، اختباران): يثبت أن `getCurrentUser` يستدعي `await connection()` قبل `getSupabaseServerClient()` و`supabase.auth.getUser()` ولا يستخدم `use cache`، وأن `<AccountContent />` يبقى داخل `<Suspense>` بلا `use cache` أو قراءة ساعة غير مستقرة.
- فحص الاستخدامات الأخرى: `Date.now()` في `src/components/admin/product-form.tsx:75` و`src/lib/admin/client-upload.ts:149` في جهة العميل فقط؛ `new Date().toISOString()` في `src/lib/admin/service.ts:612,732` داخل Server Actions (طلب فعلي)؛ لا استخدامات مشابهة في مكوّنات سيرفر أخرى.

**التحقق:** أُعيد إنتاج الخطأ في `next dev` عبر مسار اختبار مؤقت بجلسة وهمية داخل cookie، ثم اختفى بعد إعادة `connection()` وحُذف المسار المؤقت. النتائج: `npm run format` نجح، `npm run lint` نجح، `npm run typecheck` نجح، `npm test` → **55/55** ناجحاً (53 سابقة + اختباران جديدان)، `npm run build` نجح (24 صفحة/مسار، و`/account` و`/admin/*` ما زالت ◐ Partial Prerender). لم يُختبر `/account` بجلسة تسجيل دخول حقيقية بعد، ولم يُنشأ Commit (بانتظار موافقة صاحب المشروع).

### 2026-12-20 — لوحة إدارة المنتجات ورفع الصور (`ecf1ff2` + تطبيق migration `sort_order` على Production)

**Commit:** `ecf1ff2 feat(admin): add product management and image uploads` (35 ملفاً: +6956/−69) على `main`. **تطبيق Migration:** `20261220120000_admin_product_sort_order.sql` طُبِّقت على Supabase Production `ncknmtdrbjoduxljlsii` عبر `npx supabase db push --remote --yes` بعد التحقق من الارتباط (`ncknmtdrbjoduxljlsii`) و`migration list` (الهدف الوحيد غير المطبق) و`db push --dry-run --remote` (أظهر الملف الوحيد المطلوب). تم التحقق بعد التطبيق عبر `db query --remote --read-only` و`migration list`: العمود `products.sort_order integer not null default 0`، الفهرس `products_sort_order_idx` على `(sort_order, created_at desc)`، القيد `products_sort_order_non_negative CHECK ((sort_order >= 0))`، والمحلي = البعيد `20261220120000`. لم تُعدَّل أي migration أخرى ولا أي بيانات منتجات. **تصحيح حالة سابقة:** Phase 6.2 أُودعت لاحقاً في `0a2ae30 feat(cart): implement Phase 6.2 persistent cart for guests and users` (الإدخال التالي محفوظ كما كُتب وقتها).

**المرحلة 1 — التحليل والمخطط:**
- فحص `HANDOFF.md` و`PROJECT_CHANGELOG.md` وصلاحيات الأدمن (`profiles.role` + `public.is_admin()`)، وجداول `products`/`product_images`/`product_variants` وسياسات RLS، وبكت `product-images` وسياساته، وتصميم الموقع.
- `supabase/migrations/20261220120000_admin_product_sort_order.sql` (جديد، **مطبَّق سحابياً في 2026-12-20**): إضافة `products.sort_order integer not null default 0` مع قيد `sort_order >= 0` وفهرس `(sort_order asc, created_at desc)`، وتوثيقها في `src/types/database.ts` (`sort_order: number`). لا تغيير على RLS/GRANTs لأن سياسة `admin_all` القائمة تغطي العمود.
- قرار: عدم تعديل `src/lib/data/catalog.ts` لاستخدام `sort_order` (يبقى خطوة لاحقة اختيارية بعد التطبيق)؛ لوحة الإدارة وحدها تعتمد العمود حالياً.

**المرحلة 2 — خدمات الإدارة والصور (كلها `server-only` عدا الوحدات النقية/العميل):**
- `src/lib/admin/auth.ts`: `getAdminContext()` — يتحقق من جلسة Supabase ثم من `profiles.role === "admin"` في الخادم لكل عملية؛ يعيد `unauthenticated`/`forbidden`/`unavailable`.
- `src/lib/admin/cache.ts`: `revalidateCatalogCache()` — إبطال `catalog`/`products`/`categories`/`featured`/`new-arrivals`/`product:<slug>` بـ`revalidateTag(tag, "max")` + `revalidatePath` للوحة.
- `src/lib/admin/service.ts`: `getAdminProduct`, `listAdminCategories`, `listAdminProducts` (بحث بالاسم، تصفية بالتصنيف/حالة النشر، ترتيب بـ`sort_order` ثم `updated_at`)، `saveAdminProduct` (تحقق خادمي وتطبيع، slug فريد، مزامنة المتغيرات، rollback عند فشل المتغيرات بعد إنشاء منتج جديد، تجاهل الحقول غير المسموحة)، `setAdminProductPublished`، `deleteAdminProduct` (فحص `order_items` ورفض الحذف بـ`has_orders`، ثم حذف المنتج وإزالة ملفات Storage المملوكة فقط مع تحذير عند فشل الإزالة)، `uploadProductImageForAdmin` (تحقق كامل، حد 12 صورة، مسار `{productId}/{uuid}.{ext}`، رفع عبر جلسة الأدمن مع `upsert:false`، إزالة الكائن عند فشل إدراج الصف واستعادة الرئيسية السابقة)، `deleteAdminProductImage` (تحقق ملكية المسار، ترقية صورة بديلة عند حذف الرئيسية، إزالة الكائن مع تحذير)، `setPrimaryAdminProductImage` (إلغاء الرئيسية أولاً ثم التعيين مع استعادة السابقة عند الفشل)، `reorderAdminProductImages` (تحقق أن القائمة تطابق صور المنتج تماماً). كلها تستخدم Supabase Server Client بجلسة الأدمن + RLS، بلا `getSupabaseAdminClient` أو `SUPABASE_SECRET_KEY`.
- `src/lib/admin/actions.ts` (`"use server"`): `saveProductAction`, `setProductPublishedAction`, `deleteProductAction`, `deleteProductImageAction`, `setPrimaryProductImageAction`, `reorderProductImagesAction` — تستدعي الخدمة فقط وتعيد أخطاء عربية آمنة.
- `src/lib/admin/validation.ts` (نقي، مشترك عميل/خادم): `parseProductWriteInput` (الحقول المطلوبة: الاسم/التصنيف/السعر/المخزون؛ السعر السابق اختياري ويجب أن يكون أكبر من الحالي؛ أسعار ومخزون أعداد صحيحة غير سالبة؛ slug اختياري بصيغة آمنة؛ SKU فريد وبنمط محدد؛ شارات محددة؛ حد 50 متغيراً ومنع التكرار؛ `sortOrder` من 0 إلى 999999؛ تجاهل حقول إضافية مثل `rating`/`reviews_count`)، `parseAdminProductFilters`، `sanitizeProductSearchQuery`، `slugifyProductName`، `isDatabaseUuid`.
- `src/lib/admin/image-validation.ts` (نقي): `detectProductImageMime` بالبايتات السحرية لـJPEG/PNG/WebP، `validateProductImageFile` (حد 5 MB، امتداد/نوع معلن/محتوى متطابقة)، `buildProductImageStoragePath`/`parseProductImageStoragePath`/`isOwnedProductImagePath` (UUID كامل، بلا مسارات خارجة)، وثوابت `PRODUCT_IMAGE_BUCKET = "product-images"` و`MAX_PRODUCT_IMAGES = 12`.
- `src/lib/admin/client-upload.ts` (`"use client"`): تحقق عميل مبكر، ضغط/تحسين بالـCanvas (بلا إفساد النسبة)، رفع XHR إلى `/api/admin/products/[id]/images` مع تقدم.
- `src/app/api/admin/products/[id]/images/route.ts`: `POST` فقط، `server-only`، `await connection()`، `Cache-Control: private, no-store`، يتحقق من `getAdminContext()` **قبل** `request.formData()`، يفحص `content-length` وحجم الملف ونوعه المعلن ثم يستدعي `uploadProductImageForAdmin`؛ لا مسارات GET/DELETE وغيرها.

**المرحلة 3 — واجهة الإدارة:**
- `src/app/admin/layout.tsx` (هوية الإدارة + روابط)، `src/app/admin/page.tsx` (تحويل إلى `/admin/products` عبر `connection()` داخل Suspense)، `src/app/admin/products/page.tsx` (جدول سطح مكتب + بطاقات جوال، البحث والتصفية، حالة فارغة، أزرار الإضافة/التعديل/النشر/الإخفاء/الحذف)، `new/page.tsx` و`[id]/edit/page.tsx` (داخل `<Suspense>`، `guardAdminPage`، `AdminAccessDenied`، `robots: noindex`). صفحة التعديل تصدّر `export const instant = false` لتفادي خطأ Next 16 الخاص بـ`usePathname` في `CartProvider` الجذري على المسار الديناميكي أثناء البناء.
- `src/lib/admin/page-guard.ts`: إعادة توجيه غير المسجّل إلى `/login?next=...`، ورفض صريح للمستخدم العادي دون تحميل بيانات.
- `src/proxy.ts`: حماية `/admin` إضافةً إلى `/account`.
- مكوّنات `src/components/admin/`: `product-form.tsx` (كل الحقول المطلوبة/الاختيارية، حالة النشر، الإبراز، ترتيب الظهور، تحقق عميل بـ`parseProductWriteInput` وخريطة أخطاء، حفظ المنتج ثم رفع الصور المعلّقة تسلسلياً مع إعادة استخدام `savedProductId` ومنع التكرار عند فشل جزئي)، `product-image-manager.tsx` (معاينات معلّقة بـ`URL.createObjectURL`، سحب/إفلات وإعادة ترتيب، تعيين رئيسية، حذف بتأكيد Dialog، استبدال، حد 12 صورة، عرض `object-contain` دون قص)، `variant-editor.tsx`، `form-field.tsx`، `product-filters.tsx`، `product-row-actions.tsx`، `delete-product-button.tsx`، `admin-access-denied.tsx`، `admin-skeletons.tsx`.

**المرحلة 5 — الربط والاختبارات:**
- `tests/admin-validation.test.ts` (9 اختبارات): تحقق الحقول والمتغيرات والفلاتر والـslug، كشف البايتات السحرية، قبول/رفض الملفات (فارغ/كبير/منتحل/نوع غير مدعوم/امتداد خاطئ)، بناء المسارات ورفض المسارات الخارجة والملكية.
- `tests/admin-security.test.ts` (5 اختبارات): `server-only` في الطبقة الخادمية، فحص كل دوال الخدمة العشر لـ`getAdminContext`، منع الأسرار ووحدات الخادم في ملفات `use client`، فحص ترتيب التحقق من الأدمن قبل قراءة الملف وفحص `order_items` والملكية، وفحص الـmigration.
- `tests/migrations.test.ts`: اختبار PGlite جديد لـRLS/Storage: الزائر يقرأ المنشور النشط فقط ولا يكتب في المنتجات/الصور/المتغيرات/Storage؛ المستخدم العادي لا يكتب إطلاقاً في الكتالوج أو `product-images`؛ الأدمن يدير المنتجات بما فيها `sort_order` والصور والمتغيرات والكائنات، مع قيد عدم السلبية وقيمة `sort_order` الافتراضية.
- `tests/security-boundaries.test.ts`: إضافة وحدات الإدارة إلى قوائم `server-only` والرموز المحظورة في مكوّنات العميل.
- `HANDOFF.md` و`PROJECT_CHANGELOG.md` و`docs/DATABASE.md` و`docs/CACHING.md`: تحديث التوثيق.

**الاختبارات (2026-12-20):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm run lint` | نجح |
| `npm run typecheck` | نجح |
| `npm test` | **53/53** اختباراً ناجحاً (38 سابقة + 15 جديدة للوحة الإدارة) |
| `npm run build` | نجح — 24 صفحة/مسار، منها `/admin/products/[id]/edit` بـ`instant = false` و`/api/admin/products/[id]/images` كمسار ديناميكي |

**بعد التطبيق والـCommit (نفس اليوم 2026-12-20):**
- فُحصت `git status`/`git diff` وتأكد خلو ملفات التغيير من الأسرار (كل نتائج البحث أسماء متغيرات/اختبارات أو توثيق فقط) ثم أُنشئ Commit `ecf1ff2` بالرسالة المطلوبة، والشجرة نظيفة بعده.
- طُبِّقت migration `20261220120000_admin_product_sort_order.sql` على Production وتحقق منها كما هو مذكور أعلاه.
- أُعيد تشغيل `npm run typecheck` و`npm run lint` و`npm test` (**53/53** ناجحة).
- حُدِّث `HANDOFF.md` و`PROJECT_CHANGELOG.md` بنتائج التنفيذ (تغييرات توثيقية غير ملتزمة عمداً؛ لا Commit توثيقي إضافي).

**ما لم يُنفَّذ / لم يُتحقق منه:** لم تُختبر لوحة الإدارة ولا رفع الصور ولا الحذف الآمن حياً في المتصفح، ولم يُرقَّ أي مستخدم إلى `admin` بعد (يلزم `update public.profiles set role = 'admin' where id = '<AUTH_USER_ID>';` وضبط Redirect URLs)، كما لم يُعَد تشغيل `npm run build` بعد التطبيق (لم يتغير كود التطبيق). لم تبدأ Phase 6.3.

---

### 2026-12-19 — Phase 6.1: التصلب الأمني والتطبيق السحابي + Phase 6.2: السلة الدائمة

**Commit:** لا يوجد لـPhase 6.2 بعد (تغييرات غير ملتزَمة بانتظار المراجعة والموافقة). Phase 6.1: `c079d35 fix(db): harden guest COD order update protection` (بعد `8137e74`).

**Part A — تصلب Phase 6.1 وتطبيقه على Supabase Production:**
- `supabase/migrations/20261218230000_phase6_cart_orders.sql`: تصلب `orders_enforce_guest_cod_only` (`security definer`, `set search_path = ''`) لمنع أي طلب زائر بغير `cod` عند INSERT أو UPDATE، مع السماح الوحيد بـ`ON DELETE SET NULL` عند حذف حساب عميل (غياب صف `profiles` لـ`old.user_id`)، وعدم السماح بتغيير `payment_method` أو إرفاق رمز زائر بمستخدم مسجّل.
- `tests/migrations.test.ts`: تغطية تصلب حماية طلب الزائر (11 سطراً إضافياً) ونجاح اختبارات PGlite.
- **تطبيق سحابي:** طُبِّق `20261218230000_phase6_cart_orders.sql` بنجاح عبر `npx supabase db push --linked --yes` بعد رفض المحاولة الأولى بـ`--linked` وحدها (`HostedMutationConsentRequiredError`)، وتم التحقق من وجود `carts`/`cart_items` والدوال (`create_order_atomic`, `merge_guest_cart_atomic`, `enforce_guest_cod_only`, `validate_cart_item`) وكلها `security definer` بـ`search_path = ''`؛ الترحيلات الخمسة مطبقة ومسجّلة.

**Part B — Phase 6.2 (Persistent Cart) — المراحل 1–7:**
- **ملفات جديدة:**
  - `src/lib/cart/validation.ts`: ثوابت وتحقق (UUID، كمية 1..99، مرجع بند، توليد رمز زائر 32 بايت base64url، بصمة SHA-256، حصر الكمية بالمخزون وسقف 99، إعدادات Cookie HttpOnly/SameSite=Lax/Secure في الإنتاج) + `src/lib/cart/types.ts`.
  - `src/lib/cart/queries.ts` (`server-only`): `CartActor` (مستخدم بـRLS أو زائر عبر Admin Client ببصمة الرمز فقط)، تحميل لقطة السلة بالأسعار المحسوبة من القاعدة (`products.price + variant.price_delta`)، قصّ الكميات وتعليم غير المتاح/المخفي، معالجة سباق `23505`، تغليف `CartError`، و`mergeGuestCartForUser` عبر `merge_guest_cart_atomic` بـ`userId` الموثوق فقط.
  - `src/lib/cart/cookies.ts` (`server-only`): قراءة/ضبط/حذف `GUEST_CART_COOKIE` والتحقق من صيغة الرمز.
  - `src/lib/cart/merge.ts` (`server-only`): `mergeGuestCartAfterAuth(userId)` يدمج ثم يحذف Cookie الزائر، ويسجّل الفشل دون إفشال المصادقة.
  - `src/lib/cart/actions.ts` (`"use server"`): `addCartItemAction`, `updateCartItemAction`, `removeCartItemAction`, `clearCartAction` مع تحقق خادمي، أولوية جلسة المستخدم، توليد رمز الزائر عند أول إضافة، وإرجاع `CartActionResult` مع `notice` عند حصر الكمية. لا تُصدَّر رموز أو أسرار.
  - `src/app/api/cart/route.ts`: `GET` فقط، `await connection()` (ديناميكي مع Cache Components)، `Cache-Control: private, no-store`، ولقطة فارغة/`configured: false` عند غياب Supabase.
  - `tests/cart-validation.test.ts` (7 اختبارات) و`tests/cart-security.test.ts` (7 اختبارات ساكنة للأمان/`server-only`/السياسات/الدمج/المسار).
- **ملفات معدّلة:**
  - `src/components/cart/cart-provider.tsx`: جلب اللقطة من `GET /api/cart`، تنفيذ التعديلات عبر Server Actions مع حماية التزامن `isPending`، وإبقاء المعاينة بالذاكرة عند غياب الإعداد.
  - `src/components/product/add-to-cart-button.tsx` و`src/components/layout/cart-sheet.tsx` و`src/components/layout/wishlist-sheet.tsx`: ربط الحالة الجديدة (المتاح/الكمية المعدّلة/الإزالة/التعطيل أثناء التحديث).
  - `src/lib/auth/actions.ts` و`src/app/auth/callback/route.ts`: استدعاء `mergeGuestCartAfterAuth` بعد نجاح الدخول/التسجيل/تبديل رمز PKCE مع إبقاء `redirect(next)` الآمن.
  - `tests/migrations.test.ts`: اختبار عزل RLS لسلات المستخدمين، منع `anon` من `carts`/`cart_items`، منع `authenticated` من الكتابة في سلات الغير، ودمج `service_role` لسلة الزائر مرة واحدة.
  - `HANDOFF.md`: تحديث الحالة والملفات والخطوات المتبقية.

**الاختبارات (2026-12-19):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm run lint` | نجح |
| `npm test` | **38/38** اختباراً ناجحاً (منها 14 اختبار Phase 6.2 جديداً + تكامل PGlite) |
| `npm run typecheck` | نجح |
| `npm run build` | نجح — يضم `/api/cart` كمسار ديناميكي (`ƒ`) |

**ما لم يُنفَّذ / لم يُتحقق منه:** لم تُختبر مسارات السلة الدائمة حياً في المتصفح ضد Supabase Production (إضافة/إعادة تحميل/دمج/عزل مستخدمين)؛ لم تُنفَّذ أي تغييرات سحابية إضافية في هذه الدفعة؛ لم يُنشأ Commit لـPhase 6.2؛ لا تزال Phase 6.3+ (Checkout/الطلبات/الدفع/لوحة الإدارة) بانتظار الموافقة.

---

### 2026-12-14 — المرحلة 0: تهيئة البيئة والمشروع

**Commit:** `58dc2ea` — `chore(phase-0): environment and project bootstrap`

**الهدف:** تجهيز مستودع نظيف وقابل للتشغيل بأدوات الجودة والاتفاقيات الأساسية قبل أي عمل واجهة.

**الملفات المضافة (20 ملفاً):**
`.env.example`، `.gitignore`، `.prettierignore`، `.prettierrc.json`، `AGENTS.md`، `README.md`، `eslint.config.mjs`، `next.config.ts`، `package.json`، `package-lock.json`، `tsconfig.json`، `src/app/{layout,page}.tsx`، `src/app/globals.css`، `src/app/favicon.ico`، وأصول Next الافتراضية `public/{file,globe,next,vercel,window}.svg`.

**تفاصيل التغيير:**
- `package.json`: سكربتات `dev/build/start/lint/typecheck/format/format:check`، و`typecheck` يشغّل `next typegen` قبل `tsc`.
- `next.config.ts`: تفعيل `cacheComponents` و`partialPrefetching`، وقاعدة Turbopack لتحميل CSS عبر `@tailwindcss/turbopack`.
- `eslint.config.mjs`: إعدادات Next core-web-vitals + TypeScript.
- `.prettierrc.json` + `prettier-plugin-tailwindcss` لترتيب أصناف Tailwind.
- `.env.example`: نموذج متغيرات مع `NEXT_PUBLIC_SITE_URL` ومتغيرات Supabase فارغة (بأسماء `ANON_KEY` / `SERVICE_ROLE_KEY`) — لم تُستخدم فعلياً.
- `AGENTS.md`: تعليمات Next.js 16 للوكلاء (تُعاد كتابتها تلقائياً بواسطة `next dev`).
- `README.md`: وصف المشروع، التقنيات، الأوامر، الهيكل، اتفاقيات العمل.

**سبب القرار:** تثبيت أدوات الجودة والاتفاقيات (RTL، العملة، الأسرار) قبل بناء الواجهة، لمنع إعادة العمل لاحقاً.

**التأثير:** أساس لكل المراحل التالية؛ لا منطق أعمال في هذه المرحلة.

**الاختبارات:** لا اختبارات تلقائية مسجّلة لهذه المرحلة.

**الأخطاء:** لا يوجد سجل أخطاء موثّق.

---

### 2026-12-14 — المرحلة 1: نظام التصميم والصفحة الرئيسية

**Commit:** `a11984f` — `feat(phase-1): design system and homepage`
**الحجم:** 58 ملفاً — 3775 إضافة، 97 حذفاً (لا ملفات محذوفة؛ الحذوفات استبدال محتوى ملفات Next الافتراضية).

**الهدف:** بناء واجهة متجر كاملة قابلة للعرض بهوية بصرية عربية، مع بيانات تجريبية معزولة بحيث يمكن ربط قاعدة البيانات لاحقاً دون إعادة بناء.

**الملفات المعدّلة (موجودة مسبقاً):**
| الملف | التغيير |
| --- | --- |
| `README.md` | توثيق المرحلة والهيكل والاتفاقيات |
| `eslint.config.mjs` | إضافة حاجز `no-restricted-imports` على `@/data/demo*` مع استثناء واجهات المعاينة |
| `src/app/globals.css` | توكنات الألوان والخطوط، الحركات، `pattern-*`، `container-page`، `text-gold-gradient`، احترام `prefers-reduced-motion` |
| `src/app/layout.tsx` | الغلاف الجذري: RTL، الخطوط، رابط تجاوز المحتوى، `CartProvider` + `WishlistProvider`، الإعلانات، الهيدر، الفوتر، شريط التنقل السفلي، `Toaster` |
| `src/app/page.tsx` | تركيب أقسام الصفحة الرئيسية |

**الملفات المضافة (بالتجميع):**
- المسارات: `src/app/abayas/page.tsx`، `cosmetics/page.tsx`، `accessories/page.tsx`، `not-found.tsx`، `robots.ts`، `sitemap.ts`.
- الواجهة العامة: `components/layout/*` (announcement-bar، logo، site-header، site-footer، mobile-menu، mobile-bottom-nav، newsletter-form، cart-button، cart-sheet، wishlist-header-button، wishlist-sheet).
- الرئيسية: `components/home/*` (hero، hero-art، trust-strip، departments، featured-products، promo-duo، new-arrivals، brand-story، testimonials، faq، newsletter-cta).
- المنتج: `components/product/*` (product-art، product-card، product-grid، add-to-cart-button، wishlist-button).
- الكتالوج: `components/catalog/*` (category-preview، search-dialog).
- الحالة: `components/cart/cart-provider.tsx`، `components/wishlist/wishlist-provider.tsx`.
- UI: `components/ui/*` (button، badge، input، rating، dialog، sheet، accordion، section-heading).
- البيانات والأنواع: `data/demo/{index,products}.ts`، `lib/{constants,site,utils}.ts`، `types/domain.ts`.
- الأصول: `public/patterns/arabesque.svg`، `public/patterns/arabesque-light.svg`.

**تفاصيل التغيير المهمة:**
- `data/demo/products.ts`: 12 منتجاً تجريبياً عبر `demoProduct()` مع `isDemo: true`، وأنواع عرض (`art`, `tone`, `badge`, `colors`, `rating`).
- `eslint.config.mjs`: الحاجز يستثني حالياً مجلدات كاملة (`src/data/demo/**`, `src/components/home/**`, `src/components/catalog/**`, `src/app/page.tsx`) — أي أن التضييق على مستوى الملف ما زال عملاً متبقياً.
- `catalog/search-dialog.tsx`: يستورد `DEMO_PRODUCTS` مباشرة ويحوّلها إلى `ProductCardData`؛ لا يوجد API بحث بعد.
- `lib/utils.ts`: `formatPrice()` (أرقام غربية + `ر.ي`) و`formatItemCount()` لجمع/مفرد عربي صحيح في العدّادات و`aria-label`.
- `app/globals.css`: `@media (prefers-reduced-motion: reduce)` يوقف الحركات والانتقالات ويُلغي `scroll-behavior: smooth`.
- إمكانية الوصول: `role="img"` على دوائر الألوان والتقييم، رفع تباين `--color-ink-400` إلى `#776854`، وتحويل شارة الخصم إلى `bg-rose-600`.
- التنبيهات: نُقلت إلى `bottom-center` مع `offset 24` و`mobileOffset 80` حتى لا تتغطى بشريط التنقل السفلي.
- `robots.ts` و`sitemap.ts` يبنيان الروابط من `lib/site.ts` مع fallback إلى `http://localhost:3000` عند غياب `NEXT_PUBLIC_SITE_URL`.

**سبب القرار:** إنجاز كامل الواجهة الأمامية قبل قاعدة البيانات، مع عزل صارم للبيانات التجريبية حتى لا تتسرّب إلى منطق المتجر الحقيقي.

**التأثير:** كل صفحات المشروع الحالية مبنية على هذه المرحلة؛ أي تغيير في `product-card` أو `site-header` أو `globals.css` ينعكس على الموقع بأكمله.

**الاختبارات:** `format` + `lint` + `typecheck` + `build` نُفِّذت وقتها ونجحت (9 صفحات ثابتة). وأُعيد التحقق منها على الحالة الحالية في 2026-12-15 (انظر إدخال إعادة التصميم).

**الأخطاء:** لا يوجد سجل أخطاء مكتوب لهذه المرحلة داخل المستودع.

---

### 2026-12-15 — إعادة تصميم المتجر بالطابع التحريري الفاخر

**Commit:** `730ede6` — `feat(design): editorial luxury storefront redesign`
**الحجم:** 21 ملفاً معدّلاً — 282 إضافة، 363 حذفاً. **لا ملفات مضافة ولا محذوفة.**

**المشكلة/الهدف:** الواجهة السابقة كانت مزدحمة بالزخارف والظلال والبطاقات المؤطّرة، وبطاقات المنتجات غير موحّدة، وصفحات الأقسام شبه فارغة، والهيرو إعلانياً لا تحريرياً. المطلوب رفع المستوى البصري إلى «تجارة تحريرية فاخرة» مع الحفاظ على كل الوظائف.

**الملفات المعدّلة وتفاصيل التغيير:**

| الملف | التغيير |
| --- | --- |
| `src/app/globals.css` | إضافة توكنات `--color-media` و`--color-media-deep` و`--color-card`؛ أداة `@utility media-frame` لسطح عرض موحّد (خلفية عاجية + `object-fit: contain` افتراضياً و`cover` فقط عبر `data-fit="cover"`)؛ `text-wrap: balance` للعناوين |
| `src/app/layout.tsx` | إعادة تنسيق `Toaster` (إزالة `richColors`، ألوان من لوحة الهوية، زر إجراء فحمي)؛ إضافة `data-scroll-behavior="smooth"` على `<html>` استجابةً لتوصية Next 16 |
| `src/components/product/product-art.tsx` | استبدال الخلفيات المتدرّجة لكل نغمة بسطح عاجي محايد واحد؛ رسم خطي بلون حبر متدرّج حسب النغمة؛ إطار قوسي خفيف |
| `src/components/product/product-card.tsx` | إزالة إطار البطاقة وظلّها؛ صورة 4:5 داخل حاوية مقصوصة؛ ترتيب: تصنيف دقيق ← اسم ← تقييم ← سعر (17px) ← ألوان؛ زر السلة يظهر عند التحويم على الشاشات الكبيرة فقط، وعلى الجوال زر `outline` أسفل السعر بدل تغطية الصورة |
| `src/components/product/product-grid.tsx` | زيادة التباعد الرأسي (`gap-y-10` ثم `sm:gap-y-12`) لتنفّس تحريري |
| `src/components/product/wishlist-button.tsx` | إزالة الظل، إطار رقيق وخلفية عاجية شبه شفافة |
| `src/components/ui/section-heading.tsx` | تسلسل هرمي أهدأ: Eyebrow بحرف متباعد، عنوان أكبر، وصف محدود العرض، ورابط إجراء بخط سفلي بدل زر |
| `src/components/home/hero.tsx` | هيرو تحريري: شريط Eyebrow، عنوان كبير بثلاثة أسطر، وصف مختصر، CTA أساسي + رابط نصي، صف مؤشرات (120+ قطعة، التوصيل، 4.9) |
| `src/components/home/hero-art.tsx` | لوحة عباية على سطح `media-frame` + بطاقة تجميل صغيرة متراكبة (عبايات + تجميل معاً) |
| `src/components/home/departments.tsx` | شبكة بلا بطاقات مؤطّرة؛ ترقيم 01/02/03، عنوان+وصف+عدّاد قطع+سهم، تكبير صورة خفيف عند التحويم |
| `src/components/home/brand-story.tsx` | تهدئة القسم الفحمي: زخرفة أخف، صورة داخل `media-frame`، نص وثلاث ركائز بعلامات صح |
| `src/components/home/promo-duo.tsx` | تبسيط اللوحتين (فحمية + وردية باهتة)، حذف الزخارف والظلال الثقيلة |
| `src/components/home/new-arrivals.tsx` | حذف نمط النقاط، خلفية عاجية أهدأ، الحفاظ على المسار الأفقي القابل للسحب |
| `src/components/home/testimonials.tsx` | تحويل البطاقات إلى أعمدة بخط علوي رقيق، شارة «شراء موثّق» بمساحة مرنة |
| `src/components/home/trust-strip.tsx` | فواصل رأسية بدل الدوائر المذهّبة، كثافة أقل |
| `src/components/home/faq.tsx` | تبسيط بطاقة المساعدة (إزالة الإطار) |
| `src/components/home/newsletter-cta.tsx` | بطاقة واحدة هادئة بلا تدرّجات أو زخارف |
| `src/components/layout/site-header.tsx` | ارتفاع أقل، شعار واحد، تنقّل بمسافات أوسع وخط سفلي متحرك، توزيع أوضح (شعار/روابط/إجراءات) |
| `src/components/layout/site-footer.tsx` | إعادة بناء كاملة: 12 عموداً منطقياً (وصف+قنوات / تسوّق / مساعدة / تواصل)، شرائح دفع، شريط سفلي موحّد |
| `src/components/layout/announcement-bar.tsx` | ارتفاع 32px وخط أصغر (11px) لشريط أقل هيمنة |
| `src/components/catalog/category-preview.tsx` | بانر كبير 16:10 لرسم القسم بجانب العنوان على الشاشات الكبيرة وفوقه على الجوال، سطر بيانات وصفية موحّد، وحذف الاستيراد غير المستخدم |

**سبب القرار التصميمي:** الوصول إلى إحساس «معرض تحريري» يعتمد على الصور والمساحات البيضاء والخطوط الرقيقة، بدل البطاقات والزخارف؛ مع بقاء السعر والمنتج في متناول اليد.

**التأثير:**
- تغيير مشترك: أي تعديل على `product-card` / `section-heading` / `media-frame` ينعكس على الرئيسية وصفحات الأقسام معاً.
- **لا تغيير** في منطق السلة أو المفضلة أو البحث أو العدّادات أو حاجز ESLint أو البيانات التجريبية.
- سطح الصور أصبح جاهزاً لصور حقيقية لاحقاً دون تعديل تخطيط: يكفي استبدال `ProductArt` بـ `<img>` داخل `media-frame`.

**الاختبارات المنفَّذة ونتائجها:**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm run lint` | نجح (0 تحذيرات/أخطاء) |
| `npm run typecheck` (`next typegen && tsc --noEmit`) | نجح |
| `npm run build` | نجح — 7 مسارات مُدرجة، 9 صفحات ثابتة مُولَّدة |
| فحص بصري يدوي: الرئيسية + `/abayas` + `/cosmetics` + `/accessories` على عرض 1440 و390 | لا تجاوز أفقي، لا أخطاء كونسول |
| فتح السلة والمفضلة وحوار البحث وقائمة الجوال | تعمل جميعها وتُظهر الحالات الصحيحة |
| التحقق من `prefers-reduced-motion` في CSS | موجود ويوقف الحركات |

**الأخطاء التي ظهرت وكيف حُلّت:**
1. `ReferenceError: ProductArt is not defined` في `category-preview.tsx` لحظة إضافة الاستخدام قبل الاستيراد أثناء التطوير الساخن → أُضيف الاستيراد وأُعيد البناء بنجاح.
2. أصناف `!bg-*` (بادئة `!` بنمط Tailwind v3) لم تُولّد CSS في Tailwind 4 → حُوّلت إلى لاحقة `bg-*!` وتحقّق الناتج من الأنماط المحسوبة (خلفية `rgb(253,251,247)` وزوايا 16px).
3. تحذير Next 16 عن `scroll-behavior: smooth` على `<html>` → أُضيف `data-scroll-behavior="smooth"` واختفت التوصية من سجل التشغيل.
4. زر «أضيفي للسلة» على الجوال كان يغطّي أسفل صورة المنتج → نُقل إلى أسفل البطاقة على الجوال وأُبقي كطبقة تحويم على الحاسب.

---

### 2026-12-15 — إنشاء نظام التوثيق المستمر

**Commit:** لا يوجد (حسب الطلب: لا Commit لملف التوثيق).

**الهدف:** إنشاء مرجع توثيق دائم لكل تعديلات المشروع، بدل الاعتماد على README وسياق المحادثة.

**الملفات المضافة:** `PROJECT_CHANGELOG.md`.

**الملفات المعدّلة:** لا شيء. **الملفات المحذوفة:** لا شيء.

**المصادر المستخدمة:** `git log` و`git show --name-status` للمرحلتين 0 و1 وإعادة التصميم، `README.md`، `AGENTS.md`، `package.json`، `next.config.ts`، `eslint.config.mjs`، `.env.example`، شجرة `src/` و`public/`، و`git status` للتأكد من نظافة الشجرة.

**الاختبارات:** لم تُشغَّل اختبارات كود في هذه المهمة، لأنها لم تعدّل أي ملف تطبيق. الحالة الموثّقة للاختبارات هي آخر تشغيل فعلي في 2026-12-15 (انظر إدخال إعادة التصميم).

**التأثير:** لا تأثير على التطبيق؛ إضافة توثيقية فقط.

---

### 2026-12-15 — إنشاء ملف نقل السياق بين الجلسات

**Commit:** `da808aa` — `docs: add handoff and align changelog with git state` (ملف السجل نفسه أُودِع سابقاً في `b646b9d`).

**الهدف:** تمكين أي مساعد أو مطور جديد من استئناف العمل من آخر نقطة موثّقة دون الحاجة لقراءة المحادثات السابقة.

**الملفات المضافة:** `HANDOFF.md`.

**الملفات المعدّلة:** لا شيء. **الملفات المحذوفة:** لا شيء.

**محتوى الملف:** تعريف المشروع وتقنياته بالإصدارات الفعلية، الحالة الحالية (المراحل، آخر Commit، حالة Git، الاختبارات)، ملخص إعادة التصميم والملفات الأساسية والقرارات، الخطوة التالية **Phase 2.1** بتفصيل M1–M4 مع تنبيه أن Supabase وقاعدة البيانات لم يبدأ العمل عليهما، قواعد العمل، وتعليمات الاستئناف.

**المصادر المستخدمة:** `git log` و`git status` و`git show --stat`، و`README.md`، و`package.json`، و`PROJECT_CHANGELOG.md`، وشجرة `src/`.

**الاختبارات:** لم تُشغَّل اختبارات كود في هذه المهمة، لأنها لم تعدّل أي ملف تطبيق. تحقُّق الشكل فقط عبر Prettier على نسخة من الملف، ونجح.

**التأثير:** لا تأثير على التطبيق؛ إضافة توثيقية فقط.

---

### 2026-12-15 — مراجعة الملفين وإصلاح التعارضات

**Commit:** `da808aa` — التصحيحات أُودعت في نفس Commit إنشاء `HANDOFF.md`.

**الهدف:** التأكد أن `HANDOFF.md` و`PROJECT_CHANGELOG.md` يطابقان حالة Git الفعلية، ولا يتعارضان في سجل المراحل والخطوة التالية، وأن `HANDOFF.md` كافٍ لاستئناف العمل دون الرجوع للمحادثات.

**الملفات المعدّلة:** `HANDOFF.md`، `PROJECT_CHANGELOG.md`. **الملفات المضافة/المحذوفة:** لا شيء. لم تُمَس ملفات التطبيق.

**التصحيحات المنفَّذة:**
1. حالة Git كانت مكتوبة «`HANDOFF.md` فقط غير متتبَّع»، والصحيح أن `PROJECT_CHANGELOG.md` أصبح معدَّلاً بعد إيداعه في `b646b9d` — صُحّح في الملفين.
2. جدول المراحل كان يضع «—» في خانة Commit لمرحلة إنشاء السجل رغم إيداعها؛ صُحّح إلى `b646b9d`، وأُضيف صف لمراجعة الملفين.
3. تعارض «الخطوة التالية»: بند سابق كان يطلب حسم البدء بالمرحلة 2.1، بينما `HANDOFF.md` يعتبرها متفقاً عليها؛ حُسم البند لصالح Phase 2.1 في الملفين.
4. مؤشر الاختبارات في إدخال المرحلة 1 كان يشير إلى «آخر إدخال» الذي لم يعد يخص الاختبارات؛ صُحّح ليشير إلى إدخال إعادة التصميم.
5. أُضيف إلى `HANDOFF.md`: خريطة ملفات المشروع، ملاحظات بيئة التشغيل المحلية (إيقاف خادم التطوير قبل البناء، PATH على Windows، التحقق عبر iframe)، وقائمة مختصرة بالمشكلات المعروفة مع إحالة التفاصيل إلى قسم هـ.

**ما لم يُتحقق منه:** لم تُعَد اختبارات Lighthouse، ولا يوجد سجل أخطاء تاريخي للمرحلتين 0 و1، ولا سلوك إنتاج منشور — وهذه الحدود موثّقة في الملفين.

**الاختبارات:** مراجعة `git log` و`git status` و`git show --stat`، وتحقّق Prettier على الملفين (نجح). لم تُشغَّل اختبارات الكود لأن المهمة لم تمسّ أي ملف تطبيق.

**التأثير:** لا تأثير على التطبيق؛ تحديث توثيقي فقط.

---

### 2026-12-15 — Phase 2.1: تحضير المعمارية لاستقبال Supabase

**Commit:** `5bd0dd8` — chore(phase-2): prepare architecture for Supabase.
**الحجم:** 18 ملفاً — 5 مضافة، 13 معدّلة، لا ملفات محذوفة. **لا تغيير بصري.**

**الهدف:** تهيئة البنية الحالية لاستقبال Supabase لاحقاً (بيئة، أنواع، عزل، كاش) دون إنشاء اتصال أو مشروع قاعدة بيانات.

**M1 — تنظيم متغيرات البيئة:**
- `src/lib/env.ts` (جديد): يقرأ ويتحقق من المتغيرات العامة `NEXT_PUBLIC_*`، يرفض الروابط غير الصالحة أو غير http/https، ويمنع إعداد Supabase العام الناقص. يعمل دون أي قيمة Supabase.
- `src/lib/env.server.ts` (جديد): محمي بـ`server-only`، ويعيد إعداد Supabase للسيرفر عبر `getSupabaseServerEnv()` مع خطأ واضح عند النقص. لا يُستورد من العميل.
- `src/types/server-only.d.ts` (جديد): تعريف نوع الحد الأدنى لأن حزمة `server-only` لا تُصدر تعريفات TypeScript.
- `src/lib/site.ts`: يقرأ `SITE_URL` من `publicEnv` بدل `process.env` المباشر.
- `.env.example`: اعتماد الأسماء الحديثة `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` و`SUPABASE_SECRET_KEY` بدل `ANON_KEY` / `SERVICE_ROLE_KEY`، بقيم فارغة.
- `package.json` + `package-lock.json`: إضافة `server-only@^0.0.1` (حزمة علامة بلا كود تشغيلي).

**M2 — فصل نموذج المنتج عن العرض:**
- `src/types/domain.ts`: إضافة `Product` (بيانات تجارية فقط) و`ProductMedia` (`art`/`tone`)، وإعادة تعريف `ProductCardData = Product & ProductMedia`.
- `src/lib/product-mapper.ts` (جديد): `toProductCardData()` يبني نموذج العرض صراحةً ويُسقط أي حقول إضافية مثل `isDemo`.
- `src/data/demo/products.ts`: `DemoProduct = Product & ProductMedia & { isDemo: true }` بدل تكرار الحقول.
- `category-preview.tsx`، `featured-products.tsx`، `new-arrivals.tsx`، `search-dialog.tsx`: الاستدعاء عبر الـMapper بدل تمرير النموذج التجريبي مباشرة أو استخدام `as ProductCardData`.
- **لا تغيير في مكوّنات البطاقة أو التصميم أو السلة/المفضلة.**

**M3 — تضييق استثناءات ESLint:**
- `eslint.config.mjs`: الاستثناءات صارت خمسة ملفات محددة فقط (`category-preview`، `search-dialog`، `departments`، `featured-products`، `new-arrivals`) بدل مجلدات كاملة، وحُذف استثناء `src/app/page.tsx` لأنه لا يستورد البيانات التجريبية.

**M4 — توثيق قواعد الكاش:**
- `docs/CACHING.md` (جديد): الإعداد الحالي (`cacheComponents` + `partialPrefetching`)، تصنيف بيانات الكتالوج/المستخدم/الطلبات، متى نستخدم `use cache` و`cacheLife`/`cacheTag`، الإبطال عبر `updateTag`/`revalidateTag`، ومتطلبات `<Suspense>` مع `cookies`/`headers`/`searchParams`، و`use cache: private` كاستثناء محدود. لم تُغيَّر أي إعدادات كاش.

**سبب القرار:** عزل الأسرار عن العميل، وجعل ربط قاعدة البيانات لاحقاً يمرّ عبر حدود واضحة (بيئة → نموذج → عرض) بدل تعديل المكوّنات، وتثبيت سياسة كاش مكتوبة قبل وجود استعلامات حقيقية.

**التأثير:** لا تغيير بصري أو سلوكي. `ProductCardData` ما زال الشكل الذي تستهلكه البطاقة والسلة والمفضلة. تبقى البيانات التجريبية معزولة، والبحث ما زال محلياً بلا API.

**الاختبارات المنفَّذة ونتائجها (2026-12-15):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm run lint` | نجح (0 أخطاء/تحذيرات) |
| `npm run typecheck` | نجح |
| `npm run build` | نجح — 7 مسارات و9 صفحات ثابتة |
| فحص الموقع بعد البناء (`npm run start`): الرئيسية + `/abayas` | 12 بطاقة في الرئيسية، 4 في العبايات، لا أخطاء كونسول |
| البحث (كلمة «عباية») + إضافة للسلة | 3 نتائج صحيحة، السلة والتنبيه يعملان |
| فحص حِزَم العميل بحثاً عن أسماء الأسرار | لا أثر لـ`SUPABASE_SECRET_KEY` في `.next/static` |

**الأخطاء التي ظهرت وكيف حُلّت:**
1. `server-only` لا تُصدر أنواعاً TypeScript → أُضيف `src/types/server-only.d.ts`.
2. لا أخطاء أخرى أثناء التنفيذ.

---

### 2026-12-15 — Phase 2.2 + 2.3: مخطط قاعدة البيانات و RLS

**Commit:** `f158272` — feat(db): add store schema and row level security policies

**الهدف:** تصميم قاعدة بيانات متجر واحد تحفظ الطلبات والإيصالات بأمان، وفرض الصلاحيات على مستوى الصفوف قبل أي ربط واجهة.

**الملفات المضافة:**
- `supabase/migrations/20261215120000_schema.sql`: enums (`user_role`, `product_badge`, `order_status`, `payment_status`, `payment_method`, `payment_proof_status`)، 11 جدولاً (المذكورة في `docs/DATABASE.md`)، قيود المبالغ والإجمالي والمخزون، فهارس البحث `pg_trgm`، دوال `set_updated_at`/`is_admin`/`handle_new_user`/`prevent_profile_role_escalation`/`record_order_status_change`، triggers، وبذور الأقسام الثلاثة وصف `store_settings`.
- `supabase/migrations/20261215121000_rls.sql`: تفعيل RLS على الجداول الأحد عشر وسياساتها؛ لا INSERT على `orders` أو `profiles` من العملاء، لا UPDATE للعميل على الحالات أو الإيصالات، الإدارة فقط تدير الكتالوج والطلبات والإيصالات، وسحب صلاحيات تنفيذ الدوال الداخلية من `anon`/`authenticated`.
- `docs/DATABASE.md`: مخطط العلاقات، سبب كل جدول، القرارات المؤجلة، ملخص RLS، خطوات الإعداد اليدوي.

**سبب القرار:** فصل الكتالوج العام (قراءة فقط) عن بيانات العملاء والطلبات الحساسة، ومنع العميل من التلاعب بالإجماليات أو الحالات أو ترقية دوره، والاحتفاظ بنسخة ثابتة من المنتج في `order_items`.

**ما لم يُتحقق:** لم تُطبَّق الملفات على مشروع Supabase حقيقي لعدم توفر مشروع/مفاتيح، والمراجعة كانت ساكنة (قراءة SQL + اختبارات لاحقة في `tests/security-boundaries.test.ts`).

---

### 2026-12-16 — Phase 2.4: ربط عميل Supabase وطبقة الكتالوج

**Commit:** `d106b8c` — feat(db): integrate Supabase catalog client and data layer

**الهدف:** إنشاء طبقة اتصال واحدة بـSupabase بدل استيراد البيانات التجريبية مباشرة، مع الحفاظ على عمل الواجهة دون أي مفاتيح.

**التغييرات الرئيسية:**
- تبعيات جديدة: `@supabase/supabase-js@^2.120.1` و`@supabase/ssr@^0.12.7` (الأولى والوحيدة المضافة في هذه المرحلة).
- عملاء: `src/lib/supabase/{client,server,admin,catalog,storage,errors}.ts` (browser/server/admin/catalog anon بلا cookies، مساعد روابط الصور العامة، خرائط أخطاء Auth عربية آمنة).
- أنواع: `src/types/database.ts` (مطابق للمخطط) وتوسعة `src/types/domain.ts` (`CartVariant`, `ProductDetail`, ...)، ومحوّل `src/lib/catalog/mapper.ts` (`mapProductRow`, `mapProductDetail`, `hasStock`, `mediaForCategory`).
- بيانات: `src/lib/data/catalog.ts` (`getCatalogProducts`, `getCatalogProduct`, `getCatalogCategories` بوسوم كاش `products`/`categories`، و`use cache` + `cacheLife("hours")`) و`src/lib/data/demo-fallback.ts` (الجسر الوحيد لبيانات المعاينة عند غياب الإعداد).
- بحث: `src/lib/catalog/filters.ts`، `src/lib/search.ts`، `/api/search`، وتحديث `search-dialog.tsx` لاستدعاء الـAPI مع debounce و`AbortController`.
- تكييف السلة/المفضلة/أزرار الإضافة مع `CartVariant` والصور (`ProductImage` يستخدم `next/image` عند توفر URL ويعود للرسم الخطي)، وتحديث `next.config.ts` بـ`images.remotePatterns` لنطاق Supabase.
- `eslint.config.mjs` عُدِّل لاحقاً في `5d2945d` ليعود الجسر الوحيد المسموح به `demo-fallback.ts`.

**سبب القرار:** قابلية اختبار الواجهة دون مفاتيح، وكاش للكتالوج العام فقط دون بيانات المستخدم، ولمنع تسرب بيانات المعاينة إلى منطق المتجر.

---

### 2026-12-16 — Phase 3: الكتالوج وصفحة المنتج والبحث

**Commit:** `5d2945d` — feat(catalog): add product detail, search, and real category pages

**الهدف:** استبدال صفحات المعاينة بمسارات حقيقية تقرأ طبقة الكتالوج (Supabase عند الإعداد أو بيانات المعاينة عند غيابه) دون تغيير الهوية البصرية.

**التغييرات الرئيسية:**
- صفحات الأقسام `/abayas`, `/cosmetics`, `/accessories` عبر `CategoryPage`/`CategoryHero`/`CatalogResults`/`CatalogFilters`/`CatalogEmpty` مع فلترة (تصنيف، سعر، متوفر)، فرز، وعدّاد نتائج.
- صفحة المنتج `/products/[slug]`: `ProductDetailView`، `ProductGallery`، `ProductPurchasePanel` مع المتغيرات، منتجات مرتبطة، `generateMetadata`، `generateStaticParams` مع القيمة الحارسة `__catalog-empty__`، `loading`/`Suspense`، `error.tsx`، و`notFound()` (404 عربية).
- `/search` + `/api/search` (بحث نصي عربي مع تطبيع، حد أدنى للاستعلام، حدود نتائج) و`SearchDialog`.
- أقسام الصفحة الرئيسية `Departments`/`FeaturedProducts`/`NewArrivals` صارت async وتقرأ `getDepartmentCounts`/`getFeaturedProducts`/`getNewArrivals` مع حالات فراغ.
- `sitemap.ts` يضم مسارات المنتجات؛ حُذف `category-preview.tsx`.

**الاختبارات (2026-12-16 — وضع المعاينة دون Supabase):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` / `lint` / `typecheck` / `build` | نجحت جميعها؛ 24 صفحة في بناء تلك المرحلة |
| فحص إنتاج محلي (منفذ 3100): `/`, `/abayas`, `/abayas?sort=price-asc&inStock=1`, `/cosmetics`, `/accessories` | 200 بمحتوى متوقع |
| `/products/abaya-flared-gold-embroidery` | 200 مع تفاصيل المنتج |
| `/search?q=عباية`, `/api/search?q=عباية`, `/sitemap.xml` | 200 ونتائج متوقعة |
| `/products/does-not-exist` | جسم 404 عربي مع `<title>المنتج غير موجود | الأوائل</title>` و`noindex` (مع ملاحظة تدفق 200 في Next 16) |
| فلترة السعر والبحث العربي | نتائج صحيحة في وضع المعاينة |

---

### 2026-12-16 — Phase 4: مصادقة العملاء والحساب

**Commit:** `7099644` — feat(auth): add customer authentication and account area

**الهدف:** تمكين العميلة من إنشاء حساب وتسجيل الدخول واستعادة كلمة المرور وتحديث بياناتها، دون فتح أي باب ترقية دور أو وصول لبيانات الغير.

**التغييرات الرئيسية:**
- `src/lib/auth/validation.ts` (تحقق الحقول و`safeRedirectPath` ضد إعادة التوجيه المفتوح)، `types.ts`، و`actions.ts` (Server Actions: دخول، تسجيل، نسيان كلمة المرور، إعادة التعيين، تحديث الملف، خروج).
- صفحات `/login`, `/register`, `/forgot-password`, `/reset-password`, `/account` (مع `error.tsx`)، ومكوّنات `AuthCard`/`AuthField`/`FormAlert` والنماذج، بتصميم RTL متسق و`noindex`.
- `src/proxy.ts`: تحديث جلسة `@supabase/ssr` عبر cookies وحماية `/account`، مع تمرير الطلب كما هو عند غياب الإعداد.
- `src/app/auth/callback/route.ts`: تبادل رمز PKCE وإنشاء الجلسة ثم توجيه داخلي آمن؛ يعالج غياب الإعداد/الرمز/فشل التبادل برسائل عبر `/login?error=...`.
- إضافة رابط الحساب في الهيدر وقائمة الجوال.
- لا سياسات أو جداول جديدة: تعتمد المصادقة على RLS الموجودة (ملف العميل يُنشأ بـtrigger، وتحديث الملف يقيده RLS).

**الاختبارات (2026-12-16 — وضع غير مهيأ دون Supabase):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` / `lint` / `typecheck` / `build` | نجحت؛ البناء يضم مسارات Auth الستة + `/auth/callback` |
| `GET /login`, `/register`, `/forgot-password`, `/reset-password` | 200 مع رسالة «خدمة الحسابات غير مهيأة بعد» وتعطيل الإرسال |
| `GET /account` | 307 → `/login?error=unconfigured` (الحماية تعمل عند غياب الإعداد) |
| `GET /auth/callback` و`?code=bad` | 307 → `/login?error=unconfigured` |
| `GET /login?error=invalid_link&next=//evil.com` | 200 مع رسالة الرابط غير الصالح و`next` مُعاد إلى `/account` |
| `GET /login?error=invalid_link&next=/wishlist` | 200 مع الإبقاء على `next=/wishlist` |
| رابط الحساب في الهيدر | موجود في HTML الرئيسية |
| `npm test` (لاحقاً في `dc009ea`) | 3 اختبارات تحقق Auth ناجحة |

**ما لم يُتحقق:** تسجيل/دخول/خروج/استعادة فعلية عبر بريد Supabase، وتحديث الملف الشخصي على قاعدة حقيقية، وسياسات إعادة التوجيه في `proxy.ts` مع جلسة حقيقية.

---

### 2026-12-16 — Phase 5: التخزين والتحقق والاختبارات الآلية

**Commit:** `dc009ea` — feat(storage): add buckets, payment proof validation, signed URLs, and tests

**الهدف:** تعريف buckets وسياسات Storage آمنة، وتجهيز تحقق خادمي من ملفات الإيصالات، ومسار رابط موقّع، وتغطية الاختبارات للتحقق والحدود الأمنية.

**التغييرات الرئيسية:**
- `supabase/migrations/20261215122000_storage.sql`: bucketان عامّان للصور (قراءة عامة وكتابة للإدارة) وbucket خاص `payment-proofs` بسياسات SELECT/INSERT/UPDATE/DELETE المقيّدة بمسار `{user_id}/{order_id}/{file_name}` والطلب المملوك وغير الملغى، مع `file_size_limit = 5242880` و`allowed_mime_types` لكل bucket.
- `src/lib/storage/validation.ts`: تحقق نقي من البايتات السحرية (JPEG/PNG/WebP/PDF)، الحجم الأقصى 5 MB، تطابق النوع المعلن والامتداد، و`parsePaymentProofStoragePath()` لمسار الإيصال.
- `src/lib/storage/payment-proof-url.ts`: `createPaymentProofSignedUrl()` محمي بـ`server-only`، يستخدم جلسة المستخدم عبر `getSupabaseServerClient()` (تحترم RLS)، مدة افتراضية 300 ثانية (30–3600)، بلا service role.
- `tests/auth-validation.test.ts`, `tests/payment-proof.test.ts`, `tests/security-boundaries.test.ts`: 13 اختباراً عبر Node native test runner، بما فيها فحص ساكن لسياسات Storage/RLS، ومنع أسرار في المصدر، وعدم استيراد وحدات السيرفر في ملفات `"use client"`.
- `package.json`: `"test": "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests"`؛ `tsconfig.json`: `allowImportingTsExtensions: true`.

**الاختبارات (2026-12-16):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm test` | 13/13 ناجحة |
| `npm run lint` | نجح |
| `npm run typecheck` | نجح |
| `npm run build` | نجح — 30 صفحة/مسار |
| فحص `.next/static` و`.next` | لا وجود لـ`SUPABASE_SECRET_KEY`/`sb_secret_`/`createPaymentProofSignedUrl` في حِزم العميل |
| فحص مصادر `src`/`supabase`/`docs`/`tests` | لا أنماط مفاتيح/رموز سرية (اختبار آلي) |

**الأخطاء:** توقّع الاختبار الساكن 13 سياسة storage بينما العدد الفعلي 12 (4 لكل bucket) → صُحّح التوقع إلى 12؛ وأُضيف تجاهل تحذير Node حول `"type": "module"` عبر خيار السكربت بدل تغيير نوع الحزمة.

**ما لم يُتحقق:** تطبيق migration التخزين على Supabase، واختبار سياسات Storage حياً، ورفع/توقيع ملفات فعلية.

---

### 2026-12-16 — تصلب أمني قبل تطبيق Supabase (C1–C3 + M2–M5/M7–M14)

**Commit:** `fix(security): harden Supabase policies and auth redirects`

**الهدف:** إغلاق نتائج مراجعة ما قبل التطبيق: منع تزوير إيصالات الدفع والرفع المباشر إلى `payment-proofs`، إصلاح إعادة التوجيه عبر محارف التحكم، ومعالجة ملاحظات سلامة البيانات والتوثيق — دون تطبيق أي migration على قاعدة حقيقية ودون بدء Checkout أو واجهة رفع الإيصالات.

**التغييرات الرئيسية:**
- `supabase/migrations/20261215120000_schema.sql`:
  - `prepare_payment_proof_insert` + trigger `payment_proofs_prepare_insert`: يفرض `status = 'pending'`، ويصفّر `reviewed_by`/`reviewed_at`/`review_note`، ويتحقق من صيغة مسار `{user_id}/{order_id}/{file_name}` وتطابق `file_name` وملكية الطلب وعدم إلغائه (C1/M14).
  - `enforce_order_totals` + trigger `orders_enforce_totals`: يرفض تحديث إجماليات الطلب إن لم تطابق `subtotal` مجموع `order_items.line_total` و`total` المعادلة (M2).
  - `prevent_profile_role_escalation`: يمنع تغيير `created_at` إضافة إلى الدور و`id` (M3).
  - `prevent_order_audit_delete` + triggers `*_prevent_delete` على الطلبات وبنودها وسجل حالاتها وإيصالاتها (M4).
  - `handle_new_user`: قصّ `full_name` إلى 120 و`phone` إلى 20 عبر `pg_catalog.left`/`pg_catalog.btrim` (M12).
  - جميع دوال `security definer` تستخدم `set search_path = ''` مع تأهيل المراجع بالكامل (M13).
- `supabase/migrations/20261215121000_rls.sql`: إزالة سياسة INSERT على `payment_proofs` وسياسات DELETE للطلبات/البنود/سجل الحالات/الإيصالات؛ إضافة شروط `is_published` و`is_active` لسياسة إضافة المفضلة (M5)؛ سحب صلاحيات INSERT/DELETE/UPDATE غير المسموحة من `anon`/`authenticated` وسحب تنفيذ الدوال الداخلية الجديدة.
- `supabase/migrations/20261215122000_storage.sql`: إزالة سياسة INSERT على `payment-proofs` وسياسة حذف الإدارة مع `drop policy if exists` للسياسات القديمة؛ بقاء public bucket policies (4 لكل bucket) دون تغيير، وبقاء `payment-proofs` خاصاً وبلا `anon`.
- `src/lib/storage/payment-proof-upload.ts` (جديد، `server-only`): خدمة `uploadPaymentProofForCurrentUser()` تتحقق من جلسة المستخدم وملكية الطلب/حالته والملف (بايتات سحرية، حجم، نوع، امتداد)، تولّد المسار من الخادم، ترفع بمفتاح `service role` عبر `getSupabaseAdminClient()`، وتُدخل الصف بقيم خادمية (`pending` وحقول مراجعة `null`) وتنظّف الكائن عند فشل الحفظ (C1/C2/M14). غير مستدعاة من الواجهة.
- `src/lib/storage/validation.ts`: إضافة `isPaymentProofUuid`, `canUserUploadPaymentProof`, `buildPaymentProofStoragePath` (تطبيع UUIDات لحروف صغيرة) و`PAYMENT_PROOF_EXTENSIONS`.
- `src/lib/auth/validation.ts`: `safeRedirectPath()` ترفض كل محارف التحكم U+0000–U+001F وU+007F وتتحقق عبر `new URL` مقابل أصل ثابت وترفض أي أصل خارجي، مع إبقاء المسارات الداخلية (C3).
- `docs/DATABASE.md` و`.env.example`: توحيد تعليمات تطبيق migrations (CLI واحد أو يدوي داخل معاملة، `storage.sql` مرة واحدة)، تحديث سياسات RLS/Storage، توثيق `NEXT_PUBLIC_SITE_URL` وRedirect URLs بصيغة `**`، وتصميم Checkout المستقبلي (M7–M10/M14).
- `tests/security-boundaries.test.ts`, `tests/auth-validation.test.ts`, `tests/payment-proof.test.ts`: اختبارات انحدار للإصلاحات (رفض `approved` من العميل، غياب الرفع المباشر، محارف التحكم وإعادة التوجيه الداخلية، سياسات الصور العامة، `search_path`/metadata، عدم تسرب المفتاح السري).
- `HANDOFF.md`: تحديث الحالة والاختبارات وخطوات ما قبل الاختبار الحي.

**الاختبارات (2026-12-16):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm run lint` | نجح |
| `npm run typecheck` | نجح |
| `npm test` | 19/19 اختباراً ناجحاً |
| `npm run build` | نجح — لم تتغير المسارات (30 صفحة/مسار) |

**ما لم يُتحقق:** تطبيق migrations على مشروع Supabase حقيقي، اختبار RLS/Storage/Auth حياً، اختبار رفع الإيصال عبر الخدمة الخادمية أو الروابط الموقعة فعلياً؛ لم تُنشأ واجهة رفع ولم يبدأ Checkout. الاختبارات المضافة ساكنة/وحدوية لأن لا مشروع Supabase ولا `.env.local` متاحين.

---

### 2026-12-16 — توثيق المراحل 2.2 – 5

**تغييرات:** تحديث `HANDOFF.md` و`PROJECT_CHANGELOG.md` و`docs/DATABASE.md` (قسم Storage والإعداد اليدوي) و`docs/CACHING.md` (الحالة الحالية)، وربط الإدخالات برقم Commit البرمجي `dc009ea` وما قبله. لا تغيير في الكود أو الوظائف.

---

### 2026-12-16 — Phase 2.5A: تهيئة Supabase CLI وحل صلاحيات `order_items`

**Commit:** `chore(supabase): initialize CLI and resolve order item permissions`

**الهدف:** اعتماد قرار إنشاء الطلبات وبنودها عبر الخادم الموثوق فقط، إزالة سياسة `order_items_admin_insert` غير القابلة للاستخدام، وتثبيت Supabase CLI وتهيئة الإعداد المحلي دون أي اتصال بقاعدة البيانات أو تطبيق migrations.

**التغييرات الرئيسية:**
- `supabase/migrations/20261215121000_rls.sql`: إزالة سياسة `order_items_admin_insert` (`FOR INSERT TO authenticated`) من `public.order_items`، وإبقاء `revoke insert, delete on table public.order_items from anon, authenticated` كما هو. لا توجد سياسة INSERT بديلة لأن الخادم (`service role`) يتجاوز RLS ولا يحتاجها. لم تُغيَّر بقية السياسات أو الجداول.
- `docs/DATABASE.md`: توضيح أن إنشاء الطلب وبنوده (`orders` + `order_items`) مستقبلاً عبر الخادم الموثوق فقط، وأن الإدارة تعدّل بنود الطلب بـ`UPDATE` فقط؛ تحديث جدول RLS وملاحظة حالة migrations وقسم التصميم المستقبلي؛ إضافة أوامر CLI الحديثة (`npx supabase ...` و`--remote`).
- `tests/security-boundaries.test.ts`: إضافة تأكيدات ساكنة بأن `order_items` بلا سياسة INSERT وبأن `order_items_admin_insert` محذوفة، مع بقاء فحص `revoke insert, delete` على الجدولين.
- `package.json` / `package-lock.json`: تثبيت `supabase@3.6.0` كـdevDependency (إصدار مثبّت بدقة).
- `supabase/config.jsonc`, `supabase/.gitignore`, `supabase/README.md`: ناتج `npx supabase init` (إعداد محلي فقط). يضيف `supabase/.gitignore` استثناء `.temp` و`.branches` و`.env.local`؛ و`.gitignore` الجذر يستثني `.env*` مع إبقاء `.env.example`.
- `HANDOFF.md`: تحديث الحالة والخطوات اليدوية المتبقية (login/link/migration list/dry-run ثم db push بعد الموافقة) دون تنفيذ أي اتصال.

**الاختبارات (2026-12-16):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm run lint` | نجح |
| `npm run typecheck` | نجح |
| `npm test` | 19/19 اختباراً ناجحاً |
| `npm run build` | نجح |

**ما لم يُنفَّذ / لم يُتحقق:** لم يُنفَّذ `supabase login` أو `link` أو `migration list` أو `db push --dry-run` أو `db push`، ولم يُنشأ `.env.local`، ولم تُطبَّق أي migration على مشروع Supabase الحقيقي، ولم تُختبر RLS/Auth/Storage حياً. `order_items` لم يُنشأ له Checkout أو خدمة إنشاء طلبات (مؤجل بانتظار الموافقة).

---

### 2026-12-18 — Phase 6.1: قاعدة بيانات السلة والطلبات الذرية (محلياً)

**Commit:** `feat(db): add Phase 6 carts, returned status, idempotency, and atomic RPCs`

**التغييرات الرئيسية:**
- `supabase/migrations/20261218230000_phase6_cart_orders.sql` (جديد، إضافي بالكامل وغير مدمر — **لم يُطبَّق على السحابة بعد**):
  - إضافة قيمة `'returned'` إلى `public.order_status`.
  - إضافة `idempotency_key` (مع فهرس فريد جزئي وقيد صيغة) و`guest_access_token_hash` (SHA-256) إلى `public.orders`.
  - دالة وtrigger `orders_enforce_guest_cod_only` (`BEFORE INSERT OR UPDATE`) لمنع طلبات الزوار بغير `cod` ومنع إرفاق رمز تتبع زائر بمستخدم مسجّل، مع السماح بـ`ON DELETE SET NULL` عند حذف حساب عميل سابق.
  - جدولا `public.carts` (`carts_owner_xor`) و`public.cart_items` (بلا أسعار، فهرس فريد جزئي، trigger `validate_cart_item`) مع `revoke all` من `public, anon` وRLS كامل لـ`authenticated` على سلته فقط.
  - `public.create_order_atomic` (`security definer`, `set search_path = ''`, متاحة لـ`service_role` فقط): تحقق صارم لكل عنصر خام قبل التجميع (منع الكميات السالبة/الكسرية)، `pg_advisory_xact_lock` بنطاق مخصص، ترتيب أقفال حتمي `FOR UPDATE` لمنع deadlock، شرط `stock_quantity >= quantity` في `UPDATE`، حسابات `bigint` لمنع overflow، تجاهل أي أسعار قادمة من المتصفح، حساب الشحن من `store_settings`، وتفريغ السلة بعد قفل صفها والتحقق من ملكيتها.
  - `public.merge_guest_cart_atomic` (`security definer`, `set search_path = ''`, متاحة لـ`service_role` فقط): أقفال استشارية بترتيب ثابت، دمج البنود بحد `least(existing + guest, stock, 99)`، تخطي المنتجات غير المتاحة أو النافدة دون إفشال تسجيل الدخول، وحذف سلة الزائر في نفس المعاملة.
- `src/types/database.ts`: إضافة أنواع `CartRow`/`CartItemRow` وقيمة `'returned'` وعمودَي `orders` الجديدَين وتوقيع RPC لـ`create_order_atomic` و`merge_guest_cart_atomic`.
- `tests/migrations.test.ts`: اختبار شامل لـPhase 6.1 على PGlite بدون صلاحيات جداول افتراضية (**23/23 ناجحة**).

**الاختبارات (2026-12-18):**
| الاختبار | النتيجة |
| --- | --- |
| `npx prettier --write` / `--check` | نجح |
| `npm run lint` | نجح |
| `npm run typecheck` | نجح |
| `npm test` | **23/23 ناجحة** على PGlite |

---

### 2026-12-18 — Phase 2.7 (إغلاق): تطبيق `20261218183000_grants.sql` والاختبار الحي الكامل

**Commit:** `docs: record Phase 2.7 live Supabase verification results`

**النتائج الفعلية بعد موافقة صاحب المشروع:**
- **تطبيق migration الرابعة:** سُجّلت `20261218183000` (`grants`) في `supabase_migrations.schema_migrations` بجانب `schema` و`rls` و`storage` (4 ترحيلات إجمالاً). *(ملاحظة: انقطع اتصال Supavisor أثناء إرجاع رد `db push` رغم إتمام التطبيق على الخادم؛ تم التأكد مباشرةً عبر `db query --read-only`).*
- **التحقق من الامتيازات (`has_table_privilege`):** جميع الجداول الأحد عشر تطابق سياسات RLS بدقة (`anon` قراءة فقط للكتالوج/الإعدادات، `authenticated` بلا `INSERT`/`DELETE` على الطلبات وبنودها وإيصالاتها وملفات المستخدمين والإعدادات، و`service_role` كامل).
- **الاختبار الحي الكامل لـSupabase (`live-smoke.mjs`):** **42/42 ناجح** (بمستخدمَين مؤقتَين وكائن Storage مؤقت حُذفت جميعها بعد الاختبار):
  - `anon`: قراءة `categories` (3)، `products` (0)، `store_settings` (1)، `rpc('is_admin')` = `false`، رفض `42501` لكل الجداول الخاصة والكتابات.
  - `Auth`: إنشاء حسابَين مؤقتَين، عمل `on_auth_user_created` (`role='customer'` + تطابق الاسم والهاتف)، `signInWithPassword`، توليد رابط `recovery`، `signOut`.
  - `RLS` و`Triggers`: عزل تام بين العميلة أ والعميلة ب (قراءة وتحديث = 0 صفوف)، نجاح تعديل الاسم، رفض ترقية الدور برسالة trigger (`P0001: تغيير الدور غير مسموح`)، رفض تغيير `created_at` (`P0001`)، رفض `INSERT` المباشر على `orders`/`order_items`/`payment_proofs`/`categories` (`42501`)، ورفض تحديث `store_settings` (0 صفوف).
  - `Storage`: الـ3 buckets بالحدود الصحيحة، قراءة `product-images`/`category-images` لـ`anon`، حجب `payment-proofs` (`http_status=400` للرابط العام)، رفض رفع مباشر لـ`payment-proofs` و`product-images` من العميل، نجاح الرفع والرابط الموقّع من `service_role`، ورفض العميلة أ توقيع إيصال العميلة ب (`Object not found`).
- **البناء وفحص مسارات Next.js الحيّة:**
  - `npm run build` (متصلاً بـ`.env.local` الحي): **نجح** — توليد 19 مساراً (مع `/products/__catalog-empty__` لأن جدول `products` الحقيقي فارغ بعد).
  - فحص `.next/static`: خالٍ تماماً من `SUPABASE_SECRET_KEY`/`sb_secret_`/مساعدات الخادم.
  - فحص HTTP على `next start` (`127.0.0.1:3105`): `/`, `/abayas`, `/cosmetics`, `/accessories`, `/search`, `/api/search?q=test`, `/login`, `/register`, `/forgot-password`, `/reset-password` → `200`؛ `/account` → `307 /login?next=/account`؛ `/auth/callback` و`?code=bad` → `307 /login?error=invalid_link`؛ `/login?next=/%09/evil.com` → `200`.

**ما لم يُختبر بعد (يتطلب إجراءً يدوياً من صاحب المشروع):**
- إضافة `http://localhost:3000/auth/callback**` في **Authentication → URL Configuration → Redirect URLs** واختبار استلام بريد تأكيد/استعادة فعلي.
- إنشاء أول حساب مدير وترقيته يدوياً في SQL Editor ثم اختبار صلاحيات دور `admin` حياً.
- إدخال منتجات حقيقية وصورها في Storage، وبانتظار موافقة تصميم المرحلة السادسة (السلة والطلبات وحالة `returned` وسياسة إيصال الزائر).

---

### 2026-12-18 — Phase 2.6 + تشخيص Phase 2.7: تطبيق migrations وربط البيئة وإضافة `GRANT`s صريحة

**Commit:** `fix(db): add explicit least-privilege table grants for Supabase PG17`

**النتائج الفعلية على مشروع `AbayaBeautyStore` (`ncknmtdrbjoduxljlsii`):**
- طُبِّقت migrations الثلاثة بنجاح عبر `npx supabase db push --remote --yes`: 11 جدولاً مفعَّل عليها RLS، 6 أنواع `enum`، 8 دوال، 15 trigger (منها `on_auth_user_created`)، 23 سياسة في `public`، 10 سياسات في `storage`، 3 buckets (`product-images`/`category-images` عامّان، `payment-proofs` خاص)، وبذور `categories` (3) و`store_settings` (1).
- ملف `.env.local` موجود ومستثنى من Git (`.gitignore:34:.env*`) ويضم المتغيرات الأربعة المطلوبة؛ `SUPABASE_SECRET_KEY` محصور في `src/lib/env.server.ts`.
- **نتيجة الاختبار الحي (Phase 2.7):** **24/30 ناجح** — كشف 6 حالات فاشلة سببها الجذري واحد: `information_schema.role_table_grants` فارغ على جداول `public` في Supabase PG17، ما يرجع `42501 permission denied for table ...` حتى لـ`service_role` و`anon` على الجداول العامة. (كما أن `auth.additional_redirect_urls` على السحابة ما زال `[]` ويلزم إضافة `http://localhost:3000/auth/callback**` في لوحة Supabase).
- **الحل المحلي:** إنشاء migration جديدة `supabase/migrations/20261218183000_grants.sql` تمنح أقل صلاحيات لازمة صراحةً لـ`service_role` و`anon` و`authenticated` بما يطابق سياسات RLS دون أي `INSERT`/`DELETE` للعملاء أو الإدارة على الطلبات وبنودها وإيصالاتها. لم تُعدَّل migrations المطبَّقة سابقاً.
- **تحديث الاختبارات:** إزالة `alter default privileges ... grant all on tables` من `tests/migrations.test.ts` وإضافة `service_role` و`20261218183000_grants.sql` لمحاكاة سلوك Supabase PG17 الفعلي؛ **22/22 اختباراً ناجحاً**.
- **معاينة الدفع (`db push --dry-run --remote`):** تؤكد أن `20261218183000_grants.sql` فقط معلّقة. بانتظار موافقة صاحب المشروع لتطبيقها وإعادة الاختبار الحي.

---

### 2026-12-16 — Phase 2.5C: مراجعة وإصلاح Supabase Migrations

**Commit:** `fix(db): order profiles before is_admin and harden grants`

**الهدف:** معالجة سبب فشل `npx supabase db push --remote --yes` (`relation "public.profiles" does not exist` عند إنشاء `public.is_admin()`)، وفحص الاعتماديات وتوافق `GRANT`/`REVOKE` مع RLS في جميع ملفات migrations، والتحقق منها محلياً على قاعدة PostgreSQL نظيفة دون أي اتصال بقاعدة Supabase السحابية.

**التغييرات الرئيسية:**
- `supabase/migrations/20261215120000_schema.sql`: تقديم `create table public.profiles` قبل `create or replace function public.is_admin()` لأنها مكتوبة بـ`language sql` ويُتحقق من جسمها وقت الإنشاء؛ كما جرى التحقق من بقية الدوال والـtriggers والـforeign keys والبذور وتأكيد ترتيبها السليم بعد الجداول المرجعية.
- `supabase/migrations/20261215121000_rls.sql`: إضافة `revoke` لصلاحيات الكتابة غير المغطاة بسياسات RLS (`insert, delete` على `profiles` و`store_settings`، و`update` على `wishlist_items` لـ`anon, authenticated`)، وسحب `insert/update/delete` من `anon` على جميع الجداول المتبقية (`categories`, `products`, `product_images`, `product_variants`, `profiles`, `wishlist_items`, `orders`, `order_items`, `payment_proofs`, `store_settings`) لتوحيد طبقة الامتيازات مع سياسات RLS.
- `package.json` و`package-lock.json`: إضافة `@electric-sql/pglite@0.6.3` كـdevDependency.
- `tests/migrations.test.ts` (جديد): تشغيل migrations الثلاثة على مثيل PostgreSQL نظيف (`PGlite` مع `pgcrypto` و`pg_trgm` و`SUPABASE_SHIM` يحاكي `auth`/`storage`/`anon`/`authenticated`)، وفحص الجداول والأنواع والدوال والـtriggers والسياسات و`GRANT`/`REVOKE` والبذور، واختبار الترتيب الساكن، واختبار سلوك RLS والـtriggers فعلياً عبر أدوار `anon` و`authenticated` (عميل/عميل آخر/مدير) والخادم.
- `HANDOFF.md` و`PROJECT_CHANGELOG.md`: تحديث الحالة والاختبارات ونتائج المراجعة.

**الاختبارات (2026-12-16):**
| الاختبار | النتيجة |
| --- | --- |
| `npm run format` | نجح |
| `npm run lint` | نجح |
| `npm run typecheck` | نجح |
| `npm test` | 22/22 اختباراً ناجحاً (بما فيها تشغيل migrations واختبارات RLS/triggers على PGlite) |
| `npm run build` | نجح — 30 صفحة/مسار |

**ما لم يُنفَّذ / لم يُتحقق:** لم يُتصل بقاعدة Supabase السحابية، ولم يُنفَّذ `db push` أو `db reset` أو `migration repair`؛ كما أن Docker غير مثبت لذا لم يُختبر `supabase start`، والاختبار المحلي على PGlite استخدم shim لـ`auth` و`storage` والأدوار.

---

## د. القرارات التقنية والتصميمية المعتمدة

| # | القرار | السبب | الحالة |
| --- | --- | --- | --- |
| 1 | RTL أصلي بخصائص منطقية (`ps/pe`, `ms/me`, `start/end`) دون `left/right` | تفادي انقلاب التخطيط وأخطاء الاتجاه | معتمد |
| 2 | توكنات تصميم مركزية في `globals.css` بدل قيم متفرقة | تغيير الهوية من مكان واحد | معتمد |
| 3 | سطح وسائط موحّد (`media-frame` + `--color-media`) منفصل عن خلفية البطاقة | استقبال صور حقيقية لاحقاً دون إعادة تصميم، ومنع تلوين الصور | معتمد |
| 4 | `object-fit: contain` افتراضياً و`cover` فقط بطلب صريح (`data-fit="cover"`) | الحفاظ على نسبة الصورة ومنع القص | معتمد |
| 5 | الإبقاء على الرسوم الخطية (`ProductArt`) كصور مؤقتة لعدم توفر صور حقيقية | لا أصول مصوّرة في المستودع، ولا مصادر خارجية موثوقة | معتمد (مؤقت) |
| 6 | زر سلة ظاهر دائماً على الجوال وأسفل البطاقة، وطبقة تحويم على الحاسب | الوصول الوظيفي على اللمس دون تغطية الصورة | معتمد |
| 7 | إزالة الزخارف والظلال الثقيلة لصالح خطوط رقيقة ومساحات بيضاء | الطابع التحريري المطلوب | معتمد |
| 8 | عدم إضافة مكتبات خطوط أو حركة جديدة | المتطلبات: لا مكتبات إضافية بلا ضرورة | معتمد |
| 9 | السلة والمفضلة في الذاكرة فقط (Context) | لا قاعدة بيانات بعد؛ حالة قابلة للاستبدال | معتمد للمرحلة الحالية |
| 10 | عزل البيانات التجريبية بحاجز ESLint | منع تسرّب بيانات العرض إلى منطق المتجر | معتمد — صار على خمسة ملفات محددة (M3) |
| 11 | الإبقاء على `cacheComponents` و`partialPrefetching` مُفعّلين | إعداد Next 16 المعتمد في المشروع؛ تعطيلهما خفض للأداء | معتمد |
| 12 | عدم عرض السنة الحالية في الفوتر | تفادي خطأ prerender في Next 16 المتعلق بالوقت الحالي | معتمد |
| 13 | `typecheck` يشغّل `next typegen` أولاً | `LayoutProps<"/">` يتطلب أنواعاً مولّدة | معتمد |
| 14 | إضافة `data-scroll-behavior="smooth"` على `<html>` | توصية Next 16 عند استخدام smooth scroll | معتمد |
| 15 | وحدة بيئة مركزية (`env.ts`) + وحدة خادم محمية بـ`server-only` | منع قراءة `process.env` المتناثرة، وعزل الأسرار عن حِزَم العميل | معتمد |
| 16 | `Product` للبيانات و`ProductMedia` للعرض، و`ProductCardData` تركيبهما عبر `toProductCardData()` | ربط قاعدة البيانات لاحقاً دون تعديل مكوّنات العرض، ومنع تسرّب حقول مثل `isDemo` | معتمد |
| 17 | سياسة كاش مكتوبة: `use cache` للكتالوج العام فقط، وبيانات المستخدم والطلبات وقت الطلب خلف `Suspense` | تجنّب كاش بيانات خاصة، وتثبيت القاعدة قبل وجود استعلامات Supabase | معتمد |

| 18 | RLS مفعّل على كل الجداول، و`is_admin()` بدالة `security definer` + trigger يمنع ترقية الدور | منع العميل من قراءة/تعديل بيانات الغير أو ترقية نفسه حتى لو أخطأت سياسة مستقبلاً | معتمد |
| 19 | `orders` بلا سياسة INSERT للعميل؛ الإجماليات تُحسب في الخادم و`order_items` يحفظ نسخة الاسم/السعر/الكمية | منع التلاعب بالأسعار أو الحالات، والحفاظ على صحة الطلبات القديمة | معتمد |
| 20 | كتالوج عام بـ`use cache` و`cacheLife("hours")` ووسوم، عبر عميل anon بلا cookies؛ وبديل تجريبي فقط عند غياب إعداد Supabase | كاش آمن للبيانات العامة، ومنع خلط بيانات المستخدم أو بيانات المعاينة بالاستعلامات الحقيقية | معتمد |
| 21 | `src/proxy.ts` لتحديث جلسة `@supabase/ssr` وحماية `/account`؛ صفحات Auth ديناميكية داخل `<Suspense>` و`noindex`؛ `safeRedirectPath` للتوجيه الداخلي | حماية الجلسة مع Cache Components ومنع إعادة التوجيه المفتوح | معتمد |
| 22 | 3 buckets: `product-images`/`category-images` عامّان و`payment-proofs` خاص؛ مسار الإيصال `{user_id}/{order_id}/{file_name}`، حد 5 MB، تحقق بالبايتات السحرية، ورابط موقّع بجلسة المستخدم | فصل الصور العامة عن الإيصالات الخاصة، ومنع رفع ملفات متنكرة أو قراءتها من الغير | معتمد |
| 23 | اختبارات Node native test runner بلا مكتبة إضافية + فحص ساكن للسياسات والأسرار | تغطية التحقق والحدود الأمنية دون إضافة اعتماديات جديدة | معتمد |
| 24 | `generateStaticParams` يعيد `__catalog-empty__` عند غياب المنتجات | منع فشل Next 16 عند وجود مسار ديناميكي بقائمة فارغة | معتمد |
| 25 | لا INSERT/UPDATE/DELETE للعميل على `payment_proofs`؛ الرفع عبر خدمة خادمية بمفتاح `service role` وtrigger يفرض `pending` وحقول مراجعة `null` ومسار `{user_id}/{order_id}/{file}` | منع تزوير اعتماد الإيصال أو تجاوز تحقق الملفات عبر الرفع المباشر (C1/C2) | معتمد |
| 26 | `safeRedirectPath()` ترفض محارف التحكم U+0000–U+001F/U+007F وتتحقق من الأصل عبر `URL` | منع تجاوز `/\t/evil.com` وتحويله إلى `//evil.com` (C3) | معتمد |
| 27 | trigger `orders_enforce_totals` يربط تحديث إجماليات الطلب بمجموع `order_items` والمعادلة | منع تحديثات إدارية غير متسقة قبل بناء Checkout (M2/M14) | معتمد |
| 28 | منع الحذف الفعلي للطلبات والبنود وسجل الحالات والإيصالات (سياسات + triggers) | الحفاظ على سجل التدقيق؛ الإلغاء/الرفض عبر الحالة والأرشفة لاحقاً (M4) | معتمد |
| 29 | `created_at` غير قابل للتعديل، والمفضلة لا تقبل إلا منتجاً منشوراً ونشطاً، وmetadata تُقصّ إلى حدود المخطط | إغلاق تلاعب منخفض/متوسط دون تغيير الواجهة (M3/M5/M12) | معتمد |
| 30 | جميع دوال `security definer` بـ`search_path = ''` وتأهيل كامل للمراجع | تقليل سطح اختطاف الدوال واتباع أفضل ممارسة PostgreSQL (M13) | معتمد |
| 31 | مسار تطبيق migrations واحد (CLI أو يدوي داخل معاملة) و`storage.sql` مرة واحدة، وتوثيق `NEXT_PUBLIC_SITE_URL` وRedirect URLs بـ`**` | منع إعادة التطبيق/الفشل عند `db push` وضمان عمل روابط البريد (M7–M10) | معتمد |
| 32 | إنشاء الطلب وبنوده (`orders` + `order_items`) عبر الخادم الموثوق (`service role`) فقط؛ إزالة `order_items_admin_insert` وإبقاء INSERT مسحوباً من `anon` و`authenticated` | لا مسار إدخال مباشر للطلبات/البنود من العميل أو جلسة الإدارة؛ يمنع التلاعب بالأسعار والإجماليات ويُلغي سياسة ميتة | معتمد |
| 33 | لوحة الإدارة تعمل بجلسة الأدمن مع Supabase Server Client وRLS وتحقق خادمي `profiles.role === "admin"` في كل عملية، دون `getSupabaseAdminClient` أو `SUPABASE_SECRET_KEY` | عدم كشف مفتاح الخدمة للمتصفح والاعتماد على RLS كطبقة دفاع إضافية | معتمد |
| 34 | migration `sort_order` مستقلة وطُبِّقت على Production في 2026-12-20 بعد dry-run، والكتالوج العام لا يعتمدها في الترتيب حتى الآن | تلبية حقل ترتيب الظهور دون كسر المتجر الحي قبل موافقة التطبيق | معتمد ومطبَّق |
| 35 | منع حذف المنتج المرتبط بـ`order_items`، ومسار صور `{productId}/{uuid}.{ext}` مع تحقق ملكية، وحد 12 صورة/5 MB وJPEG/PNG/WebP | حفظ سجل الطلبات ومنع حذف/رفع ملفات خارج نطاق المنتج | معتمد |

### اقتراحات لم تُعتمد بعد

- اعتماد صور منتجات حقيقية (تصوير داخلي أو مورد) واستبدال الرسوم الخطية.
- إضافة اختبارات E2E/تكامل على مشروع Supabase حقيقي (PGTAP أو سكربت Node للـRLS) بعد توفره.
- حفظ المفضلة/السلة للمستخدم المسجّل (مؤجل مع Checkout).

---

## هـ. المشكلات والأعمال المتبقية

### المشكلات المعروفة

1. **قاعدة البيانات والمصادقة**: مشروع Supabase السحابي `ncknmtdrbjoduxljlsii` مربوط و`.env.local` موجود ومستثنى من Git؛ الترحيلات الستة مطبقة (آخرها `20261220120000_admin_product_sort_order.sql` في 2026-12-20)، وسبق اختبار Auth/RLS/Storage حياً (42/42). **لوحة إدارة المنتجات ورفع الصور اختُبرت حياً بنجاح** (إضافة/تعديل/رفع صور/نشر/إخفاء) بحسب تأكيد صاحبة المشروع 2026-12-22؛ لم يُختبر بعد التدفق الحي الكامل للسلة الدائمة (Phase 6.2) في المتصفح ولا إدخال منتجات حقيقية/صورها.
2. **البحث** أصبح عبر `/api/search` وطبقة الكتالوج (حُلَّت الحاجة لاستيراد `DEMO_PRODUCTS` داخل الواجهة).
3. **~~`ProductCardData` يخلط العرض بالبيانات~~** — حُلَّت في Phase 2.1: `Product` + `ProductMedia` مع Mapper.
4. **~~حاجز ESLint يستثني مجلدات كاملة~~** — حُلَّت في Phase 2.1: خمسة ملفات معاينة محددة فقط، ثم حُصر في `src/lib/data/demo-fallback.ts` فقط في Phase 3.
5. **بيانات التواصل في `lib/constants.ts` تجريبية**: هاتف `+967 777 000 000` وبريد `hello@al-awael.store` — تحتاج قيماً حقيقية قبل النشر.
6. **README فيه تفصيل غير دقيق**: يذكر «تسعة أقسام» بينما الصفحة الرئيسية تحتوي عشرة أقسام حالياً، ولا يعكس المراحل 2.2–5 بعد.
7. **~~تضارب تسمية مفاتيح Supabase~~** — حُلَّت في Phase 2.1: اعتُمدت `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` و`SUPABASE_SECRET_KEY`.
8. **~~لا Remote لمستودع Git~~** — ما زال قائماً: كل العمل محلي فقط.
9. **سلوك `prefers-reduced-motion`** يوقف الحركة لكنه لا يخفي أي محتوى يعتمد على الظهور التدريجي (لا يوجد حالياً محتوى كذلك).
10. **رفع الإيصالات من الواجهة ومراجعة الإيصالات في لوحة الإدارة وCheckout** غير مبنية بعد؛ Storage وسياساته وخدمة الرفع الخادمية (`payment-proof-upload.ts`) جاهزة في الكود فقط وغير مختبرة حياً. لوحة إدارة المنتجات منفصلة وملتزَمة في `ecf1ff2`، واختُبرت حياً (إضافة/تعديل/رفع صور/نشر/إخفاء).
11. **المصادقة تحتاج ضبط عناوين إعادة التوجيه** في لوحة Supabase (Site URL + Redirect URLs) قبل أن تعمل روابط البريد. **حساب الأدمن الحالي مؤكد:** استعلام قراءة فقط على Production أظهر `auth_users=1` و`profiles=1` و`admins=1` والملف الشخصي الوحيد «أحمد مطهر خالد» بدور `admin`؛ لا حاجة لترقية جديدة حالياً.
12. **`products.sort_order` مطبَّق سحابياً**: migration `20261220120000_admin_product_sort_order.sql` طُبِّقت على Production (العمود + الفهرس + القيد). الكتالوج العام `src/lib/data/catalog.ts` لا يزال لا يستخدم `sort_order` في الترتيب (خطوة لاحقة اختيارية).

### الأعمال المؤجلة

- Checkout وإنشاء الطلبات (منها رفع الإيصالات وواجهته)، والدفع، وتتبع الطلب، ولوحة إدارة الطلبات/الإيصالات، والإشعارات — **بانتظار مراجعة التصميم والموافقة**.
- حفظ المفضلة للمستخدم في قاعدة البيانات (السلة أصبحت دائمة في Phase 6.2).
- ربط النشرة البريدية بخدمة حقيقية (النموذج يعمل واجهياً فقط).
- إضافة صفحة `wishlist` مستقلة أو مزامنة المفضلة مع الحساب.

### التحسينات المقترحة (غير معتمدة)

- ربط استعلامات الكتالوج العام وترتيبها بعمود `sort_order` (بعد أن طُبِّق سحابياً).
- نقل صور المنتجات إلى `next/image` مع `sizes` مناسبة عند توفر الصور (قائمة الإدارة تستخدمه؛ مدير الصور يستخدم `<img>` للمعاينات).
- إضافة `loading="lazy"` و`decoding="async"` لصور العرض الثقيلة.
- إضافة فهرس بحث أفضل (تطبيع الهمزات والتشكيل) عند بناء البحث الحقيقي.
- مراجعة أداء الصفحة الرئيسية عند إضافة صور حقيقية (وزن الصور هو الخطر الأكبر).

### متطلبات تنتظر موافقة صاحب المشروع

- بيانات التواصل الحقيقية (هاتف، واتساب، بريد، عنوان، ساعات العمل).
- ~~قرار بدء المرحلة 2.1 قبل المرحلة 2 أو تأجيلها~~ — **حُسم:** أُنجزت Phase 2.1، ثم المراحل 2.2–5.
- ~~**الموافقة على بدء المرحلة 2 (Supabase)**~~ — أُنجز الكود والمشروع السحابي مربوط.
- ~~**الموافقة على تطبيق migration `20261220120000_admin_product_sort_order.sql` وعلى Commit تغييرات لوحة إدارة المنتجات**~~ — أُنجزت: Commit `ecf1ff2` والمigration مطبقة على Production في 2026-12-20.
- **الموافقة على تصميم وبدء مرحلة Checkout/الطلبات/الدفع** — لم يبدأ أي عمل عليها (Phase 6.3).
- اعتماد الصور/التصوير للمنتجات.
- اعتماد نص «قصتنا» والأرقام التسويقية (120+ قطعة، 400+ عميلة، 4.9) أو تعديلها لتصبح واقعية قبل النشر.
- ضبط Redirect URLs في لوحة Supabase (Site URL + Redirect URLs) فقط؛ حساب الأدمن الحالي مؤكد بدور `admin`.

---

## و. حالة المشروع الحالية

| البند | الحالة |
| --- | --- |
| آخر مرحلة مكتملة | **لوحة إدارة المنتجات ورفع الصور + رابط الوصول إليها** (ملتزَمة في `ecf1ff2`، 58/58 اختباراً، migration `sort_order` مطبقة على Production ومُتحقق منها، ورابط «إدارة المتجر» ظاهر للأدمن فقط، واختُبرت حياً بنجاح: إضافة/تعديل/رفع صور/نشر/إخفاء) + **إصلاح `Date.now()` في `/account`** (مُلتزَم في Commit هذه الدفعة)؛ قبلها **Phase 6.2 — السلة الدائمة** ملتزمة في `0a2ae30` |
| آخر تعديل منفَّذ | Commit هذه الدفعة: إظهار رابط «إدارة المتجر» للأدمن في الهيدر وقائمة الجوال وصفحة الحساب مع اختبار `tests/admin-nav.test.ts` + إصلاح `Date.now()` عبر `await connection()` في `getCurrentUser()` مع اختبار `tests/session-request-time.test.ts` + تحديث التوثيق |
| آخر Commit برمجي | `ecf1ff2` — `feat(admin): add product management and image uploads` (والدفعة الحالية `feat(admin): add admin navigation and fix session prerendering`) |
| آخر Commit توثيقي | `ecf1ff2` (يتضمن توثيق لوحة الإدارة قبل التطبيق)؛ توثيق إصلاح `Date.now()` ورابط الإدارة مضمّن في Commit هذه الدفعة |
| حالة Git | نظيفة بعد Commit هذه الدفعة الذي يشمل: `src/lib/supabase/server.ts`، `src/components/layout/admin-nav.tsx`، `src/components/layout/site-header.tsx`، `src/components/layout/mobile-menu.tsx`، `src/app/layout.tsx`، `src/app/account/page.tsx`، `tests/session-request-time.test.ts`، `tests/admin-nav.test.ts`، `HANDOFF.md`، `PROJECT_CHANGELOG.md`، `docs/CACHING.md`، `docs/DATABASE.md` |
| الاختبارات | `npm test` (**58/58**: منها 3 اختبارات لرابط الإدارة) + `format`/`lint`/`typecheck`/`build` ناجحة (24 صفحة/مسار) |
| Migration | `20261220120000_admin_product_sort_order.sql` مطبقة على Production `ncknmtdrbjoduxljlsii` (عمود `products.sort_order` + فهرس `products_sort_order_idx` + قيد `products_sort_order_non_negative`) |
| الخطوة التالية | ضبط Redirect URLs في لوحة Supabase؛ اختبار السلة الحية وبقية حالات الإدارة المتقدمة (حذف مرتبط بالطلبات/حذف واستبدال الصور)؛ ثم عرض تصميم Phase 6.3+ (Checkout/الطلبات/الدفع) |

---

## قواعد تحديث هذا الملف

1. أي دفعة تعديلات تنتهي بتحديث هذا الملف **قبل** إعلان الاكتمال.
2. لا يُسجَّل تغيير لم يُنفَّذ، ولا يُسجَّل اختبار كـ«ناجح» إن لم يُشغَّل فعلياً.
3. يُربط كل إدخال برقم Commit إن وُجد؛ وإن لم يوجد يُذكر ذلك صراحةً.
4. الإدخالات القديمة لا تُحذف ولا تُعاد كتابتها؛ التصحيح يكون بإدخال جديد يوضّح التغيير.
5. التواريخ بصيغة `YYYY-MM-DD` والعناوين مرتبة، وتُذكر الملفات المضافة/المعدلة/المحذوفة.
6. عند تعارض السجل مع الكود، يُتحقق من Git والملفات ثم يُصحَّح السجل في إدخال جديد.
7. يُحدَّث قسم «حالة المشروع الحالية» في كل مرة، مع الحفاظ على بقية السجل.
