# HANDOFF — سياق تسليم مشروع الأوائل

> اقرأ هذا الملف أولاً قبل أي عمل. الغرض منه أن يستأنف أي مساعد أو مطور جديد العمل من آخر نقطة موثّقة دون قراءة محادثات سابقة.
> **آخر تحديث:** 2026-12-15 · **الفرع:** `main` · **آخر Commit:** `5bd0dd8` — chore(phase-2): prepare architecture for Supabase

---

## 1. تعريف المشروع

| البند | القيمة |
| --- | --- |
| اسم المشروع | AbayaBeautyStore |
| الاسم التجاري | الأوائل |
| الفكرة | متجر إلكتروني عربي (RTL) لمالك واحد، يجمع العبايات الراقية ومستحضرات التجميل الأصلية والإكسسوارات التي تُكمل الإطلالة |
| الأقسام | العبايات `/abayas` · مستحضرات التجميل `/cosmetics` · الإكسسوارات `/accessories` |
| العملة | الريال اليمني (YER) — أسعار صحيحة بلا كسور |
| حالة البيانات | **تجريبية بالكامل** في `src/data/demo` ومعزولة بحاجز ESLint — لا قاعدة بيانات |
| السلة/المفضلة/البحث | تعمل في الذاكرة فقط (React Context)، تُفقد عند إعادة التحميل |
| حالة النشر | محلي فقط، لا نطاق ولا Remote على Git |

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
| الخطوط | Tajawal (نص) + Cairo (عناوين) عبر `next/font/google` |

**إعدادات Next المهمة (لا تُعطَّل):** `cacheComponents: true` و`partialPrefetching: true` في `next.config.ts`.

---

## 2. الحالة الحالية

| البند | الحالة |
| --- | --- |
| المرحلة الحالية | Phase 2.1 مكتملة — الخطوة التالية **Phase 2 (Supabase)** بانتظار موافقة صاحب المشروع |
| المراحل المكتملة | 0 (`58dc2ea`) · 1 (`a11984f`) · إعادة التصميم (`730ede6`) · التوثيق (`b646b9d`، `da808aa`، `a61b35e`) · Phase 2.1 (`5bd0dd8`) |
| المراحل التي لم تبدأ | Phase 2 (Supabase وقاعدة البيانات والمصادقة) |
| آخر Commit | `5bd0dd8` — chore(phase-2): prepare architecture for Supabase |
| الفرع | `main` |
| حالة Git | working tree clean بعد إيداع دفعة Phase 2.1 — لا تعديلات ولا ملفات غير متتبَّعة |
| الاختبارات الأخيرة | `format` + `lint` + `typecheck` + `build` على حالة Phase 2.1 — **كلها ناجحة** (2026-12-15) |
| ناتج البناء | 7 مسارات (الرئيسية، 3 أقسام، robots، sitemap، 404) و9 صفحات ثابتة |
| تحقق يدوي سابق | الرئيسية والأقسام على 1440px و390px، السلة/المفضلة/البحث/قائمة الجوال، لا أخطاء كونسول ولا تجاوز أفقي |

---

## 3. آخر الأعمال المنفذة

### ملخص Phase 2.1 — تحضير المعمارية (`5bd0dd8`)

- **البيئة:** `src/lib/env.ts` (عام، متحقَّق) و`src/lib/env.server.ts` (`server-only` للأسرار)؛ `site.ts` صار يقرأ `SITE_URL` منها. `.env.example` يستخدم `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` و`SUPABASE_SECRET_KEY`، والتطبيق يعمل دون أي قيمة.
- **النموذج:** `Product` (تجاري) + `ProductMedia` (`art`/`tone`) و`ProductCardData` تركيبهما، مع `toProductCardData()` عند حدود الواجهة — لا تغيير بصري.
- **العزل:** استثناءات ESLint على خمسة ملفات معاينة محددة فقط.
- **الكاش:** `docs/CACHING.md` يوثّق `cacheComponents`/`use cache`/`Suspense` دون تغيير الإعدادات.

