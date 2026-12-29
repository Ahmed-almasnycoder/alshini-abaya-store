import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";

import {
  isValidStoreExternalUrl,
  validateStoreSettingsInput,
} from "../src/lib/store-links.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function read(relativePath: string): string {
  return readFileSync(join(ROOT, relativePath), "utf8");
}

test("روابط إعدادات المتجر: قبول الروابط الرسمية الصحيحة ورفض الروابط غير الآمنة", () => {
  assert.equal(
    isValidStoreExternalUrl("whatsapp_channel", "https://whatsapp.com/channel/0029VaExample123"),
    true,
  );
  assert.equal(
    isValidStoreExternalUrl(
      "whatsapp_channel",
      "https://www.whatsapp.com/channel/0029VaExample123",
    ),
    true,
  );
  assert.equal(isValidStoreExternalUrl("instagram", "https://instagram.com/alshini_abaya"), true);
  assert.equal(
    isValidStoreExternalUrl("instagram", "https://www.instagram.com/alshini_abaya/"),
    true,
  );
  assert.equal(
    isValidStoreExternalUrl("google_maps", "https://maps.app.goo.gl/AbCdEfGh123"),
    true,
  );
  assert.equal(
    isValidStoreExternalUrl("google_maps", "https://goo.gl/maps/AbCdEfGh123"),
    true,
  );
  assert.equal(
    isValidStoreExternalUrl("google_maps", "https://www.google.com/maps?q=13.214,44.129"),
    true,
  );
  assert.equal(
    isValidStoreExternalUrl("google_maps", "https://maps.google.com/?q=13.214,44.129"),
    true,
  );

  // رفض غير الآمن أو نطاقات مخالفة
  for (const [kind, bad] of [
    ["whatsapp_channel", "http://whatsapp.com/channel/abc"],
    ["whatsapp_channel", "javascript:alert(1)"],
    ["whatsapp_channel", "https://evil.com/channel/abc"],
    ["whatsapp_channel", "https://whatsapp.com/"],
    ["whatsapp_channel", "https://user:pass@whatsapp.com/channel/abc"],
    ["instagram", "http://instagram.com/alshini"],
    ["instagram", "https://evil.com/alshini"],
    ["instagram", "https://instagram.com/"],
    ["instagram", "https://instagram.com/foo bar"],
    ["google_maps", "http://maps.app.goo.gl/abc"],
    ["google_maps", "https://evil.com/maps/abc"],
    ["google_maps", "https://google.com/search?q=test"],
    ["google_maps", "data:text/html,test"],
    ["google_maps", "https://maps.app.goo.gl/" + "a".repeat(500)],
  ] as const) {
    assert.equal(isValidStoreExternalUrl(kind, bad), false, `${kind} يجب أن يرفض ${bad}`);
  }
});

test("التحقق من نموذج إعدادات المتجر: القيم الفارغة مسموحة وتُحوّل إلى null", () => {
  const valid = validateStoreSettingsInput({
    contactAddress: "  تعز - التربة - الحامد مول  ",
    whatsappChannelUrl: "  ",
    instagramUrl: "https://instagram.com/alshini_abaya",
    googleMapsUrl: "https://maps.app.goo.gl/AbCd123",
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.data.contactAddress, "تعز - التربة - الحامد مول");
    assert.equal(valid.data.whatsappChannelUrl, null);
    assert.equal(valid.data.instagramUrl, "https://instagram.com/alshini_abaya");
    assert.equal(valid.data.googleMapsUrl, "https://maps.app.goo.gl/AbCd123");
  }

  const invalid = validateStoreSettingsInput({
    contactAddress: "تعز",
    whatsappChannelUrl: "https://evil.example/channel/x",
    instagramUrl: "javascript:alert(1)",
    googleMapsUrl: "http://maps.app.goo.gl/x",
  });
  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.ok(invalid.fieldErrors.whatsappChannelUrl);
    assert.ok(invalid.fieldErrors.instagramUrl);
    assert.ok(invalid.fieldErrors.googleMapsUrl);
  }
});

test("ترحيلة store_settings: تطبق على PGlite وتفرض قيود الروابط وتحدّث العنوان القديم", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create table public.store_settings (
        id boolean primary key default true check (id),
        store_name text not null default 'الأوائل',
        contact_address text
      );
      insert into public.store_settings (id, contact_address)
      values (true, 'صنعاء، الجمهورية اليمنية');
    `);

    const sql = read("supabase/migrations/20261229170000_store_settings_links.sql");
    await db.exec(sql);

    const row = await db.query<{ store_name: string; contact_address: string }>(
      "select store_name, contact_address from public.store_settings where id = true",
    );
    assert.equal(row.rows[0]?.store_name, "الصيني للعبايات");
    assert.equal(row.rows[0]?.contact_address, "تعز - التربة - الحامد مول");

    // قبول روابط صحيحة
    await db.exec(`
      update public.store_settings set
        whatsapp_channel_url = 'https://whatsapp.com/channel/0029VaTest',
        instagram_url = 'https://instagram.com/alshini_abaya',
        google_maps_url = 'https://maps.app.goo.gl/TestMap123'
      where id = true;
    `);

    // رفض روابط ضارة أو خاطئة
    await assert.rejects(() =>
      db.exec(
        `update public.store_settings set whatsapp_channel_url = 'javascript:alert(1)' where id = true;`,
      ),
    );
    await assert.rejects(() =>
      db.exec(
        `update public.store_settings set instagram_url = 'https://evil.com/fake' where id = true;`,
      ),
    );
    await assert.rejects(() =>
      db.exec(
        `update public.store_settings set google_maps_url = 'http://maps.app.goo.gl/insecure' where id = true;`,
      ),
    );
  } finally {
    await db.close();
  }
});

test("الأمان والواجهات: صفحة الإعدادات محمية وسطر الفيديو الطبيعي ظاهر في صفحة المنتج", () => {
  const service = read("src/lib/admin/store-settings.ts");
  assert.match(service, /^\s*import\s+["']server-only["']/m);
  assert.match(service, /await getAdminContext\(\)/);

  const page = read("src/app/admin/settings/page.tsx");
  assert.match(page, /guardAdminPage\("\/admin\/settings"\)/);

  const form = read("src/components/admin/store-settings-form.tsx");
  assert.match(form, /^\s*["']use client["']/);
  assert.doesNotMatch(form, /@\/lib\/admin\/store-settings|server-only|SUPABASE_SECRET_KEY/);

  const purchasePanel = read("src/components/product/product-purchase-panel.tsx");
  assert.match(purchasePanel, /يمكنكِ طلب صور أو فيديو للقطعة على الطبيعة عبر واتساب قبل التأكيد/);

  const footer = read("src/components/layout/site-footer.tsx");
  assert.match(footer, /settings\.contactAddress/);
  assert.match(footer, /settings\.googleMapsUrl/);
  assert.match(footer, /الموقع على الخريطة/);
});
