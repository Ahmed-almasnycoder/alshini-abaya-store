import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // بيانات العرض التجريبية معزولة برمجياً: لا تُستورد خارج واجهات المعاينة.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/data/demo/**",
      // الجسر الوحيد المسموح له باستيراد البيانات التجريبية للكتالوج.
      "src/lib/data/demo-fallback.ts",
      "src/components/catalog/category-preview.tsx",
      "src/components/catalog/search-dialog.tsx",
      "src/components/home/departments.tsx",
      "src/components/home/featured-products.tsx",
      "src/components/home/new-arrivals.tsx",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/data/demo", "@/data/demo/*"],
              message:
                "بيانات تجريبية: مسموح باستخدامها في واجهات المعاينة فقط، وليس في منطق المتجر أو طبقة البيانات أو لوحة الإدارة.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
