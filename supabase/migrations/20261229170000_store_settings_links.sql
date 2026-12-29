-- =============================================================
-- 20261229170000_store_settings_links.sql
-- إضافة روابط التواصل الرسمية وخريطة المحل في جدول الإعدادات المفرد `store_settings`:
-- - `whatsapp_channel_url`: رابط قناة واتساب (https://whatsapp.com/channel/...)
-- - `instagram_url`: رابط حساب إنستجرام (https://instagram.com/...)
-- - `google_maps_url`: رابط موقع المحل على Google Maps
-- وتحديث العنوان الافتراضي إلى «تعز - التربة - الحامد مول» إن كان فارغاً أو قديماً.
-- الصلاحيات والـ RLS الحالية (قراءة عامة، تعديل للمدير فقط) تنطبق تلقائياً دون تغيير.
-- =============================================================

alter table public.store_settings
  add column if not exists whatsapp_channel_url text,
  add column if not exists instagram_url text,
  add column if not exists google_maps_url text;

alter table public.store_settings
  add constraint store_settings_whatsapp_channel_url_safe check (
    whatsapp_channel_url is null
    or (
      length(whatsapp_channel_url) <= 500
      and whatsapp_channel_url !~ '[[:space:][:cntrl:]]'
      and whatsapp_channel_url ~* '^https://(www\.)?whatsapp\.com/channel/[A-Za-z0-9._~:/?#[\]@!$&''()*+,;=%-]+$'
    )
  ),
  add constraint store_settings_instagram_url_safe check (
    instagram_url is null
    or (
      length(instagram_url) <= 500
      and instagram_url !~ '[[:space:][:cntrl:]]'
      and instagram_url ~* '^https://(www\.)?instagram\.com/[A-Za-z0-9._~:/?#[\]@!$&''()*+,;=%-]+$'
    )
  ),
  add constraint store_settings_google_maps_url_safe check (
    google_maps_url is null
    or (
      length(google_maps_url) <= 500
      and google_maps_url !~ '[[:space:][:cntrl:]]'
      and google_maps_url ~* '^https://(maps\.app\.goo\.gl/|goo\.gl/maps/|maps\.google\.[a-z.]+/|(www\.)?google\.[a-z.]+/maps)'
    )
  );

update public.store_settings
set
  store_name = case when store_name = 'الأوائل' then 'الصيني للعبايات' else store_name end,
  contact_address = case
    when contact_address is null
      or btrim(contact_address) = ''
      or contact_address = 'صنعاء، الجمهورية اليمنية'
    then 'تعز - التربة - الحامد مول'
    else contact_address
  end
where id = true;
