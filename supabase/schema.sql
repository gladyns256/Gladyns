-- ============================================================================
-- Gladyns Marketplace — Supabase Cloud Sync Schema
-- Run this once in your Supabase Dashboard -> SQL Editor -> New Query -> Run
-- Project ID: zfuqksqhbnkexjxrajvf
-- ============================================================================

create table if not exists public.gladyns_store_state (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_gladyns_store_state_updated_at
  on public.gladyns_store_state (updated_at desc);

-- Keep updated_at fresh on every upsert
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

-- Enable Row Level Security with policies for the Gladyns Storefront & Admin client
grant usage on schema public to anon, authenticated;
grant select, insert, update on table public.gladyns_store_state to anon, authenticated;

alter table public.gladyns_store_state enable row level security;

drop policy if exists "gladyns_store_state_select_all" on public.gladyns_store_state;
create policy "gladyns_store_state_select_all"
  on public.gladyns_store_state
  for select
  to anon, authenticated
  using (true);

drop policy if exists "gladyns_store_state_insert_all" on public.gladyns_store_state;
create policy "gladyns_store_state_insert_all"
  on public.gladyns_store_state
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "gladyns_store_state_update_all" on public.gladyns_store_state;
create policy "gladyns_store_state_update_all"
  on public.gladyns_store_state
  for update
  to anon, authenticated
  using (true)
  with check (true);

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
