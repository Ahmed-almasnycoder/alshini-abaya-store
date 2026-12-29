import { Suspense } from "react";
import type { Metadata } from "next";

import { AdminAccessDenied } from "@/components/admin/admin-access-denied";
import { StoreSettingsForm } from "@/components/admin/store-settings-form";
import { FormAlert } from "@/components/auth/auth-field";
import { guardAdminPage } from "@/lib/admin/page-guard";
import { getAdminStoreSettings } from "@/lib/admin/store-settings";

export const metadata: Metadata = {
  title: "إعدادات المتجر",
  description: "إدارة عنوان المحل ورابط الخريطة وقناة واتساب وإنستجرام.",
  robots: { index: false, follow: false },
};

async function SettingsContent() {
  const guard = await guardAdminPage("/admin/settings");

  if (!guard.ok) {
    return <AdminAccessDenied kind={guard.kind} message={guard.message} />;
  }

  const result = await getAdminStoreSettings();

  if (!result.ok) {
    return <FormAlert tone="error">{result.message}</FormAlert>;
  }

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <p className="text-[10px] font-semibold tracking-[0.26em] text-champagne-dark">
          الإعدادات
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink-950 sm:text-3xl">
          إعدادات المتجر والروابط
        </h1>
        <p className="mt-2 text-xs leading-6 text-ink-500">
          عدّلي عنوان المحل، رابط الموقع على Google Maps، رابط قناة واتساب، وحساب إنستجرام — وتظهر
          مباشرةً أسفل الموقع بعد الحفظ.
        </p>
      </div>

      <StoreSettingsForm
        initialValues={{
          contactAddress: result.data.contactAddress,
          whatsappChannelUrl: result.data.whatsappChannelUrl,
          instagramUrl: result.data.instagramUrl,
          googleMapsUrl: result.data.googleMapsUrl,
        }}
        linksMigrationReady={result.data.linksMigrationReady}
      />
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <Suspense fallback={<div className="h-72 max-w-2xl animate-pulse rounded-2xl bg-ink-100" />}>
      <SettingsContent />
    </Suspense>
  );
}
