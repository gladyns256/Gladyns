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

export const SUPABASE_SETUP_SQL = `-- Run once in Supabase SQL Editor (Project: ${SUPABASE_PROJECT_ID})
create table if not exists public.gladyns_store_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_gladyns_store_state_updated_at
  on public.gladyns_store_state (updated_at desc);

create or replace function public.set_gladyns_updated_at()
returns trigger
language plpgsql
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
grant select, insert, update on table public.gladyns_store_state to anon, authenticated;

alter table public.gladyns_store_state enable row level security;

drop policy if exists "gladyns_store_state_select_all" on public.gladyns_store_state;
create policy "gladyns_store_state_select_all"
  on public.gladyns_store_state for select to anon, authenticated using (true);

drop policy if exists "gladyns_store_state_insert_all" on public.gladyns_store_state;
create policy "gladyns_store_state_insert_all"
  on public.gladyns_store_state for insert to anon, authenticated with check (true);

drop policy if exists "gladyns_store_state_update_all" on public.gladyns_store_state;
create policy "gladyns_store_state_update_all"
  on public.gladyns_store_state for update to anon, authenticated using (true) with check (true);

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
