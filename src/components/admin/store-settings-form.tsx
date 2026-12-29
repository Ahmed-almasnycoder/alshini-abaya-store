"use client";

import * as React from "react";
import { ExternalLink, Loader2, MapPin, Radio, Save } from "lucide-react";
import { toast } from "sonner";

import { FormAlert } from "@/components/auth/auth-field";
import { Button } from "@/components/ui/button";
import { saveStoreSettingsAction } from "@/lib/admin/actions";
import {
  isValidStoreExternalUrl,
  validateStoreSettingsInput,
  type StoreLinkKind,
} from "@/lib/store-links";

type StoreSettingsFormProps = {
  initialValues: {
    contactAddress: string;
    whatsappChannelUrl: string;
    instagramUrl: string;
    googleMapsUrl: string;
  };
  linksMigrationReady: boolean;
};

const INPUT_CLASS =
  "mt-1.5 h-11 w-full rounded-xl border border-ink-200 bg-white px-3.5 text-sm text-ink-900 placeholder:text-ink-400 transition-colors focus:border-ink-900 focus:outline-none";

function PreviewLink({ kind, value }: { kind: StoreLinkKind; value: string }) {
  const trimmed = value.trim();

  if (!trimmed || !isValidStoreExternalUrl(kind, trimmed)) {
    return null;
  }

  return (
    <a
      href={trimmed}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-ink-600 underline decoration-ink-300 underline-offset-4 transition-colors hover:text-ink-950"
    >
      معاينة الرابط
      <ExternalLink className="size-3" aria-hidden="true" />
    </a>
  );
}

export function StoreSettingsForm({ initialValues, linksMigrationReady }: StoreSettingsFormProps) {
  const [contactAddress, setContactAddress] = React.useState(initialValues.contactAddress);
  const [whatsappChannelUrl, setWhatsappChannelUrl] = React.useState(
    initialValues.whatsappChannelUrl,
  );
  const [instagramUrl, setInstagramUrl] = React.useState(initialValues.instagramUrl);
  const [googleMapsUrl, setGoogleMapsUrl] = React.useState(initialValues.googleMapsUrl);
  const [fieldErrors, setFieldErrors] = React.useState<Readonly<Record<string, string>>>({});
  const [status, setStatus] = React.useState<{ tone: "error" | "success"; message: string } | null>(
    null,
  );
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);

    const payload = {
      contactAddress,
      whatsappChannelUrl,
      instagramUrl,
      googleMapsUrl,
    };

    const validated = validateStoreSettingsInput(payload);

    if (!validated.ok) {
      setFieldErrors(validated.fieldErrors);
      setStatus({ tone: "error", message: validated.message });
      return;
    }

    setFieldErrors({});

    startTransition(async () => {
      const result = await saveStoreSettingsAction(payload);

      if (!result.ok) {
        setFieldErrors(result.fieldErrors ?? {});
        setStatus({ tone: "error", message: result.message });
        toast.error(result.message);
        return;
      }

      const message = result.message ?? "تم حفظ الإعدادات بنجاح.";
      setStatus({ tone: "success", message });
      toast.success(message);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {!linksMigrationReady ? (
        <FormAlert tone="info">
          ملاحظة: أعمدة روابط التواصل والخريطة في انتظار تطبيق الترحيلة{" "}
          <span dir="ltr" className="font-mono">
            20261229170000_store_settings_links.sql
          </span>{" "}
          على Supabase قبل حفظ التعديلات.
        </FormAlert>
      ) : null}

      {status ? <FormAlert tone={status.tone}>{status.message}</FormAlert> : null}

      <div className="space-y-5 rounded-2xl border border-ink-100 bg-white p-5 shadow-sm sm:p-6">
        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-800">
            <MapPin className="size-3.5 text-ink-500" aria-hidden="true" />
            عنوان المتجر الظاهر أسفل الموقع
          </span>
          <input
            type="text"
            value={contactAddress}
            onChange={(event) => setContactAddress(event.target.value)}
            maxLength={200}
            placeholder="تعز - التربة - الحامد مول"
            className={INPUT_CLASS}
          />
          {fieldErrors.contactAddress ? (
            <span className="mt-1 block text-xs text-rose-600">{fieldErrors.contactAddress}</span>
          ) : null}
        </label>

        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-800">
            <MapPin className="size-3.5 text-ink-500" aria-hidden="true" />
            رابط موقع المحل على Google Maps (اختياري)
          </span>
          <input
            type="url"
            dir="ltr"
            value={googleMapsUrl}
            onChange={(event) => setGoogleMapsUrl(event.target.value)}
            placeholder="https://maps.app.goo.gl/..."
            className={INPUT_CLASS}
          />
          {fieldErrors.googleMapsUrl ? (
            <span className="mt-1 block text-xs text-rose-600">{fieldErrors.googleMapsUrl}</span>
          ) : (
            <PreviewLink kind="google_maps" value={googleMapsUrl} />
          )}
        </label>

        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-800">
            <Radio className="size-3.5 text-[#25D366]" aria-hidden="true" />
            رابط قناة واتساب
          </span>
          <input
            type="url"
            dir="ltr"
            value={whatsappChannelUrl}
            onChange={(event) => setWhatsappChannelUrl(event.target.value)}
            placeholder="https://whatsapp.com/channel/..."
            className={INPUT_CLASS}
          />
          {fieldErrors.whatsappChannelUrl ? (
            <span className="mt-1 block text-xs text-rose-600">
              {fieldErrors.whatsappChannelUrl}
            </span>
          ) : (
            <PreviewLink kind="whatsapp_channel" value={whatsappChannelUrl} />
          )}
        </label>

        <label className="block">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-ink-800">
            رابط حساب إنستجرام
          </span>
          <input
            type="url"
            dir="ltr"
            value={instagramUrl}
            onChange={(event) => setInstagramUrl(event.target.value)}
            placeholder="https://instagram.com/..."
            className={INPUT_CLASS}
          />
          {fieldErrors.instagramUrl ? (
            <span className="mt-1 block text-xs text-rose-600">{fieldErrors.instagramUrl}</span>
          ) : (
            <PreviewLink kind="instagram" value={instagramUrl} />
          )}
        </label>
      </div>

      <div className="flex items-center justify-end">
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isPending}
          className="gap-2 rounded-full bg-ink-950 text-ivory-50 hover:bg-ink-800"
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          حفظ الإعدادات
        </Button>
      </div>
    </form>
  );
}
