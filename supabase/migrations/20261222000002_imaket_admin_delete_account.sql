-- Admin: permanently delete an account in one transaction.
-- Refuses admins, and store owners with sales or payouts (those records must be kept);
-- ban those instead. Orders a shopper placed are kept, with the account link removed.
create or replace function public.imaket_admin_delete_account(target uuid, acting_admin uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  t_role text;
  store uuid;
begin
  if not exists (select 1 from public.imaket_users where id = acting_admin and role = 'admin') then
    raise exception 'not_admin';
  end if;
  if target = acting_admin then raise exception 'self'; end if;

  select role into t_role from public.imaket_users where id = target;
  if t_role is null then raise exception 'not_found'; end if;
  if t_role = 'admin' then raise exception 'is_admin'; end if;

  select id into store from public.imaket_creators where user_id = target;
  if store is not null then
    if exists (select 1 from public.imaket_order_items where creator_id = store)
       or exists (select 1 from public.imaket_payouts where creator_id = store) then
      raise exception 'has_sales';
    end if;
    -- Store with no sales: remove its products and store data first.
    delete from public.imaket_analytics_events where creator_id = store or product_id in (select id from public.imaket_products where creator_id = store);
    delete from public.imaket_reviews where product_id in (select id from public.imaket_products where creator_id = store);
    delete from public.imaket_tickets where creator_id = store;
    delete from public.imaket_bookings where creator_id = store;
    delete from public.imaket_services where creator_id = store;
    delete from public.imaket_events where creator_id = store;
    delete from public.imaket_shipments where creator_id = store;
    delete from public.imaket_shipping_rates where creator_id = store;
    delete from public.imaket_coupons where creator_id = store;
    delete from public.imaket_affiliates where creator_id = store;
    delete from public.imaket_products where creator_id = store;
  end if;

  -- Deleting the login removes the profile, store and personal data (cascades);
  -- orders, downloads and visits stay, unlinked from the account.
  delete from auth.users where id = target;
  return 'deleted';
end;
$$;

revoke all on function public.imaket_admin_delete_account(uuid, uuid) from public, anon, authenticated;
grant execute on function public.imaket_admin_delete_account(uuid, uuid) to service_role;
