-- "Record a sale": sellers mark WhatsApp sales in Creator studio. Each tap lowers stock
-- (for tracked products) and is kept as a sale, so stores and admins see real sales numbers.
create table if not exists public.imaket_recorded_sales (
  id bigint generated always as identity primary key,
  creator_id uuid not null references public.imaket_creators(id) on delete cascade,
  product_id uuid references public.imaket_products(id) on delete set null,
  title text not null,
  quantity integer not null check (quantity <> 0 and quantity between -50 and 50),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  currency text not null,
  recorded_by uuid references public.imaket_users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists imaket_recorded_sales_creator_idx on public.imaket_recorded_sales (creator_id, created_at desc);
create index if not exists imaket_recorded_sales_product_idx on public.imaket_recorded_sales (product_id);

alter table public.imaket_recorded_sales enable row level security;
revoke all on public.imaket_recorded_sales from anon, authenticated;
grant select on public.imaket_recorded_sales to authenticated;
grant select, insert, delete on public.imaket_recorded_sales to service_role;

create policy recorded_sales_read on public.imaket_recorded_sales
  for select to authenticated
  using (
    creator_id in (select c.id from public.imaket_creators c where c.user_id = (select auth.uid()))
    or (select imaket_private.is_admin())
  );

-- Record (qty > 0) or undo (qty < 0) a sale of one of your own products.
create or replace function public.imaket_record_sale(p_product uuid, p_qty integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  p record;
  new_qty integer;
begin
  if p_qty is null or p_qty = 0 or p_qty < -50 or p_qty > 50 then raise exception 'bad_quantity'; end if;

  select pr.id, pr.creator_id, pr.title, pr.price, pr.currency, pr.track_inventory, pr.inventory_qty
    into p
    from public.imaket_products pr
    join public.imaket_creators c on c.id = pr.creator_id
   where pr.id = p_product and c.user_id = (select auth.uid())
   for update of pr;
  if p.id is null then raise exception 'not_your_product'; end if;

  -- trusted write: lets this function update stock and sales count past the products guard
  perform set_config('imaket.system_write', 'on', true);
  if p.track_inventory then
    if p_qty > 0 and coalesce(p.inventory_qty, 0) < p_qty then raise exception 'not_enough_stock'; end if;
    new_qty := coalesce(p.inventory_qty, 0) - p_qty;
    update public.imaket_products set inventory_qty = new_qty where id = p.id;
  end if;
  update public.imaket_products set sales_count = greatest(0, coalesce(sales_count, 0) + p_qty) where id = p.id;
  perform set_config('imaket.system_write', 'off', true);

  insert into public.imaket_recorded_sales (creator_id, product_id, title, quantity, unit_price, currency, recorded_by)
  values (p.creator_id, p.id, p.title, p_qty, p.price, p.currency, (select auth.uid()));

  return jsonb_build_object('inventory_qty', case when p.track_inventory then new_qty end, 'track_inventory', p.track_inventory);
end;
$$;

revoke all on function public.imaket_record_sale(uuid, integer) from public, anon;
grant execute on function public.imaket_record_sale(uuid, integer) to authenticated;
