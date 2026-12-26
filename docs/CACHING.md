# قواعد التخزين المؤقت — Cache Components

> مرجع عملي لـ Next.js 16 في متجر الصيني للعبايات. يُقرأ قبل إضافة أي جلب بيانات من Supabase.
> **آخر تحديث:** 2026-12-26

## 1. الإعداد الحالي

`next.config.ts` يفعّل:

```ts
cacheComponents: true;
partialPrefetching: true;
```

- **لا تُعطَّل** هذه الإعدادات ولا يُضاف `experimental.ppr`؛ Partial Prerendering هو السلوك الافتراضي معها.
- Data fetching ديناميكي افتراضياً، والتخزين اختياري عبر `use cache`.
- Cache Components يعمل على Node.js فقط؛ لا تُضاف إعدادات `runtime` على مستوى المقاطع.
- الهدف: هيكل HTML ثابت يُخدَم فوراً، مع أجزاء ديناميكية تُبَثّ (streaming) عند الحاجة.

## 2. تصنيف بيانات المتجر

| نوع البيانات | أمثلة | القاعدة |
| --- | --- | --- |
| كتالوج عام | المنتجات، الأقسام، الأسعار المعروضة، المحتوى التعريفي | `use cache` + `cacheLife` + `cacheTag` |
| بيانات مرتبطة بالمستخدم | الحساب، المفضلة المحفوظة، عناوين الشحن | لا تُخزَّن في كاش السيرفر العام |
| بيانات الطلب | السلة، الطلبات، حالة الدفع، الإيصالات | تُقرأ وقت الطلب دائماً، داخل حدود `<Suspense>` |
| مخزون حساس | الكمية المتاحة عند إتمام الشراء | يُتحقق منه وقت الطلب/المعاملة، لا من كاش قديم |
| SEO والميتاداتا | `robots`، `sitemap`، Open Graph | ثابتة أو محسوبة من إعداد الموقع |

## 3. متى نستخدم `use cache`

استخدمها عندما تكون البيانات **عامة ومشتركة بين الزوار** وتغيّرها غير متكرر:

```ts
import { cacheLife, cacheTag } from "next/cache";

export async function getProductsByCategory(category: DepartmentSlug) {
  "use cache";
  cacheLife("hours");
  cacheTag("products", `products:${category}`);

  return db.products.findMany({ where: { category } });
}
```

شروط أساسية:

- الدالة أو المكوّن **async**.
- المدخلات والمخرجات قابلة للتسلسل (بدون دوال أو كائنات class).
- حدّد `cacheLife` صراحةً في كل نطاق (`minutes` / `hours` / `days` / `max`).
- أضف `cacheTag` لأي بيانات ستُعدَّل من لوحة الإدارة لاحقاً.

### إبطال الكاش بعد التعديل

```ts
"use server";

import { updateTag } from "next/cache";

export async function updateProduct(id: string, data: ProductInput) {
  await db.products.update({ where: { id }, data });
  updateTag("products");
}
```

- `updateTag` داخل Server Action: إبطال فوري مع رؤية التحديث في نفس الطلب.
- `revalidateTag`: إبطال عام عبر الطلبات.
- لا تُستدعى أدوات الإبطال داخل نطاق `use cache` نفسه.

## 4. متى نتجنب التخزين المؤقت

- بيانات المستخدم أو الجلسة أو السلة أو المفضلة أو الطلبات.
- أي شيء يعتمد على `cookies()` أو `headers()` أو `searchParams` داخل نطاق مخزَّن.
- التحقق النهائي من المخزون أو السعر عند إتمام الشراء.
- نتائج بحث مخصصة لكل مستخدم أو تصفية لحظية.

## 5. وقت الطلب و`<Suspense>`

مع `cacheComponents`، قراءة `cookies()` أو `headers()` أو `searchParams` خارج حد `<Suspense>` تمنع prerender المسار (وقد تفشل أثناء البناء). ضع الجزء الديناميكي داخل حد واضح:

```tsx
import { Suspense } from "react";
import { cookies } from "next/headers";

export default function CartPage() {
  return (
    <Suspense fallback={<CartSkeleton />}>
      <CartSummary />
    </Suspense>
  );
}

async function CartSummary() {
  const sessionId = (await cookies()).get("session")?.value;
  const cart = await getCart(sessionId);
  return <CartView cart={cart} />;
}
```

