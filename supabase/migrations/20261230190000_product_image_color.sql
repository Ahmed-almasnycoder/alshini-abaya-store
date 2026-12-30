-- ربط صور المنتج بألوانه اختيارياً (لعرض صورة كل لون عند اختياره في المتجر ولوحة الإدارة).
alter table public.product_images
  add column if not exists color_name text,
  add column if not exists color_hex text;

alter table public.product_images
  drop constraint if exists product_images_color_name_length;

alter table public.product_images
  add constraint product_images_color_name_length
  check (color_name is null or char_length(color_name) <= 40);

alter table public.product_images
  drop constraint if exists product_images_color_hex_format;

alter table public.product_images
  add constraint product_images_color_hex_format
  check (color_hex is null or color_hex ~ '^#[0-9a-fA-F]{6}$');

create index if not exists product_images_product_color_idx
on public.product_images (product_id, color_name)
where color_name is not null;
