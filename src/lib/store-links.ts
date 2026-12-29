/**
 * التحقق الآمن من روابط إعدادات المتجر وعنوان المحل — وحدة نقية آمنة للعميل والخادم.
 * تمنع بروتوكولات غير آمنة (`javascript:`, `http://`, `data:`)، المسافات، بيانات الدخول المضمنة،
 * وتفرض نطاقات رسمية فقط لكل نوع رابط.
 */

export const STORE_LINK_MAX_LENGTH = 500;
export const STORE_ADDRESS_MAX_LENGTH = 200;

const CONTROL_OR_SPACE_PATTERN = /[\s\u0000-\u001f\u007f]/;
const GOOGLE_DOMAIN_PATTERN = /^(?:maps\.)?google\.[a-z]{2,}(?:\.[a-z]{2})?$/i;

export type StoreLinkKind = "whatsapp_channel" | "instagram" | "google_maps";

export type StoreSettingsWriteInput = {
  contactAddress?: string | null;
  whatsappChannelUrl?: string | null;
  instagramUrl?: string | null;
  googleMapsUrl?: string | null;
};

export type NormalizedStoreSettingsInput = {
  contactAddress: string | null;
  whatsappChannelUrl: string | null;
  instagramUrl: string | null;
  googleMapsUrl: string | null;
};

export type StoreSettingsValidationResult =
  | { readonly ok: true; readonly data: NormalizedStoreSettingsInput }
  | {
      readonly ok: false;
      readonly message: string;
      readonly fieldErrors: Readonly<Record<string, string>>;
    };

function parseSafeHttpsUrl(raw: string): URL | null {
  if (
    !raw ||
    raw.length > STORE_LINK_MAX_LENGTH ||
    CONTROL_OR_SPACE_PATTERN.test(raw) ||
    !raw.toLowerCase().startsWith("https://")
  ) {
    return null;
  }

  try {
    const parsed = new URL(raw);

    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function isValidStoreExternalUrl(kind: StoreLinkKind, value: string): boolean {
  const parsed = parseSafeHttpsUrl(value);

  if (!parsed) {
    return false;
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname;

  switch (kind) {
    case "whatsapp_channel":
      return (
        (host === "whatsapp.com" || host === "www.whatsapp.com") &&
        /^\/channel\/[^/]+/.test(path)
      );

    case "instagram":
      return (host === "instagram.com" || host === "www.instagram.com") && /^\/[^/]+/.test(path);

    case "google_maps":
      if (host === "maps.app.goo.gl") {
        return path.length > 1;
      }
      if (host === "goo.gl") {
        return path.startsWith("/maps/");
      }
      if (host.startsWith("maps.google.") && GOOGLE_DOMAIN_PATTERN.test(host)) {
        return true;
      }
      if (
        (host.startsWith("google.") || host.startsWith("www.google.")) &&
        GOOGLE_DOMAIN_PATTERN.test(host.replace(/^www\./, ""))
      ) {
        return path.startsWith("/maps");
      }
      return false;
  }
}

export function normalizeStoreExternalUrl(
  kind: StoreLinkKind,
  value: string | null | undefined,
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  if (!trimmed || !isValidStoreExternalUrl(kind, trimmed)) {
    return null;
  }

  return trimmed;
}

export function validateStoreSettingsInput(
  input: StoreSettingsWriteInput,
): StoreSettingsValidationResult {
  const fieldErrors: Record<string, string> = {};

  const addressRaw = typeof input.contactAddress === "string" ? input.contactAddress.trim() : "";
  if (addressRaw.length > STORE_ADDRESS_MAX_LENGTH) {
    fieldErrors.contactAddress = `العنوان يجب ألا يتجاوز ${STORE_ADDRESS_MAX_LENGTH} حرفاً.`;
  }

  const waRaw =
    typeof input.whatsappChannelUrl === "string" ? input.whatsappChannelUrl.trim() : "";
  if (waRaw && !isValidStoreExternalUrl("whatsapp_channel", waRaw)) {
    fieldErrors.whatsappChannelUrl =
      "أدخلي رابط قناة واتساب صحيحاً يبدأ بـ https://whatsapp.com/channel/";
  }

  const igRaw = typeof input.instagramUrl === "string" ? input.instagramUrl.trim() : "";
  if (igRaw && !isValidStoreExternalUrl("instagram", igRaw)) {
    fieldErrors.instagramUrl = "أدخلي رابط إنستجرام صحيحاً يبدأ بـ https://instagram.com/";
  }

  const mapsRaw = typeof input.googleMapsUrl === "string" ? input.googleMapsUrl.trim() : "";
  if (mapsRaw && !isValidStoreExternalUrl("google_maps", mapsRaw)) {
    fieldErrors.googleMapsUrl =
      "أدخلي رابط Google Maps صحيحاً يبدأ بـ https://maps.app.goo.gl/ أو https://www.google.com/maps";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "تحقّقي من صحة الروابط المدخلة قبل الحفظ.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      contactAddress: addressRaw || null,
      whatsappChannelUrl: waRaw || null,
      instagramUrl: igRaw || null,
      googleMapsUrl: mapsRaw || null,
    },
  };
}
