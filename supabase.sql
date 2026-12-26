-- Run once in the connected Supabase SQL editor. Only the authenticated server function accesses these tables.
create table if not exists public.sq_profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 handle text unique not null check(handle ~ '^[a-z0-9_]{3,22}$')
);
create table if not exists public.sq_history (
 owner uuid references public.sq_profiles(id) on delete cascade,
 local_id bigint, game jsonb not null, primary key(owner,local_id)
);
create table if not exists public.sq_links (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references public.sq_profiles(id) on delete cascade,
 recipient uuid not null references public.sq_profiles(id) on delete cascade,
 accepted boolean not null default false,check(sender<>recipient)
);
create unique index if not exists sq_pair on public.sq_links(least(sender,recipient),greatest(sender,recipient));
create table if not exists public.sq_matches (
 id uuid primary key default gen_random_uuid(),
 sender uuid not null references public.sq_profiles(id) on delete cascade,
 recipient uuid not null references public.sq_profiles(id) on delete cascade,
 state text not null default 'invited', moves text[] not null default '{}',
 draw_by uuid, revision int not null default 0, created_at timestamptz not null default now(),check(sender<>recipient)
);
alter table public.sq_profiles enable row level security;
alter table public.sq_history enable row level security;
alter table public.sq_links enable row level security;
alter table public.sq_matches enable row level security;
revoke all on public.sq_profiles,public.sq_history,public.sq_links,public.sq_matches from anon,authenticated;
grant all on public.sq_profiles,public.sq_history,public.sq_links,public.sq_matches to service_role;
