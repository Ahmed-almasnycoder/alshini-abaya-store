import type { Metadata } from "next";

import { CategoryPage } from "@/components/catalog/category-page";

export const metadata: Metadata = {
  title: "الإكسسوارات",
  description: "حقائب ومجوهرات وأوشحة وأحزمة تُكمل إطلالتك — مختارات الأوائل بأسعار بالريال اليمني.",
};

export default function AccessoriesPage({ searchParams }: PageProps<"/accessories">) {
  return <CategoryPage category="accessories" searchParams={searchParams} />;
}
