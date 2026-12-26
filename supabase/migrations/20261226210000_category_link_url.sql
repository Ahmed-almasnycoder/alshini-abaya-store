-- المرحلة 5.3: إضافة عمود اختياري لتخصيص وجهة رابط القسم في المتجر.
-- ⚠️ هذا الملف محلي فقط ولم يُطبَّق على Supabase Production (ncknmtdrbjoduxljlsii).
-- غير مدمر (Additive only): لا يحذف أو يعدّل أي بيانات قائمة أو سياسات RLS.
-- يسمح بالمسارات الداخلية فقط (تبدأ بـ '/' وليست '//' وبلا محارف تحكم أو '\').

alter table public.categories
  add column if not exists link_url text;

alter table public.categories
  add constraint categories_link_url_valid
    check (
      link_url is null
      or (
        char_length(link_url) between 1 and 200
        and link_url = btrim(link_url)
        and link_url like '/%'
        and link_url not like '//%'
        and link_url !~ '[[:cntrl:]\\]'
        and link_url !~* '^/(?:https?:|javascript:|data:|vbscript:)'
      )
    );

comment on column public.categories.link_url is
  'وجهة رابط داخلية اختيارية للقسم (تبدأ بـ /). عند تركها فارغة تُستخدم /abayas?category=<slug>.';
