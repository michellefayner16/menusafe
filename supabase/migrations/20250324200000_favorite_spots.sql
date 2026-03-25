-- User-saved favorite dining spots (name + optional notes)

create table public.favorite_spots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  notes text,
  created_at timestamptz not null default now()
);

create index favorite_spots_user_id_idx on public.favorite_spots (user_id);
create index favorite_spots_created_at_idx on public.favorite_spots (user_id, created_at desc);

alter table public.favorite_spots enable row level security;

drop policy if exists "favorite_spots_select_own" on public.favorite_spots;
drop policy if exists "favorite_spots_insert_own" on public.favorite_spots;
drop policy if exists "favorite_spots_update_own" on public.favorite_spots;
drop policy if exists "favorite_spots_delete_own" on public.favorite_spots;

create policy "favorite_spots_select_own"
  on public.favorite_spots for select
  using (auth.uid() = user_id);

create policy "favorite_spots_insert_own"
  on public.favorite_spots for insert
  with check (auth.uid() = user_id);

create policy "favorite_spots_update_own"
  on public.favorite_spots for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "favorite_spots_delete_own"
  on public.favorite_spots for delete
  using (auth.uid() = user_id);
