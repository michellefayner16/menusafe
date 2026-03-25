-- MenuSafe core schema (run in Supabase SQL Editor or via supabase db push)

-- 1) profiles — tied to Supabase Auth users
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  allergens text[] not null default '{}',
  scan_count integer not null default 0,
  subscription_status text not null default 'free',
  terms_accepted_at timestamptz
);

-- 2) restaurants
create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  claimed boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3) menu_items
create table public.menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  item_name text not null,
  ingredients text,
  allergens_present text[] not null default '{}',
  cross_contamination_risk boolean,
  restaurant_notes text,
  verified_by_restaurant boolean not null default false,
  created_at timestamptz not null default now()
);

-- 4) scans
create table public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  restaurant_id uuid references public.restaurants (id) on delete set null,
  raw_image_url text,
  results jsonb,
  created_at timestamptz not null default now()
);

create index menu_items_restaurant_id_idx on public.menu_items (restaurant_id);
create index scans_user_id_idx on public.scans (user_id);
create index scans_restaurant_id_idx on public.scans (restaurant_id);
create index scans_created_at_idx on public.scans (created_at desc);