| الملف | الدور |
| --- | --- |
| `src/lib/env.ts` · `src/lib/env.server.ts` | قراءة وتحقق المتغيرات العامة/السرية |
| `src/lib/product-mapper.ts` | تحويل `Product` + `ProductMedia` إلى `ProductCardData` |
| `src/types/domain.ts` | `Product` / `ProductMedia` / `ProductCardData` |
| `docs/CACHING.md` | سياسة التخزين المؤقت |

### ملخص إعادة التصميم (`730ede6`)

- **سطح وسائط موحّد** لكل صور المنتجات: خلفية عاجية دافئة محايدة، منفصلة عن خلفية الصفحة، قابلة للتحكم من `--color-media` / `--color-media-deep` / `--color-card` في `globals.css`.
- الصور تُعرض `object-fit: contain` افتراضياً، و`cover` فقط عند `data-fit="cover"` — بلا فلاتر أو تلوين.
- **بطاقات منتجات أنظف:** بلا إطار أو ظل، صورة 4:5، تدرّج بصري: تصنيف ← اسم ← تقييم ← سعر ← ألوان. زر السلة عند التحويم على الحاسب، وزر واضح أسفل البطاقة على الجوال.
- **هيرو تحريري:** لوحة عباية كبيرة + بطاقة تجميل صغيرة متراكبة (القسمان معاً)، نص مختصر، وصف، CTA أساسي ورابط ثانوي.
- تهدئة بقية الأقسام: حذف الزخارف والظلال الثقيلة لصالح خطوط رقيقة ومساحات بيضاء، وتبسيط الهيدر والفوتر.
- صفحات الأقسام: بانر رسم كبير 16:10 بجانب العنوان (وفوقه على الجوال) بدل مساحة فارغة.
- التنبيهات (Toasts) بألوان الهوية بدل الأخضر الافتراضي.

### الملفات الأساسية المعدّلة (إعادة التصميم)

| الملف | الدور |
| --- | --- |
| `src/app/globals.css` | توكنات التصميم + `media-frame` + `container-page` + الحركات + `prefers-reduced-motion` |
| `src/app/layout.tsx` | RTL، الخطوط، Providers، الهيدر/الفوتر، `Toaster`، `data-scroll-behavior` |
| `src/app/page.tsx` | تركيب أقسام الرئيسية العشرة |
| `src/components/product/{product-card,product-art,product-grid}.tsx` | بطاقة المنتج وسطح الصورة |
| `src/components/home/*` | أقسام الصفحة الرئيسية |
| `src/components/catalog/category-preview.tsx` | صفحات الأقسام |
| `src/components/layout/{site-header,site-footer,announcement-bar}.tsx` | الهيكل العام |
| `src/components/ui/section-heading.tsx` | ترويسة الأقسام المشتركة |
| `src/lib/constants.ts` | `STORE`, `DEPARTMENTS`, `NAV_LINKS`, `FOOTER_LINKS`, `ANNOUNCEMENTS` |
| `src/types/domain.ts` · `src/data/demo/*` | الأنواع والبيانات التجريبية |

### القرارات التصميمية المعتمدة

1. RTL أصلي بخصائص منطقية (`ps/pe`, `ms/me`, `start/end`) — لا `left/right`.
2. توكنات مركزية في `globals.css`؛ تغيير الهوية من مكان واحد.
3. سطح وسائط موحّد منفصل عن البطاقة → جاهز لصور حقيقية دون إعادة تخطيط.
4. `contain` افتراضياً للحفاظ على نسبة المنتج، و`cover` بطلب صريح فقط.
5. رسوم خطية (`ProductArt`) كصور مؤقتة لعدم توفر تصوير حقيقي.
6. زر السلة ظاهر دائماً على الجوال (تحت السعر) ولا يغطي الصورة.
7. لا مكتبات خطوط أو حركة جديدة؛ الحركة خفيفة وتحترم `prefers-reduced-motion`.
8. السلة/المفضلة في الذاكرة فقط إلى حين بناء طبقة البيانات.

### حالة `PROJECT_CHANGELOG.md`

