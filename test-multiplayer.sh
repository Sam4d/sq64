#!/usr/bin/env bash
# With the local fixture preview running, use URL=http://localhost:4192 bash test-multiplayer.sh
set -eu
: "${URL:?Set URL to the local fixture preview}"
db=$(docker run --rm -d -p 127.0.0.1::3000 -e POSTGRES_PASSWORD="$(openssl rand -hex 24)" postgres:16-alpine -c listen_addresses=localhost)
cleanup() {
  if [ -n "${rest:-}" ]; then docker stop "$rest" >/dev/null; fi
  docker stop "$db" >/dev/null
}
trap cleanup EXIT
for _ in {1..30}; do
  if docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null; then break; fi
  sleep 1
done
(
cat <<'SQL'
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$select current_setting('request.jwt.claim.sub')::uuid$$;
create publication supabase_realtime;
create table auth.users(id uuid primary key);
insert into auth.users values ('00000000-0000-0000-0000-000000000001'), ('00000000-0000-0000-0000-000000000002');
SQL
cat supabase/migrations/*accounts.sql supabase/migrations/*realtime_games.sql
) | docker exec -i "$db" psql -U postgres -v ON_ERROR_STOP=1
rest=$(docker run --rm -d --network container:"$db" -e PGRST_DB_URI=postgres://postgres@127.0.0.1:5432/postgres -e PGRST_DB_ANON_ROLE=service_role postgrest/postgrest:v12.2.3)
export POSTGREST="http://$(docker port "$db" 3000/tcp)"
curl -fsS --retry 8 --retry-all-errors --retry-delay 1 "$POSTGREST/sq_profiles" >/dev/null
node multiplayer-test.js
docker exec -i "$db" psql -U postgres -v ON_ERROR_STOP=1 <<'SQL'
begin;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000001';
do $$ begin
assert (select count(*) from sq_matches)=2;
assert (select count(*) from sq_links)=1;
assert not has_table_privilege('sq_matches','UPDATE');
assert not has_table_privilege('sq_links','INSERT');
end $$;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-000000000003';
do $$ begin
assert not exists(select 1 from sq_matches);
assert not exists(select 1 from sq_links);
end $$;
rollback;
SQL
