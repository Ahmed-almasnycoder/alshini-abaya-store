import type { Metadata } from "next";

import { CategoryPreview } from "@/components/catalog/category-preview";

export const metadata: Metadata = {
  title: "مستحضرات التجميل",
  description:
    "مكياج وعناية بالبشرة وعطور من مختارات الأوائل — منتجات أصلية بأسعار بالريال اليمني.",
};

export default function CosmeticsPage() {
  return <CategoryPreview category="cosmetics" />;
}