- **موجود** في جذر المشروع، ويوثّق المراحل 0 و1 وإعادة التصميم ونظام التوثيق وPhase 2.1، مع القرارات والمشكلات والحالة.
- **مُودَع في Git**: أُنشئ وأُضيف في `b646b9d` / `da808aa`، وصُحّحت حالته في `a61b35e`، وأُضيف إدخال Phase 2.1 في `5bd0dd8`.
- عند أي تعارض بينه وبين الكود: تحقق من Git والملفات، ثم صحّح في إدخال جديد.

---

## 4. الخطوة التالية: Phase 2 (Supabase)

> **Phase 2.1 (تحضير المعمارية) أُنجزت.** لا تبدأ Phase 2 (قاعدة البيانات والمصادقة) دون موافقة صاحب المشروع.

### ما أُنجز في Phase 2.1

- **M1 — البيئة:** `src/lib/env.ts` يقرأ ويتحقق من المتغيرات العامة (`NEXT_PUBLIC_*`)، و`src/lib/env.server.ts` محمي بـ`server-only` للأسرار. `.env.example` يستخدم أسماء Supabase الحديثة (`PUBLISHABLE_KEY` / `SECRET_KEY`)، والتطبيق يعمل دون أي إعداد.
- **M2 — نموذج المنتج:** فُصل `Product` (بيانات تجارية) عن `ProductMedia` (خصائص عرض مؤقتة)، و`ProductCardData = Product & ProductMedia`، مع Mapper في `src/lib/product-mapper.ts` يُستدعى عند حدود الواجهة. **لا تغيير بصري.**
- **M3 — عزل البيانات التجريبية:** استثناءات ESLint صارت خمسة ملفات معاينة محددة بدل مجلدات كاملة.
- **M4 — قواعد الكاش:** `docs/CACHING.md` يوثّق `cacheComponents` و`use cache` وحدود `Suspense` وتصنيف بيانات الكتالوج مقابل بيانات المستخدم.

### ⚠️ ما لم يبدأ بعد

- **Supabase وقاعدة البيانات والمصادقة:** لا حزمة مثبّتة، ولا `.env.local`، ولا مشروع Supabase، ولا جداول أو RLS أو Storage.
- لوحة الإدارة والطلبات والدفع ورفع الإيصالات — كلها مؤجلة.

**التالي:** انتظار موافقة صاحب المشروع على بدء Phase 2.

---

## 5. قواعد العمل

1. العمل **مرحلة بمرحلة**، وبدفعات صغيرة قابلة للمراجعة.
2. **لا إعادة بناء من الصفر**: المشروع قائم على Next.js/React/TS/Tailwind مع RTL وسلة ومفضلة وبحث — تُحسَّن ولا تُستبدل.
3. **اقرأ الملفات قبل تعديلها** (وقرأ توثيق Next 16 داخل `node_modules/next/dist/docs/` قبل أي API جديد).
4. **لا تنفّذ تغييرات خارج نطاق المهمة**، ولا تحذف ميزة قائمة.
5. **حدّث `PROJECT_CHANGELOG.md`** بعد كل دفعة تعديلات وقبل إعلان الاكتمال.
6. **شغّل الاختبارات المناسبة**: `npm run format` → `npm run lint` → `npm run typecheck` → `npm run build` (أوقف خادم التطوير قبل البناء).
7. **لا تنشئ Commit** قبل التأكد من `git status` وأن الشجرة كانت نظيفة قبل بدء العمل وبعد نجاح الاختبارات.
8. **لا تنتقل إلى مرحلة جديدة دون موافقة صاحب المشروع.**
9. الأسرار في `.env.local` فقط — لا مفاتيح ولا بيانات حقيقية داخل المستودع.
10. بيانات التواصل والأرقام التسويقية في `lib/constants.ts` **تجريبية** ولا تُنشر كما هي.

---

## 6. بيئة التشغيل والمراجع السريعة

### خريطة الملفات

