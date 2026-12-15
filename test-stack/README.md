# Test stack

A self-contained copy of what the site and the `semi` CLI talk to, so tests never need a
real publication's database:

- a **throwaway database** created on a Postgres running on this computer (and dropped afterwards),
  with the real migrations applied by `semi migrate`;
- **PostgREST**, the REST layer Supabase runs in front of Postgres, which the site reads through;
- a small **storage stub** (`storage-stub.mjs`) for the images and diagram pictures `semi publish` uploads;
- a **fixture publication** in `content/` ("The Quiet Desk", made up) published into it: a series of
  three posts (the newest has a diagram and a prompt block, the first has a picture), a post outside
  the series, a draft, About, Privacy Policy and Terms of Service pages, a logo, icon and favicon.

Nothing here is real, so the tests that need "a published post in a series" or "an About page" find them
without anyone's live data.

## Run it

You need a Postgres on this computer and the PostgREST program.

```bash
# any local Postgres will do; the stack makes its own database inside it
export SEMIPRESS_TEST_PG_URL=postgres://postgres:pw@127.0.0.1:5432/postgres
export POSTGREST_BIN=$(which postgrest)        # for example after: brew install postgrest

npm run test:stack          # the site's database tests (web/test)
npm run test:stack:e2e      # the site's browser tests (web/e2e)
npm run test:stack:unit     # this folder's own tests (no database needed)
```

To run anything else with the stack's environment:
`node test-stack/run.mjs -- <command>` (add `--no-rest` before `--` to skip PostgREST when the command
only needs the database and the published fixture).

## Safety

The stack refuses any database address that isn't on this computer (`127.0.0.1`, `localhost`), and it
only ever creates and drops its own `semipress_stack_<random>` database; it never publishes into a
database that already holds a publication. It also creates the roles `anon`, `authenticated` and
`authenticator` in that Postgres if they're missing (Supabase has them; plain Postgres doesn't).

## Status

The database, migrations, storage stub, fixture publish and clean-up are tested. Running the site's
tests through PostgREST needs the PostgREST program on the machine; see the roadmap's
"Testing & tooling" for what's left.
