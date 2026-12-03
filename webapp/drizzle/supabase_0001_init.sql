-- Schema piattaforma su Supabase/Postgres (DEV-008).
-- Esegui nel SQL Editor del progetto Supabase. Un solo database per tutta la piattaforma;
-- ogni locale è isolato da owner_id.

create table if not exists restaurant_settings (
  owner_id text primary key,
  value text not null,
  updated_at text not null
);

create table if not exists demo_orders (
  id text primary key,
  owner_id text not null,
  idempotency_key text not null,
  request_hash text not null,
  payload text not null,
  status text not null,
  version integer not null default 1,
  created_at text not null
);

create unique index if not exists orders_owner_key on demo_orders (owner_id, idempotency_key);
create index if not exists demo_orders_owner_created on demo_orders (owner_id, created_at desc);

create table if not exists platform_records (
  id text primary key,
  namespace text not null,
  owner_id text not null,
  payload text not null,
  version integer not null default 1,
  updated_at text not null
);

create index if not exists platform_records_owner_namespace on platform_records (owner_id, namespace);

-- Accesso solo dal server con service role (bypassa RLS).
alter table restaurant_settings enable row level security;
alter table demo_orders enable row level security;
alter table platform_records enable row level security;
