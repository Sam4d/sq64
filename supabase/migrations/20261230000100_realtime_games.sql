-- Allow participants to receive their own games and friend requests.
-- Writes still go through the authenticated chess server.
grant select on public.sq_links, public.sq_matches to authenticated;
drop policy if exists participants_read on public.sq_links;
create policy participants_read on public.sq_links for select to authenticated
using ((select auth.uid()) in (sender, recipient));
drop policy if exists participants_read on public.sq_matches;
create policy participants_read on public.sq_matches for select to authenticated
using ((select auth.uid()) in (sender, recipient));

do $$
declare rel text;
begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    foreach rel in array array['sq_links','sq_matches'] loop
      if not exists (select 1 from pg_publication_tables
        where pubname='supabase_realtime' and schemaname='public' and tablename=rel) then
        execute format('alter publication supabase_realtime add table public.%I',rel);
      end if;
    end loop;
  end if;
end $$;

-- Two players can send invitations at the same time.
create unique index if not exists sq_one_active_match
  on public.sq_matches(least(sender,recipient), greatest(sender,recipient))
  where state in ('invited','playing');
