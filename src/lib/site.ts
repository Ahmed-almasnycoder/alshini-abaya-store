import { publicEnv } from "@/lib/env";

/**
 * رابط الموقع الأساسي — يُستخدم في الميتاداتا وملفات SEO.
 * يُقرأ من `NEXT_PUBLIC_SITE_URL` عبر وحدة البيئة المركزية.
 */
export const SITE_URL = publicEnv.siteUrl;
