import { NextResponse } from "next/server";

import { getCatalogProducts } from "@/lib/data/catalog";

/**
 * اقتراحات البحث الفورية لنافذة البحث.
 * بيانات عامة فقط، ولا تُقرأ أي cookies أو أسرار هنا.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = (searchParams.get("q") ?? "").trim().slice(0, 60);
  const requestedLimit = Number(searchParams.get("limit") ?? "6");
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.floor(requestedLimit), 1), 12)
    : 6;

  if (query.length < 2) {
    return NextResponse.json({ products: [] });
  }

  try {
    const products = await getCatalogProducts({ search: query, limit, sort: "newest" });

    return NextResponse.json(
      { products },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json(
      { products: [], error: "SEARCH_UNAVAILABLE" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
