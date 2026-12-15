/**
 * متغيرات البيئة العامة (`NEXT_PUBLIC_*`) — تُقرأ وتُتحقق في مكان واحد.
 *
 * - هذا الملف آمن للاستيراد من مكوّنات العميل: لا يقرأ أي سر.
 * - متغيرات الخادم الحساسة (مفاتيح الكتابة/الأسرار) في `env.server.ts` فقط.
 * - المشروع يعمل دون أي إعداد Supabase: القيم تبقى فارغة حتى المرحلة 2.
 */

const FALLBACK_SITE_URL = "http://localhost:3000";

/** يقرأ نصاً اختيارياً ويحوّل الفراغ إلى `undefined`. */
function readOptional(name: string, value: string | undefined): string | undefined {
  const trimmed = value?.trim();

  if (!trimmed) {
    return undefined;
  }

  if (trimmed.includes("\n")) {
    throw new Error(`[env] ${name} يحتوي على سطر جديد — تحقق من صيغة القيمة.`);
  }

  return trimmed;
}

/** يقرأ رابطاً اختيارياً ويتحقق من صحته، ويزيل الشرطة المائلة الأخيرة. */
function readUrl(name: string, value: string | undefined): string | undefined {
  const raw = readOptional(name, value);

  if (!raw) {
    return undefined;
  }

  let url: URL;

  try {
    url = new URL(raw);
  } catch {
    throw new Error(`[env] ${name} ليس رابطاً صالحاً: "${raw}".`);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`[env] ${name} يجب أن يبدأ بـ http:// أو https://.`);
  }

  return url.toString().replace(/\/$/, "");
}

const siteUrl =
  readUrl("NEXT_PUBLIC_SITE_URL", process.env.NEXT_PUBLIC_SITE_URL) ?? FALLBACK_SITE_URL;

const supabaseUrl = readUrl("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
const supabasePublishableKey = readOptional(
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

// إعداد عام ناقص = خطأ إعداد صريح، لا سلوك صامت.
if (Boolean(supabaseUrl) !== Boolean(supabasePublishableKey)) {
  throw new Error(
    "[env] إعداد Supabase العام ناقص: اضبط NEXT_PUBLIC_SUPABASE_URL و NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY معاً، أو اتركهما فارغين.",
  );
}

const supabase =
  supabaseUrl && supabasePublishableKey
    ? Object.freeze({ url: supabaseUrl, publishableKey: supabasePublishableKey })
    : null;

/** المتغيرات العامة المتاحة للعميل والسيرفر. */
export const publicEnv = Object.freeze({
  siteUrl,
  supabase,
});

export type PublicEnv = typeof publicEnv;
