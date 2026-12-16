import { Suspense } from "react";
import type { Metadata } from "next";

import { ProductDetailSkeleton } from "@/components/product/product-detail-skeleton";
import { ProductDetailView } from "@/components/product/product-detail-view";
import { STORE } from "@/lib/constants";
import { getProductDetailBySlug, getProductSlugs } from "@/lib/data/catalog";

type ProductPageProps = PageProps<"/products/[slug]">;

export async function generateStaticParams() {
  const slugs = await getProductSlugs();

  if (slugs.length === 0) {
    // Cache Components يشترط قائمة غير فارغة؛ القيمة الاحتياطية تُرسم كـ404.
    return [{ slug: "__catalog-empty__" }];
  }

  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductDetailBySlug(slug);

  if (!product) {
    return {
      title: "المنتج غير موجود",
      robots: { index: false, follow: true },
    };
  }

  const description =
    product.description || `${product.name} — ${product.subtitle} من ${STORE.fullName}.`;
  const image = product.images[0]?.url;
  const url = `/products/${product.slug}`;

  return {
    title: product.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "ar_YE",
      url,
      siteName: STORE.name,
      title: `${product.name} | ${STORE.name}`,
      description,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.name} | ${STORE.name}`,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default function ProductPage({ params }: ProductPageProps) {
  return (
    <Suspense fallback={<ProductDetailSkeleton />}>
      <ProductDetailView params={params} />
    </Suspense>
  );
}
