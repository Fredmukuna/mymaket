-- Admin panel: anonymous visitor counts, sign-up "last seen", and the
-- "approve new stores" switch. Additive only; touches no existing data.

-- 1. Page views. Anonymous: a random first-party visitor id, no IP address.
create table if not exists public.imaket_page_views (
  id bigint generated always as identity primary key,
  visitor_id text not null check (char_length(visitor_id) between 8 and 64),
  user_id uuid references public.imaket_users(id) on delete set null,
  path text not null check (char_length(path) <= 300),
  referrer_host text check (char_length(referrer_host) <= 200),
  source text check (char_length(source) <= 40),
  country text check (char_length(country) <= 2),
  device text check (device in ('phone', 'computer', 'tablet')),
  created_at timestamptz not null default now()
);
create index if not exists imaket_page_views_created_idx on public.imaket_page_views (created_at desc);
create index if not exists imaket_page_views_visitor_idx on public.imaket_page_views (visitor_id, created_at desc);
create index if not exists imaket_page_views_user_idx on public.imaket_page_views (user_id, created_at desc) where user_id is not null;

-- Only the server (service role) reads or writes visits. No public access at all.
alter table public.imaket_page_views enable row level security;
revoke all on public.imaket_page_views from anon, authenticated;
grant select, insert, delete on public.imaket_page_views to service_role;

-- 2. Visitor summary for the admin Visitors page (one round trip).
create or replace function public.imaket_visitor_stats(since timestamptz, prev_since timestamptz, bucket text default 'day')
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with v as (
    select * from public.imaket_page_views where created_at >= since
  ),
  per as (
    select date_trunc(bucket, created_at) as t, count(distinct visitor_id) as visitors, count(*) as views
    from v group by 1
  ),
  signups as (
    select date_trunc(bucket, created_at) as t, count(*) as n
    from public.imaket_users where created_at >= since group by 1
  )
  select jsonb_build_object(
    'visitors', (select count(distinct visitor_id) from v),
    'views', (select count(*) from v),
    'prev_visitors', (select count(distinct visitor_id) from public.imaket_page_views where created_at >= prev_since and created_at < since),
    'online', (select count(distinct visitor_id) from public.imaket_page_views where created_at >= now() - interval '5 minutes'),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object('t', per.t, 'visitors', per.visitors, 'views', per.views, 'signups', coalesce(signups.n, 0)) order by per.t)
      from per left join signups using (t)
    ), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(x) from (select path as label, count(*) as value from v group by path order by 2 desc limit 8) x), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(x) from (select coalesce(source, 'Direct') as label, count(distinct visitor_id) as value from v group by 1 order by 2 desc limit 8) x), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(x) from (select coalesce(country, '??') as label, count(distinct visitor_id) as value from v group by 1 order by 2 desc limit 8) x), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(x) from (select coalesce(device, 'computer') as label, count(distinct visitor_id) as value from v group by 1 order by 2 desc) x), '[]'::jsonb)
  );
$$;

-- 3. Last time each account was seen (latest page view or sign-in).
create or replace function public.imaket_accounts_last_seen()
returns table (user_id uuid, last_seen timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, greatest(
    (select max(p.created_at) from public.imaket_page_views p where p.user_id = u.id),
    (select a.last_sign_in_at from auth.users a where a.id = u.id)
  )
  from public.imaket_users u;
$$;

revoke all on function public.imaket_visitor_stats(timestamptz, timestamptz, text) from public, anon, authenticated;
revoke all on function public.imaket_accounts_last_seen() from public, anon, authenticated;
grant execute on function public.imaket_visitor_stats(timestamptz, timestamptz, text) to service_role;
grant execute on function public.imaket_accounts_last_seen() to service_role;

-- 4. "Approve stores before they go live": when the admin switch is on, new stores start as pending.
create or replace function imaket_private.hold_new_store()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce((select value from public.imaket_platform_settings where key = 'approve_new_stores')::text, 'false') = 'true' then
    new.status := 'pending';
  end if;
  return new;
end;
$$;

create or replace trigger imaket_creators_hold_new
  before insert on public.imaket_creators
  for each row execute function imaket_private.hold_new_store();

-- 5. Old visits are trimmed after 13 months (run from the cleanup cron).
create or replace function public.imaket_trim_page_views()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.imaket_page_views where created_at < now() - interval '13 months';
$$;
revoke all on function public.imaket_trim_page_views() from public, anon, authenticated;
grant execute on function public.imaket_trim_page_views() to service_role;
