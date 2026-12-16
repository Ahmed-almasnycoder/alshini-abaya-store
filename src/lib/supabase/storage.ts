import { publicEnv } from "@/lib/env";

/**
 * رابط عام لملف داخل bucket عام (صور المنتجات/التصنيفات).
 * لا يُستخدم لإيصالات الدفع — تلك تُقرأ بروابط موقعة قصيرة العمر.
 */
export function getPublicStorageUrl(bucket: "product-images" | "category-images", path: string) {
  if (!publicEnv.supabase || !path) {
    return null;
  }

  const encodedPath = path
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${publicEnv.supabase.url}/storage/v1/object/public/${bucket}/${encodedPath}`;
}
