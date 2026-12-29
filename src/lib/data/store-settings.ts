import { cacheLife, cacheTag } from "next/cache";

import { isMissingColumnError } from "@/lib/catalog/specs";
import { STORE } from "@/lib/constants";
import { normalizeStoreExternalUrl } from "@/lib/store-links";
import { getCatalogClient } from "@/lib/supabase/catalog";

export type PublicStoreSettings = {
  readonly contactAddress: string;
  readonly whatsappChannelUrl: string;
  readonly instagramUrl: string;
  readonly googleMapsUrl: string | null;
};

export const DEFAULT_PUBLIC_STORE_SETTINGS: PublicStoreSettings = {
  contactAddress: STORE.address,
  whatsappChannelUrl: STORE.whatsappChannelUrl,
  instagramUrl: STORE.instagramUrl,
  googleMapsUrl: STORE.googleMapsUrl || null,
};

function resolveAddress(raw: string | null | undefined): string {
  const trimmed = typeof raw === "string" ? raw.trim() : "";

  if (!trimmed || trimmed === "صنعاء، الجمهورية اليمنية") {
    return STORE.address;
  }

  return trimmed;
}

/**
 * قراءة إعدادات المتجر العامة (العنوان وروابط التواصل والخريطة) عبر الكاش.
 * تتعامل بلطف مع عدم تطبيق ترحيلة الروابط الجديدة بعدُ بالعودة للقيم الافتراضية دون خطأ.
 */
export async function getPublicStoreSettings(): Promise<PublicStoreSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag("store-settings");

  const supabase = getCatalogClient();

  if (!supabase) {
    return DEFAULT_PUBLIC_STORE_SETTINGS;
  }

  const fullResult = await supabase
    .from("store_settings")
    .select("contact_address, whatsapp_channel_url, instagram_url, google_maps_url")
    .eq("id", true)
    .maybeSingle();

  if (!fullResult.error && fullResult.data) {
    const row = fullResult.data;

    return {
      contactAddress: resolveAddress(row.contact_address),
      whatsappChannelUrl:
        normalizeStoreExternalUrl("whatsapp_channel", row.whatsapp_channel_url) ??
        STORE.whatsappChannelUrl,
      instagramUrl: normalizeStoreExternalUrl("instagram", row.instagram_url) ?? STORE.instagramUrl,
      googleMapsUrl: normalizeStoreExternalUrl("google_maps", row.google_maps_url),
    };
  }

  if (fullResult.error && isMissingColumnError(fullResult.error)) {
    const baseResult = await supabase
      .from("store_settings")
      .select("contact_address")
      .eq("id", true)
      .maybeSingle();

    return {
      ...DEFAULT_PUBLIC_STORE_SETTINGS,
      contactAddress: resolveAddress(
        !baseResult.error ? baseResult.data?.contact_address : undefined,
      ),
    };
  }

  return DEFAULT_PUBLIC_STORE_SETTINGS;
}
