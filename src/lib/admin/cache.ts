import "server-only";

import { revalidatePath, revalidateTag } from "next/cache";

const CATALOG_TAGS = ["catalog", "products", "categories", "featured", "new-arrivals"] as const;

/**
 * إبطال كاش الكتالوج بعد أي تعديل إداري على المنتجات أو الصور.
 * توجّه `revalidateTag` بملف `"max"` ليُعاد توليد البيانات stale-while-revalidate،
 * مع إبطال وسم تفاصيل المنتج للـslug القديم والجديد معاً عند تغيير الرابط المختصر.
 */
export function revalidateCatalogCache(slugs: readonly (string | null | undefined)[] = []): void {
  for (const tag of CATALOG_TAGS) {
    revalidateTag(tag, "max");
  }

  const uniqueSlugs = new Set(
    slugs.filter((slug): slug is string => typeof slug === "string" && slug.length > 0),
  );

  for (const slug of uniqueSlugs) {
    revalidateTag(`product:${slug}`, "max");
  }

  revalidatePath("/admin/products");
  revalidatePath("/admin/categories");
  revalidatePath("/admin");
}
