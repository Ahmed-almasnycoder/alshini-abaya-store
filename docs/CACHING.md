# قواعد التخزين المؤقت — Cache Components

> مرجع عملي لـ Next.js 16 في متجر الأوائل. يُقرأ قبل إضافة أي جلب بيانات من Supabase.
> **آخر تحديث:** 2026-12-15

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

## 7. الحالة الحالية

- لا يوجد اتصال بقاعدة بيانات، ولا استعلامات تحتاج تخزيناً بعد.
- الصفحات الحالية تُبنى ثابتة (static) بالكامل.
- عند بدء المرحلة 2: يُطبَّق هذا التصنيف على استعلامات الكتالوج، وتبقى السلة والطلبات وقت الطلب خلف `Suspense`.

## 8. مراجع

- `use cache`: `node_modules/next/dist/docs/app/api-reference/directives/use-cache.md`
- `cacheComponents`: `node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md`
- `use cache: private`: `node_modules/next/dist/docs/app/api-reference/directives/use-cache-private.md`
- الكاش والمصادقة: `node_modules/next/dist/docs/app/guides/authentication-with-cache-components.md`
