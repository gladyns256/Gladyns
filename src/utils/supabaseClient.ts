import { createClient, SupabaseClient } from '@supabase/supabase-js';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const SUPABASE_PROJECT_ID =
  (env.VITE_SUPABASE_PROJECT_ID || 'zfuqksqhbnkexjxrajvf').trim();

export const SUPABASE_URL = (
  env.VITE_SUPABASE_URL ||
  (SUPABASE_PROJECT_ID ? `https://${SUPABASE_PROJECT_ID}.supabase.co` : '')
).trim();

export const SUPABASE_PUBLISHABLE_KEY = (
  env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
).trim();

export const SUPABASE_STATE_TABLE = 'gladyns_store_state';

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      realtime: {
        params: {
          eventsPerSecond: 4,
        },
      },
    });
  }
  return cachedClient;
}

export const SUPABASE_SETUP_SQL = `create schema if not exists private_gladyns;
revoke all on schema private_gladyns from public, anon, authenticated;

create table if not exists private_gladyns.server_secrets (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table private_gladyns.server_secrets enable row level security;
revoke all on table private_gladyns.server_secrets from public, anon, authenticated;

create table if not exists private_gladyns.admin_vault (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table private_gladyns.admin_vault enable row level security;
revoke all on table private_gladyns.admin_vault from public, anon, authenticated;

create table if not exists public.gladyns_store_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_gladyns_store_state_updated_at
  on public.gladyns_store_state (updated_at desc);

insert into private_gladyns.server_secrets (key, value)
values ('admin_rpc_secret', 'REPLACE_WITH_YOUR_VERCEL_SUPABASE_RPC_ADMIN_SECRET')
on conflict (key) do nothing;

do $$
begin
  insert into private_gladyns.admin_vault (key, value, updated_at)
  select key, value, updated_at
  from public.gladyns_store_state
  where key = 'gladyns_admin_auth_store'
  on conflict (key) do nothing;

  delete from public.gladyns_store_state
  where key = 'gladyns_admin_auth_store' or key like 'gladyns_private_%';
end $$;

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

grant usage on schema public to anon, authenticated;
revoke insert, update, delete on table public.gladyns_store_state from anon, authenticated;
grant select on table public.gladyns_store_state to anon, authenticated;

alter table public.gladyns_store_state enable row level security;

drop policy if exists "gladyns_store_state_select_all" on public.gladyns_store_state;
drop policy if exists "gladyns_store_state_insert_all" on public.gladyns_store_state;
drop policy if exists "gladyns_store_state_update_all" on public.gladyns_store_state;
drop policy if exists "gladyns_store_state_delete_all" on public.gladyns_store_state;
drop policy if exists "gladyns_store_state_select_public_only" on public.gladyns_store_state;

create policy "gladyns_store_state_select_public_only"
  on public.gladyns_store_state for select to anon, authenticated
  using (key <> 'gladyns_admin_auth_store' and key not like 'gladyns_private_%');

create or replace function public.gladyns_rpc_write_public_state(p_key text, p_value jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_allowed boolean;
begin
  if p_key is null or p_value is null then
    raise exception 'Key and value are required' using errcode = '22023';
  end if;
  v_allowed := p_key = any (array[
    'arcmarket_orders','arcmarket_customers','arcmarket_notifications','arcmarket_reviews',
    'arcmarket_restock_alerts_by_customer','arcmarket_activity_logs','arcmarket_activity_stats',
    'arcmarket_product_views','arcmarket_search_analytics','arcmarket_site_traffic',
    'arcmarket_carts_by_customer','arcmarket_wishlists_by_customer','arcmarket_addresses_by_customer',
    'arcmarket_recent_by_customer','arcmarket_customer_preferences','arcmarket_promos_by_customer'
  ]);
  if not v_allowed then
    raise exception 'Unauthorized key for public RPC write: %', p_key using errcode = '42501';
  end if;
  if octet_length(p_value::text) > 4194304 then
    raise exception 'Payload exceeds 4MB limit' using errcode = '22023';
  end if;
  insert into public.gladyns_store_state (key, value, updated_at)
  values (p_key, p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return true;
end;
$$;

revoke all on function public.gladyns_rpc_write_public_state(text, jsonb) from public;
grant execute on function public.gladyns_rpc_write_public_state(text, jsonb) to anon, authenticated;

create or replace function public.gladyns_rpc_admin_write_state(p_key text, p_value jsonb, p_secret text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
begin
  if p_key = 'gladyns_admin_auth_store' or p_key like 'gladyns_private_%' then
    raise exception 'Use gladyns_rpc_write_admin_auth for admin vault' using errcode = '42501';
  end if;
  select value into v_expected from private_gladyns.server_secrets where key = 'admin_rpc_secret';
  if v_expected is null or p_secret is null or p_secret <> v_expected then
    raise exception 'Forbidden: invalid admin RPC secret' using errcode = '42501';
  end if;
  insert into public.gladyns_store_state (key, value, updated_at)
  values (p_key, p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  return true;
end;
$$;

revoke all on function public.gladyns_rpc_admin_write_state(text, jsonb, text) from public;
grant execute on function public.gladyns_rpc_admin_write_state(text, jsonb, text) to anon, authenticated;

create or replace function public.gladyns_rpc_read_admin_auth(p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_auth jsonb;
begin
  select value into v_expected from private_gladyns.server_secrets where key = 'admin_rpc_secret';
  if v_expected is null or p_secret is null or p_secret <> v_expected then
    raise exception 'Forbidden: invalid admin RPC secret' using errcode = '42501';
  end if;
  select value into v_auth from private_gladyns.admin_vault where key = 'gladyns_admin_auth_store';
  return v_auth;
end;
$$;

revoke all on function public.gladyns_rpc_read_admin_auth(text) from public;
grant execute on function public.gladyns_rpc_read_admin_auth(text) to anon, authenticated;

create or replace function public.gladyns_rpc_write_admin_auth(p_value jsonb, p_secret text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_expected text;
  v_email text;
begin
  select value into v_expected from private_gladyns.server_secrets where key = 'admin_rpc_secret';
  if v_expected is null or p_secret is null or p_secret <> v_expected then
    raise exception 'Forbidden: invalid admin RPC secret' using errcode = '42501';
  end if;
  v_email := lower(trim(coalesce(p_value->>'email', '')));
  if v_email = '' or v_email not like '%@gladyns.mom' then
    raise exception 'Admin email must end with @gladyns.mom' using errcode = '42501';
  end if;
  insert into private_gladyns.admin_vault (key, value, updated_at)
  values ('gladyns_admin_auth_store', p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
  delete from public.gladyns_store_state where key = 'gladyns_admin_auth_store';
  return true;
end;
$$;

revoke all on function public.gladyns_rpc_write_admin_auth(jsonb, text) from public;
grant execute on function public.gladyns_rpc_write_admin_auth(jsonb, text) to anon, authenticated;

create or replace function public.gladyns_emergency_logout_all_admins()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_next_version integer;
begin
  update private_gladyns.admin_vault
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

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gladyns_store_state'
  ) then
    alter publication supabase_realtime add table public.gladyns_store_state;
  end if;
end $$;`;
