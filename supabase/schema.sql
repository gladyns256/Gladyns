create table if not exists public.gladyns_store_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_gladyns_store_state_updated_at
  on public.gladyns_store_state (updated_at desc);

-- Private server-only config table (ZERO access for anon/authenticated browsers)
create table if not exists public.gladyns_private_config (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.gladyns_private_config enable row level security;
revoke all on table public.gladyns_private_config from public, anon, authenticated;

-- Set your Admin RPC secret (also set SUPABASE_RPC_ADMIN_SECRET to the same value in Vercel / .env)
insert into public.gladyns_private_config (key, value)
values ('admin_rpc_secret', 'gladyns-rpc-guard-2026-change-me')
on conflict (key) do nothing;

-- Keep updated_at fresh on every upsert (pinned search_path for Security Advisor)
create or replace function public.set_gladyns_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_gladyns_store_state_updated_at on public.gladyns_store_state;
create trigger trg_gladyns_store_state_updated_at
before update on public.gladyns_store_state
for each row execute function public.set_gladyns_updated_at();

-- ============================================================================
-- STRICT ROW LEVEL SECURITY (RLS)
-- 1. Public browsers can ONLY read non-sensitive storefront keys (NEVER admin auth hashes).
-- 2. Direct anonymous INSERT / UPDATE / DELETE on gladyns_store_state is BLOCKED.
-- 3. All writes go through validated SECURITY DEFINER RPC functions below.
-- ============================================================================
grant usage on schema public to anon, authenticated;
revoke insert, update, delete on table public.gladyns_store_state from anon, authenticated;
grant select on table public.gladyns_store_state to anon, authenticated;

alter table public.gladyns_store_state enable row level security;

drop policy if exists "gladyns_store_state_select_all" on public.gladyns_store_state;
drop policy if exists "gladyns_store_state_insert_all" on public.gladyns_store_state;
drop policy if exists "gladyns_store_state_update_all" on public.gladyns_store_state;
drop policy if exists "gladyns_store_state_delete_all" on public.gladyns_store_state;

create policy "gladyns_store_state_select_public_only"
  on public.gladyns_store_state
  for select
  to anon, authenticated
  using (
    key <> 'gladyns_admin_auth_store'
    and key not like 'gladyns_private_%'
  );

-- ============================================================================
-- HARDENED RPC #1: Storefront Public Telemetry & Customer State Writes
-- Strictly allowlists ONLY safe storefront keys (blocks product/price/settings tampering).
-- ============================================================================
create or replace function public.gladyns_rpc_write_public_state(
  p_key text,
  p_value jsonb
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allowed boolean;
  v_payload_bytes integer;
begin
  if p_key is null or p_value is null then
    raise exception 'Key and value are required' using errcode = '22023';
  end if;

  v_allowed := p_key = any (array[
    'arcmarket_orders',
    'arcmarket_customers',
    'arcmarket_notifications',
    'arcmarket_reviews',
    'arcmarket_restock_alerts_by_customer',
    'arcmarket_activity_logs',
    'arcmarket_activity_stats',
    'arcmarket_product_views',
    'arcmarket_search_analytics',
    'arcmarket_site_traffic',
    'arcmarket_carts_by_customer',
    'arcmarket_wishlists_by_customer',
    'arcmarket_addresses_by_customer',
    'arcmarket_recent_by_customer',
    'arcmarket_customer_preferences',
    'arcmarket_promos_by_customer'
  ]);

  if not v_allowed then
    raise exception 'Unauthorized key for public RPC write: %', p_key
      using errcode = '42501';
  end if;

  v_payload_bytes := octet_length(p_value::text);
  if v_payload_bytes > 4194304 then
    raise exception 'Payload exceeds 4MB safety limit' using errcode = '22023';
  end if;

  insert into public.gladyns_store_state (key, value, updated_at)
  values (p_key, p_value, now())
  on conflict (key) do update
    set value = excluded.value,
        updated_at = now();

  return true;
end;
$$;

revoke all on function public.gladyns_rpc_write_public_state(text, jsonb) from public;
grant execute on function public.gladyns_rpc_write_public_state(text, jsonb) to anon, authenticated;

-- ============================================================================
-- HARDENED RPC #2: Server-Verified Admin Catalog, Pricing & Settings Writes
-- Called ONLY by Express /api/admin/state/upsert after verifying Admin Session.
-- ============================================================================
create or replace function public.gladyns_rpc_admin_write_state(
  p_key text,
  p_value jsonb,
  p_secret text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
begin
  if p_key is null or p_value is null or p_secret is null then
    raise exception 'Invalid admin RPC arguments' using errcode = '22023';
  end if;

  select value into v_expected
  from public.gladyns_private_config
  where key = 'admin_rpc_secret';

  if v_expected is null or p_secret <> v_expected then
    raise exception 'Forbidden: invalid admin RPC secret' using errcode = '42501';
  end if;

  insert into public.gladyns_store_state (key, value, updated_at)
  values (p_key, p_value, now())
  on conflict (key) do update
    set value = excluded.value,
        updated_at = now();

  return true;
end;
$$;

revoke all on function public.gladyns_rpc_admin_write_state(text, jsonb, text) from public;
grant execute on function public.gladyns_rpc_admin_write_state(text, jsonb, text) to anon, authenticated;

-- ============================================================================
-- HARDENED RPC #3: Server-Only Admin Auth Store Read (Hidden from anon SELECT)
-- ============================================================================
create or replace function public.gladyns_rpc_read_admin_auth(
  p_secret text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_auth jsonb;
begin
  select value into v_expected
  from public.gladyns_private_config
  where key = 'admin_rpc_secret';

  if v_expected is null or p_secret is null or p_secret <> v_expected then
    raise exception 'Forbidden: invalid admin RPC secret' using errcode = '42501';
  end if;

  select value into v_auth
  from public.gladyns_store_state
  where key = 'gladyns_admin_auth_store';

  return v_auth;
end;
$$;

revoke all on function public.gladyns_rpc_read_admin_auth(text) from public;
grant execute on function public.gladyns_rpc_read_admin_auth(text) to anon, authenticated;

create or replace function public.gladyns_emergency_logout_all_admins()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next_version integer;
begin
  update public.gladyns_store_state
  set value = jsonb_set(
        value,
        '{credentialVersion}',
        to_jsonb(coalesce((value->>'credentialVersion')::integer, 1) + 1),
        true
      ),
      updated_at = now()
  where key = 'gladyns_admin_auth_store'
  returning (value->>'credentialVersion')::integer into v_next_version;

  return coalesce(v_next_version, 0);
end;
$$;

revoke all on function public.gladyns_emergency_logout_all_admins() from public, anon, authenticated;

-- Enable Supabase Realtime so Admin edits & new orders sync live across all open browsers
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gladyns_store_state'
  ) then
    alter publication supabase_realtime add table public.gladyns_store_state;
  end if;
end $$;
