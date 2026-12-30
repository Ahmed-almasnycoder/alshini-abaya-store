import { resolveCategoryHref } from "./catalog/category-link.ts";
import type { DepartmentSlug, ProductArtKey, ProductTone } from "@/types/domain";

/** عنصر قسم معروض في شبكة الأقسام بالصفحة الرئيسية. */
export type HomeCategoryItem = {
  readonly slug: string;
  readonly name: string;
  readonly department?: DepartmentSlug;
  readonly description?: string;
  readonly href: string;
  readonly imageUrl?: string;
  readonly imageAlt?: string;
  readonly art: ProductArtKey;
  readonly tone: ProductTone;
};

/** الشكل الأدنى المطلوب من تصنيفات الكتالوج لعرض أقسام الرئيسية. */
export type HomeCatalogCategoryInput = {
  readonly slug: string;
  readonly name: string;
  readonly department: string;
  readonly description?: string;
  readonly imageUrl?: string;
  readonly linkUrl?: string;
  readonly isActive?: boolean;
};

const CATEGORY_TONES: Readonly<Record<string, ProductTone>> = {
  "black-abayas": "ink",
  "colored-abayas": "rose",
  "girls-abayas": "sage",
  "wide-abayas": "sand",
  khimars: "ink",
  niqabs: "ink",
  "adani-daraa": "rose",
  "sanaani-daraa": "ink",
  "occasion-daraa": "sand",
  "daily-daraa": "sage",
  "embroidered-daraa": "ink",
  "shawl-sets": "sand",
};

function toneForCategory(slug: string): ProductTone {
  return CATEGORY_TONES[slug] ?? "ink";
}

function artForDepartment(department: DepartmentSlug): ProductArtKey {
  return department === "daraa" ? "daraa" : "abaya";
}

/**
 * يحوّل تصنيفات الكتالوج إلى بطاقات أقسام الصفحة الرئيسية:
 * - يستبعد التصنيف الجذري للقسم (`abayas` / `daraa`) وأي تصنيف مخفي (`isActive === false`)
 *   أو خارج القسم المطلوب.
 * - يستخدم البيانات التجريبية فقط عندما يكون `useDemoFallback = true` (غياب Supabase محلياً).
 * - عند غياب `imageUrl` يتركها `undefined` ليُعرض البديل الرسومي `ProductArt`.
 */
export function resolveHomeCategories(
  catalogCategories: readonly HomeCatalogCategoryInput[],
  options: {
    readonly department?: DepartmentSlug;
    readonly useDemoFallback: boolean;
    readonly demoCategories: readonly HomeCategoryItem[];
  },
): HomeCategoryItem[] {
  const targetDepartment: DepartmentSlug = options.department ?? "abayas";

  if (options.useDemoFallback) {
    return [...options.demoCategories];
  }

  return catalogCategories
    .filter(
      (category) =>
        category.department === targetDepartment &&
        category.slug !== targetDepartment &&
        category.isActive !== false &&
        category.slug.trim().length > 0 &&
        category.name.trim().length > 0,
    )
    .map((category) => {
      const imageUrl = category.imageUrl?.trim();

      return {
        slug: category.slug,
        name: category.name,
        department: targetDepartment,
        description: category.description?.trim() || undefined,
        href: resolveCategoryHref(category.slug, category.linkUrl, targetDepartment),
        imageUrl: imageUrl ? imageUrl : undefined,
        imageAlt: category.name,
        art: artForDepartment(targetDepartment),
        tone: toneForCategory(category.slug),
      };
    });
}