### تمرير القيم إلى نطاق مخزَّن

`use cache` لا يستطيع قراءة `cookies()` أو `headers()`. اقرأ القيمة خارج النطاق ومرّرها كوسيط — تصبح جزءاً من مفتاح الكاش:

```ts
async function CustomerName() {
  const userId = (await cookies()).get("uid")?.value;

  return <ProfileName userId={userId} />;
}

async function ProfileName({ userId }: { userId?: string }) {
  "use cache";
  cacheLife("hours");
  return <span>{await getDisplayName(userId)}</span>;
}
```

### `use cache: private` — استثناء محدود

استخدمها فقط عندما يتعذّر فصل قراءة الطلب عن النطاق المخزَّن. النتيجة تبقى في المتصفح ولا تُخزَّن على السيرفر، ولا تُحسب ضمن الهيكل الثابت. ليست بديلاً عن تصميم سليم للبيانات.

## 6. قواعد خاصة بهذا المشروع

1. لا أسرار ولا مفاتيح في أي مكوّن أو دالة مخزَّنة؛ تُقرأ عبر `src/lib/env.server.ts` فقط.
2. لا `Date.now()` أو `new Date()` أثناء prerender؛ تُحسب تواريخ العرض وقت الطلب أو من مصدر بيانات ثابت.
3. لا تعطّل `cacheComponents` أو `partialPrefetching` لحل مشكلة محلية؛ استخدم حدود `Suspense` أو `use cache` حسب نوع البيانات.
4. أي دالة جديدة تلمس Supabase يجب أن تحدد سياستها بوضوح: `use cache` + وسوم، أو قراءة وقت الطلب.
5. صفحات المعاينة الحالية تعتمد بيانات تجريبية محلية ولا تستخدم `use cache`؛ تبقى ثابتة كما هي.

## 7. الحالة الحالية (حتى المراحل 1–3 فوق `b31b8b1`)

