import type { Metadata } from "next";

import { CategoryPage } from "@/components/catalog/category-page";

export const metadata: Metadata = {
  title: "مستحضرات التجميل",
  description:
    "مكياج وعناية بالبشرة وعطور من مختارات الأوائل — منتجات أصلية بأسعار بالريال اليمني.",
};

export default function CosmeticsPage({ searchParams }: PageProps<"/cosmetics">) {
  return <CategoryPage category="cosmetics" searchParams={searchParams} />;
}
