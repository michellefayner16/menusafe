-- Stripe + optional family profiles (Pro: up to 8)

alter table public.profiles
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text;

create index if not exists profiles_stripe_customer_id_idx on public.profiles (stripe_customer_id);
create index if not exists profiles_stripe_subscription_id_idx on public.profiles (stripe_subscription_id);

create table if not exists public.family_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  allergens text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists family_profiles_user_id_idx on public.family_profiles (user_id);

alter table public.family_profiles enable row level security;

drop policy if exists "family_profiles_select_own" on public.family_profiles;
drop policy if exists "family_profiles_insert_own" on public.family_profiles;
drop policy if exists "family_profiles_update_own" on public.family_profiles;
drop policy if exists "family_profiles_delete_own" on public.family_profiles;

create policy "family_profiles_select_own"
  on public.family_profiles for select
  using (auth.uid() = user_id);

create policy "family_profiles_insert_own"
  on public.family_profiles for insert
  with check (auth.uid() = user_id);

create policy "family_profiles_update_own"
  on public.family_profiles for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "family_profiles_delete_own"
  on public.family_profiles for delete
  using (auth.uid() = user_id);
