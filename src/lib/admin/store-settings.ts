import "server-only";

import { isMissingColumnError } from "@/lib/catalog/specs";
import { STORE } from "@/lib/constants";
import { validateStoreSettingsInput, type StoreSettingsWriteInput } from "@/lib/store-links";
import { logServerError } from "@/lib/supabase/errors";

import { getAdminContext } from "./auth";
import { revalidateStoreSettingsCache } from "./cache";
import type { AdminActionResult, AdminActionResultFailure } from "./types";

export type AdminStoreSettingsData = {
  readonly contactAddress: string;
  readonly whatsappChannelUrl: string;
  readonly instagramUrl: string;
  readonly googleMapsUrl: string;
  readonly linksMigrationReady: boolean;
};

export type AdminStoreSettingsResult =
  { readonly ok: true; readonly data: AdminStoreSettingsData } | AdminActionResultFailure;

const LINKS_MIGRATION_PENDING_MESSAGE =
  "حقول روابط التواصل والخريطة غير مفعّلة في قاعدة البيانات بعد. طبّقي الترحيلة 20261229170000_store_settings_links.sql على Supabase ثم أعيدي الحفظ.";

export async function getAdminStoreSettings(): Promise<AdminStoreSettingsResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return { ok: false, code: auth.code, message: auth.message };
  }

  const { supabase } = auth.context;
  const full = await supabase
    .from("store_settings")
    .select("contact_address, whatsapp_channel_url, instagram_url, google_maps_url")
    .eq("id", true)
    .maybeSingle();

  if (!full.error) {
    const row = full.data;
    const rawAddress = typeof row?.contact_address === "string" ? row.contact_address.trim() : "";

    return {
      ok: true,
      data: {
        contactAddress:
          !rawAddress || rawAddress === "صنعاء، الجمهورية اليمنية" ? STORE.address : rawAddress,
        whatsappChannelUrl: row?.whatsapp_channel_url ?? "",
        instagramUrl: row?.instagram_url ?? "",
        googleMapsUrl: row?.google_maps_url ?? "",
        linksMigrationReady: true,
      },
    };
  }

  if (isMissingColumnError(full.error)) {
    const base = await supabase
      .from("store_settings")
      .select("contact_address")
      .eq("id", true)
      .maybeSingle();

    if (base.error) {
      logServerError("admin:get-store-settings-base", base.error);
      return { ok: false, code: "unavailable", message: "تعذّر تحميل إعدادات المتجر حالياً." };
    }

    const rawAddress =
      typeof base.data?.contact_address === "string" ? base.data.contact_address.trim() : "";

    return {
      ok: true,
      data: {
        contactAddress:
          !rawAddress || rawAddress === "صنعاء، الجمهورية اليمنية" ? STORE.address : rawAddress,
        whatsappChannelUrl: "",
        instagramUrl: "",
        googleMapsUrl: "",
        linksMigrationReady: false,
      },
    };
  }

  logServerError("admin:get-store-settings", full.error);
  return { ok: false, code: "unavailable", message: "تعذّر تحميل إعدادات المتجر حالياً." };
}

export async function saveAdminStoreSettings(
  input: StoreSettingsWriteInput,
): Promise<AdminActionResult> {
  const auth = await getAdminContext();

  if (!auth.ok) {
    return { ok: false, code: auth.code, message: auth.message };
  }

  const parsed = validateStoreSettingsInput(input);

  if (!parsed.ok) {
    return {
      ok: false,
      code: "validation_error",
      message: parsed.message,
      fieldErrors: parsed.fieldErrors,
    };
  }

  const { supabase } = auth.context;
  const { error } = await supabase
    .from("store_settings")
    .update({
      contact_address: parsed.data.contactAddress,
      whatsapp_channel_url: parsed.data.whatsappChannelUrl,
      instagram_url: parsed.data.instagramUrl,
      google_maps_url: parsed.data.googleMapsUrl,
    })
    .eq("id", true);

  if (error) {
    if (isMissingColumnError(error)) {
      return {
        ok: false,
        code: "migration_pending",
        message: LINKS_MIGRATION_PENDING_MESSAGE,
      };
    }

    if (error.code === "23514") {
      return {
        ok: false,
        code: "validation_error",
        message: "أحد الروابط غير مقبول أمنياً. تأكدي من استخدام روابط https رسمية صحيحة.",
      };
    }

    logServerError("admin:save-store-settings", error);
    return { ok: false, code: "unavailable", message: "تعذّر حفظ الإعدادات حالياً." };
  }

  revalidateStoreSettingsCache();

  return { ok: true, message: "تم حفظ إعدادات المتجر وروابطه بنجاح." };
}
