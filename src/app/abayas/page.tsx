import type { Metadata } from "next";

import { CategoryPreview } from "@/components/catalog/category-preview";

export const metadata: Metadata = {
  title: "العبايات",
  description:
    "تشكيلة عبايات الأوائل: قصّات يومية، عبايات مناسبات، وبشوت خليجية بتطريز يدوي — بأسعار بالريال اليمني.",
};

export default function AbayasPage() {
  return <CategoryPreview category="abayas" />;
}
