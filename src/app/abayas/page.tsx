import type { Metadata } from "next";

import { CategoryPage } from "@/components/catalog/category-page";

export const metadata: Metadata = {
  title: "العبايات",
  description:
    "تشكيلة الصيني للعبايات: قصّات يومية، عبايات مناسبات، وبشوت خليجية بتطريز يدوي — بأسعار بالريال اليمني.",
};

export default function AbayasPage({ searchParams }: PageProps<"/abayas">) {
  return <CategoryPage category="abayas" searchParams={searchParams} />;
}
