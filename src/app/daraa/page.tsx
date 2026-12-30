import type { Metadata } from "next";

import { CategoryPage } from "@/components/catalog/category-page";

export const metadata: Metadata = {
  title: "الدروع",
  description:
    "تشكيلة مختارة من الدروع اليمنية الفاخرة — دروع عدنية وصنعانية ومناسبات ويومية ومطرّزة وأطقم شال.",
};

export default function DaraaPage({ searchParams }: PageProps<"/daraa">) {
  return <CategoryPage category="daraa" searchParams={searchParams} />;
}
