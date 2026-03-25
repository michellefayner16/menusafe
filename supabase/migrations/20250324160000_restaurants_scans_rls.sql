-- Allow authenticated users to save restaurants and their own scans

alter table public.restaurants enable row level security;
alter table public.scans enable row level security;

drop policy if exists "restaurants_insert_authenticated" on public.restaurants;
drop policy if exists "restaurants_select_authenticated" on public.restaurants;

create policy "restaurants_insert_authenticated"
  on public.restaurants for insert
  with check (auth.role() = 'authenticated');

create policy "restaurants_select_authenticated"
  on public.restaurants for select
  using (auth.role() = 'authenticated');

drop policy if exists "scans_select_own" on public.scans;
drop policy if exists "scans_insert_own" on public.scans;
drop policy if exists "scans_update_own" on public.scans;

create policy "scans_select_own"
  on public.scans for select
  using (auth.uid() = user_id);

create policy "scans_insert_own"
  on public.scans for insert
  with check (auth.uid() = user_id);

create policy "scans_update_own"
  on public.scans for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
