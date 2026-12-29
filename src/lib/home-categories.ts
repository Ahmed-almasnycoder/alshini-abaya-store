import { resolveCategoryHref } from "./catalog/category-link.ts";
import type { ProductArtKey, ProductTone } from "@/types/domain";

/** عنصر قسم معروض في شبكة الأقسام بالصفحة الرئيسية. */
export type HomeCategoryItem = {
  readonly slug: string;
  readonly name: string;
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
};

function toneForCategory(slug: string): ProductTone {
  return CATEGORY_TONES[slug] ?? "ink";
}

/**
 * يحوّل تصنيفات الكتالوج إلى بطاقات أقسام الصفحة الرئيسية:
 * - يستبعد التصنيف الجذري `abayas` وأي تصنيف مخفي (`isActive === false`) أو خارج قسم العبايات.
 * - يستخدم `HOME_CATEGORIES` فقط عندما يكون `useDemoFallback = true` (غياب Supabase محلياً).
 * - عند غياب `imageUrl` يتركها `undefined` ليُعرض البديل الرسومي `ProductArt`.
 */
export function resolveHomeCategories(
  catalogCategories: readonly HomeCatalogCategoryInput[],
  options: {
    readonly useDemoFallback: boolean;
    readonly demoCategories: readonly HomeCategoryItem[];
  },
): HomeCategoryItem[] {
  if (options.useDemoFallback) {
    return [...options.demoCategories];
  }

  return catalogCategories
    .filter(
      (category) =>
        category.department === "abayas" &&
        category.slug !== "abayas" &&
        category.isActive !== false &&
        category.slug.trim().length > 0 &&
        category.name.trim().length > 0,
    )
    .map((category) => {
      const imageUrl = category.imageUrl?.trim();

      return {
        slug: category.slug,
        name: category.name,
        description: category.description?.trim() || undefined,
        href: resolveCategoryHref(category.slug, category.linkUrl),
        imageUrl: imageUrl ? imageUrl : undefined,
        imageAlt: category.name,
        art: "abaya" as const,
        tone: toneForCategory(category.slug),
      };
    });
}
