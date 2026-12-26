create table public.game_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  progress jsonb not null check (
    jsonb_typeof(progress) = 'object' and octet_length(progress::text) <= 262144
  ),
  updated_at timestamptz not null default now()
);

alter table public.game_saves enable row level security;
revoke all on public.game_saves from public, anon, authenticated;
grant select, insert, update on public.game_saves to authenticated;

create policy read_own_save on public.game_saves for select to authenticated
  using ((select auth.uid()) = user_id);

create policy insert_own_save on public.game_saves for insert to authenticated
  with check ((select auth.uid()) = user_id and revision = 1);

create policy update_own_save on public.game_saves for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
