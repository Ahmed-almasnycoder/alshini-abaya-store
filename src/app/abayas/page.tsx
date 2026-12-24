import type { Metadata } from "next";

import { CategoryPage } from "@/components/catalog/category-page";

export const metadata: Metadata = {
  title: "العبايات",
  description: "عبايات يومية ومناسبات، خمارات وبراقع، بأسعار بالريال اليمني.",
};

export default function AbayasPage({ searchParams }: PageProps<"/abayas">) {
  return <CategoryPage category="abayas" searchParams={searchParams} />;
}