| المسار | المحتوى |
| --- | --- |
| `src/app/` | المسارات: `page.tsx` (الرئيسية)، `abayas/`، `cosmetics/`، `accessories/`، `layout.tsx`، `globals.css`، `not-found.tsx`، `robots.ts`، `sitemap.ts` |
| `src/components/home/` | أقسام الصفحة الرئيسية العشرة |
| `src/components/product/` | `product-card`، `product-art`، `product-grid`، أزرار السلة والمفضلة |
| `src/components/layout/` | الهيدر، الفوتر، شريط الإعلان، القوائم والأدراج، النشرة |
| `src/components/catalog/` | `category-preview` (صفحات الأقسام) و`search-dialog` |
| `src/components/cart/` · `wishlist/` | سياق السلة والمفضلة (Context في الذاكرة) |
| `src/components/ui/` | مكوّنات أساسية (زر، شارة، إدخال، تقييم، حوار، درج، أكورديون، ترويسة قسم) |
| `src/data/demo/` | 12 منتجاً تجريبياً — **محظور استيرادها خارج واجهات المعاينة** |
| `src/lib/` | `env.ts` (بيئة عامة مُتحقَّقة)، `env.server.ts` (أسرار + `server-only`)، `product-mapper.ts`، `constants.ts`، `site.ts`، `utils.ts` |
| `src/types/` | `domain.ts` (`Product` / `ProductMedia` / `ProductCardData`) و`server-only.d.ts` |
| `public/patterns/` | زخارف SVG مستخدمة في الخلفيات |
| `docs/CACHING.md` | قواعد `cacheComponents` و`use cache` و`Suspense` |

### ملاحظات بيئة محلية

- التشغيل: `npm run dev` ثم `http://localhost:3000`. لا حاجة إلى `.env.local` حالياً: كل متغيرات Supabase اختيارية، والتطبيق يعمل دونها.
- **أوقف خادم التطوير قبل `npm run build`** لتفادي تعارض ملفات `.next`.
- على Windows/PowerShell قد يكون `PATH` قديماً: أضف `C:\Program Files\nodejs` و`C:\Program Files\git\cmd` عند الحاجة.
- التحقق البصري محلي فقط: نافذة المتصفح في بيئة العمل ~912px، لذا استخدم iframe بعرض 1440/390 لفحص نقاط التوقف. في iframe قد تُرسم حالة media query قديمة؛ اعتمد على قياسات DOM عند الشك.

### مشكلات معروفة (مختصر — التفاصيل في السجل، قسم هـ)

- بيانات التواصل في `src/lib/constants.ts` تجريبية (هاتف/بريد/عنوان/ساعات) ولا تُنشر كما هي.
- البحث في `search-dialog.tsx` يقرأ `DEMO_PRODUCTS` مباشرة، بلا API.
- `README.md` يذكر «تسعة أقسام» والصحيح عشرة.
- لا Remote على Git، و`embla-carousel-react` وأصول Next الافتراضية غير مستخدمة.
- لم يبدأ Supabase: لا جداول ولا مصادقة ولا سلة دائمة.

---

## 7. تعليمات استئناف العمل

1. اقرأ `HANDOFF.md` (هذا الملف) أولاً.
2. اقرأ `PROJECT_CHANGELOG.md` لمعرفة تاريخ التعديلات والقرارات والأسباب، و`docs/CACHING.md` قبل أي عمل على جلب البيانات.
3. افحص الحالة الفعلية: `git log --oneline -5`، `git status --short`، ثم الملفات التي ستعمل عليها.
4. لا تطلب من صاحب المشروع إعادة شرح ما هو موثّق هنا أو في السجل؛ اطلب فقط القرارات غير المحسومة (مثل بيانات التواصل الحقيقية).
5. **Phase 2.1 مكتملة.** لا تبدأ Phase 2 (Supabase) إلا بموافقة صاحب المشروع.
6. عند اكتمال كل بند: حدّث `PROJECT_CHANGELOG.md` وقسم «الحالة الحالية» هنا، ثم أبلغ بما نُفِّذ وما لم يُتحقق منه.

### أوامر سريعة للتحقق

```bash
git log --oneline -5
git status --short
npm run lint
npm run typecheck
npm run build
npm run dev        # http://localhost:3000
```
