-- Photo description (alt text) for a product's main photo, written by the seller.
-- Read by screen readers; public like the photo itself. Additive only.
alter table public.imaket_products
  add column if not exists cover_alt text check (cover_alt is null or char_length(cover_alt) <= 250);

grant select (cover_alt) on public.imaket_products to anon, authenticated;
