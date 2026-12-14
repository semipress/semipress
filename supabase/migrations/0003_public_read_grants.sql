-- The site reads these tables with Supabase's public (anon) key, and with a
-- signed-in reader's key (authenticated). Row-level security decides which rows
-- they see; this decides that they may read the tables at all, and nothing more:
-- no inserts, updates or deletes, and no other table (the migration-tracking
-- table stays private). Granting explicitly means Semipress works whether or not
-- the project was set to grant API access to new tables automatically, and it
-- keeps that setting off-able, which is the safer default.
--
-- Plain Postgres (CI, a local test database) has no anon/authenticated roles,
-- so each grant is skipped where the role doesn't exist.
do $$
declare
  r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format(
        'grant usage on schema public to %I; grant select on table series, post, diagram, post_diagram, page, site_setting, redirect, extension_setting to %I',
        r, r
      );
    end if;
  end loop;
end $$;
