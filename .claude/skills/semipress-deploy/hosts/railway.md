# Putting the site online on Railway

Read `semipress/deploy/node/README.md` first: it has the exact settings and what we measured.
Everything here was run by hand from the command line on a real Railway account, and again through this guide by the project's author on 2026-12-29; no other writer has used
it yet, and Railway's screens and options change. When the writer's screen doesn't match, ask what
they see. Never guess at a button.

No GitHub is needed for this route: you upload the site's code from the writer's computer.

## Say this before starting (plain words, in your own phrasing)
- Railway charges for what the site uses, with a monthly plan around **$5** that includes some
  usage; a small publication used well under that in our test. New accounts get a one-time trial
  credit without a card, but to keep the site running after the trial they need a paid plan and a
  card. The free plan **puts sites to sleep**, which isn't right for a publication.
- There's no cap that takes the site down when it gets popular; they simply pay for what's used.
- It's for **their own** site. Railway's terms don't allow running other people's sites in your
  account.
- Don't quote prices as fact: say "about" and send them to Railway's pricing page.

## Steps
Work from `semipress/`. Ask before each step that creates something in their Railway account.

1. **Account.** They sign up at railway.com. Tell them to read the current pricing and terms.
2. **Sign in from this computer.** Run `npx @railway/cli login`. A Railway page opens in their
   browser; they click to authorize. Check with `npx @railway/cli whoami`.
3. **Create the project and an empty service.** Ask what to call it. Run
   `npx @railway/cli init --name <name>`, then
   `npx @railway/cli add --service web --variables "SEMIPRESS_OUTPUT=standalone" --variables "HOSTNAME=0.0.0.0" --variables "NEXT_TELEMETRY_DISABLED=1"`.
   If it asks what you need, choose an empty service.
4. **Give it the two public values.** Run `npm run semi -- host-vars railway`. It reads
   `web/.env.local` itself and sends only these two to the **web** service, so nothing is copied by
   hand and you never see a value. (If it fails, the writer can add them in the Railway page: the
   **web** service, **Variables**, **New Variable**.)
   - `NEXT_PUBLIC_SUPABASE_URL`: the project web address (`https://....supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the **publishable** key (starts `sb_publishable_`).
   They must be saved **before** the first build. **Warn plainly: never add the database address,
   database password or secret key to Railway.**
5. **Tell Railway how to build and start the site.** Run, using the exact commands in
   `semipress/deploy/node/README.md` ("Settings"):
   `npx @railway/cli variable set --service web --skip-deploys "RAILPACK_BUILD_CMD=<build command>" "RAILPACK_START_CMD=<start command>"`.
   (Railway's builder ignores `railway.json` for these.)
6. **Check nothing secret goes up.** `railway up` sends the folder minus what Git ignores (Railway's
   docs say so; we have not tested it with a real `.env.local` present), so the shared secret check
   must have passed.
7. **Build and upload.** Run `npx @railway/cli up --service web --ci`. It takes a minute or two.
   Then `npx @railway/cli domain --service web` prints the address (`https://....up.railway.app`).
8. **Put it near their database.** A new service starts in Amsterdam. Ask where their Supabase
   project is (in Supabase: Project Settings, General). Railway's regions are US West, US East,
   Amsterdam and Singapore. If theirs isn't Amsterdam, move it: for Singapore,
   `npx @railway/cli scale --service web asia-southeast1-eqsg3a=1 ams=0` (the other regions'
   names are in `semipress/deploy/node/README.md`, step 5 of the Railway steps; only Amsterdam
   and Singapore were tested). It rebuilds (about 6 minutes). In our test this roughly halved the time for pages that ask the
   database. It's about speed only; the site works either way.

Then run the shared "Check the live site" step.

## If something goes wrong
- **"No start command detected".** Step 5 wasn't saved.
- **The build fails or the site starts then stops.** Look at the logs with
  `npx @railway/cli logs --service web`. Likely: a missing or mistyped variable (step 4), or
  `HOSTNAME` missing (step 3).
- **404 from the Railway address right after deploy.** Give it a minute; check the service shows
  as running in Railway's page.
- **The site is slow on pages that ask the database.** Step 8.
- **The site sleeps or shows an error after the trial ends.** They need the paid plan.

## Updating later
- Writing and settings: **Update site** in the Studio. No redeploy.
- After a Semipress update (`semipress-update`): run step 7's `up` again from `semipress/`. Redeploying
  only costs the build's usage, which is small.
