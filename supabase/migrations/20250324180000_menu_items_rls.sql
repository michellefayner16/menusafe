alter table public.menu_items enable row level security;

drop policy if exists "menu_items_select_authenticated" on public.menu_items;

create policy "menu_items_select_authenticated"
  on public.menu_items for select
  using (auth.role() = 'authenticated');
