-- Accounts can sync training even before the player chooses a public handle.
create table if not exists public.sq_progress (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check(revision > 0),
  progress jsonb not null check(jsonb_typeof(progress) = 'object')
);
alter table public.sq_progress enable row level security;
revoke all on public.sq_progress from public, anon, authenticated;
grant select,insert,update on public.sq_progress to authenticated;
create policy own_training on public.sq_progress for all to authenticated
 using ((select auth.uid()) = owner)
 with check ((select auth.uid()) = owner);