- **المشروع السحابي مربوط** (`.env.local` محلي ومستثنى من Git)؛ عند غياب `NEXT_PUBLIC_SUPABASE_URL` و`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` يُسمح بالرجوع إلى بيانات المعاينة في `src/data/demo` عبر `src/lib/data/demo-fallback.ts` **في التطوير والاختبار فقط** بواسطة `isDemoFallbackAllowed()` (`src/lib/data/demo-mode.ts`). في بيئة `production` يُمنع الرجوع الصامت إلى Demo وتُعاد قوائم فارغة/`null`.
- **الكتالوج العام** في `src/lib/data/catalog.ts`: استعلامات Supabase ملفوفة بـ`use cache` + `cacheLife("hours")` + `cacheTag` (الوسوم الفعلية: `catalog`، `products`، `categories`، `product:<slug>`، `featured`، `new-arrivals`)، وتعمل على عميل anon بلا cookies (`src/lib/supabase/catalog.ts`) حتى تبقى قابلة للتخزين. الصفحات `/abayas`، `/products/[slug]`، `/search` والصفحة الرئيسية (`Departments`/`FeaturedProducts`/`NewArrivals`) تستخدم هذه الطبقة، وكل استعلامات الكتالوج العامة مقيّدة بقسم `abayas`؛ أُزيلت مسارات `/cosmetics` و`/accessories`.
- **البحث الحيوي** عبر `/api/search` (Route Handler ديناميكي) يقرأ `getCatalogProducts()` بدلاً من `DEMO_PRODUCTS` داخل الواجهة؛ نافذة البحث في `search-dialog.tsx` تستدعي الـAPI مع debounce و`AbortController`.
- **السلة والطلب عبر واتساب (Phase 6.2 + المرحلة 2):** مسار `GET /api/cart` ديناميكي ويستدعي `await connection()` ويعيد `Cache-Control: private, no-store`؛ لا تدخل السلة في `use cache`. بناء رسالة ورابط واتساب (`src/lib/cart/whatsapp.ts`) دوال نقية في العميل بلا كاش وبلا اتصال بقاعدة البيانات أو إنشاء طلب أو خصم مخزون.
- **بيانات المستخدم** (الحساب، الجلسة، المفضلة المحفوظة لاحقاً، الطلبات، الإيصالات) محلية/ديناميكية ولا تدخل `use cache`: `proxy.ts` يحدّث جلسة Supabase عبر cookies، وصفحة `/account` تقرأ المستخدم والملف الشخصي داخل `<Suspense>` بلا تخزين مؤقت. `getCurrentUser()` في `src/lib/supabase/server.ts` يستدعي `await connection()` قبل `supabase.auth.getUser()` لأن `@supabase/auth-js` يقارن انتهاء الجلسة بـ`Date.now()`؛ هذا يمنع خطأ `unstable value Date.now()` أثناء prerender/التحقق من التنقل ويُبقي القراءة وقت الطلب لكل من `/account` و`/admin/*`. رابط «إدارة المتجر» في `RootLayout` يُقرأ أيضاً داخل `<Suspense fallback={null}>` عبر `AdminHeaderLink`/`AdminMobileMenuItem` (كلاهما خادمي ويستدعي `getAdminContext()`)، فيبقى الهيكل الثابت مخزّناً وتُحقن الفتحة الديناميكية وقت الطلب فقط للأدمن؛ لذلك تظهر الصفحات العامة كـPartial Prerender (◐). صفحات `/login`، `/register`، `/forgot-password`، `/reset-password` تستخدم Server Actions وتحتاج حدود `<Suspense>` عند قراءة `searchParams`.
- **لوحة إدارة المنتجات والأقسام:** كل الصفحات والخدمات الإدارية وقت الطلب (جلسة الأدمن + RLS) بلا `use cache`؛ قراءة `cookies()`/`searchParams`/`params` داخل `<Suspense>`. أي تعديل ناجح على منتج أو صوره أو قسم يستدعي `revalidateCatalogCache()` في `src/lib/admin/cache.ts` الذي يبطل الوسوم `catalog`، `products`، `categories`، `featured`، `new-arrivals` و`product:<slug>` بالـslug القديم والجديد عبر `revalidateTag(tag, "max")`، ثم `revalidatePath("/admin/products")` و`revalidatePath("/admin")`. صفحة تعديل المنتج تصدّر `export const instant = false` لأنها مسار ديناميكي يعتمد على `params` مع `usePathname` في `CartProvider` الجذري (Next 16 blocking-prerender-client-hook).
- **لوحة إدارة الطلبات اليدوية (المرحلة 3 — محلياً):** مسارات `/admin/orders` و`/admin/orders/new` و`/admin/orders/[id]` ديناميكية بالكامل وقت الطلب بجلسة الأدمن وRLS داخل `<Suspense>` وبلا `use cache`؛ و`src/app/admin/orders/[id]/page.tsx` تصدّر `export const instant = false` لأنها تعتمد على `params`. خدمة الطلبات (`src/lib/admin/orders.ts`) لا تستدعي `revalidateCatalogCache()` لأنها لا تعدّل بيانات الكتالوج؛ بل يعتمد تحديث القائمة والتفاصيل بعد إنشاء الطلب أو تغيير حالته على `router.refresh()`.
- **حالة البناء:** آخر بناء ناجح موثق كان قبل المرحلة 3 (**37 مساراً** في وضع المعاينة المحلي بتعطيل متغيرات Supabase العامة). لم يُشغَّل `npm run build` في المرحلة 4B-2A لوجود `.env.local` محلياً، حيث يحمّله Next.js تلقائياً أثناء البناء فلا يمكن ضمان عدم قراءة الأسرار أو عدم الاتصال بـSupabase Production دون تعديل ملفات البيئة. migration `20261220120000_admin_product_sort_order.sql` مطبقة على Production (2026-12-20)، بينما `20261222100000_catalog_redesign_phase1.sql` و`20261226120000_admin_orders.sql` محليتان فقط.

## 8. مراجع

- `use cache`: `node_modules/next/dist/docs/app/api-reference/directives/use-cache.md`
- `cacheComponents`: `node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md`
- `use cache: private`: `node_modules/next/dist/docs/app/api-reference/directives/use-cache-private.md`
- الكاش والمصادقة: `node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md`
