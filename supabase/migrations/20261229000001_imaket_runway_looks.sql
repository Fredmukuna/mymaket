-- Runway: stores put together "looks" (a full-body photo plus the products in it) that walk
-- down the /runway page. Shoppers tap a look to see and order every piece.
create table if not exists public.imaket_looks (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.imaket_creators(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 80),
  photo_url text check (photo_url is null or (char_length(photo_url) <= 600 and photo_url ~ '^https://')),
  photo_style text not null default 'card' check (photo_style in ('cutout', 'card')),
  product_ids uuid[] not null check (cardinality(product_ids) between 1 and 8),
  status text not null default 'live' check (status in ('draft', 'live')),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists imaket_looks_creator_idx on public.imaket_looks (creator_id, position);
create index if not exists imaket_looks_live_idx on public.imaket_looks (status, created_at desc);

-- A look can only hold the store's own products.
create or replace function public.imaket_looks_check()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from unnest(new.product_ids) as pid
     where not exists (select 1 from public.imaket_products p where p.id = pid and p.creator_id = new.creator_id)
  ) then
    raise exception 'not_your_product';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create or replace trigger imaket_looks_check
  before insert or update on public.imaket_looks
  for each row execute function public.imaket_looks_check();

alter table public.imaket_looks enable row level security;
revoke all on public.imaket_looks from anon, authenticated;
grant select on public.imaket_looks to anon, authenticated;
grant insert, update, delete on public.imaket_looks to authenticated;
grant all on public.imaket_looks to service_role;

-- Everyone sees live looks from active stores; a store also sees its own drafts.
create policy looks_read on public.imaket_looks
  for select to anon, authenticated
  using (
    (status = 'live' and exists (select 1 from public.imaket_creators c where c.id = creator_id and c.status = 'active'))
    or creator_id in (select c.id from public.imaket_creators c where c.user_id = (select auth.uid()))
  );

create policy looks_owner_insert on public.imaket_looks
  for insert to authenticated
  with check (creator_id in (select c.id from public.imaket_creators c where c.user_id = (select auth.uid())));

create policy looks_owner_update on public.imaket_looks
  for update to authenticated
  using (creator_id in (select c.id from public.imaket_creators c where c.user_id = (select auth.uid())))
  with check (creator_id in (select c.id from public.imaket_creators c where c.user_id = (select auth.uid())));

create policy looks_owner_delete on public.imaket_looks
  for delete to authenticated
  using (creator_id in (select c.id from public.imaket_creators c where c.user_id = (select auth.uid())));
