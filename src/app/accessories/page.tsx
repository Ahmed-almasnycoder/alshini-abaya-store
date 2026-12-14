import type { Metadata } from "next";

import { CategoryPreview } from "@/components/catalog/category-preview";

export const metadata: Metadata = {
  title: "الإكسسوارات",
  description: "حقائب ومجوهرات وأوشحة وأحزمة تُكمل إطلالتك — مختارات الأوائل بأسعار بالريال اليمني.",
};

export default function AccessoriesPage() {
  return <CategoryPreview category="accessories" />;
}
