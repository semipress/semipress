# Any host that runs Node (Railway, Render, Fly.io, your own server)

Semipress builds into a self-contained server that these hosts can start. **Tested on Railway
(Hobby plan) only**; the others use the same two commands.

## Settings

| Setting | Value |
| --- | --- |
| Build command | `npm run build -w web && mkdir -p web/.next/standalone/web/.next && cp -R web/.next/static web/.next/standalone/web/.next/static` |
| Start command | `node web/.next/standalone/web/server.js` |
| Variable | `SEMIPRESS_OUTPUT=standalone` (builds the self-contained server) |
| Variables | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (see [../README.md](../README.md)) |
| Variable | `HOSTNAME=0.0.0.0` (lets the host reach the server) |
| Health check (if asked) | `/robots.txt` |

Set the variables **before the first build**. The start file is under `web/` because the code
is a monorepo; the Next.js guides that say `.next/standalone/server.js` don't apply here.
`.next/static` must be copied next to the server, which the build command above does.

## Railway, step by step (what worked)

1. Install the Railway command line and run `railway login` (it opens your browser).
2. In your copy of the code: `railway init`, then `railway add --service web` with the
   variables above (`--variables "NAME=value"`, once per variable).
3. Railway's builder (Railpack) doesn't take the commands from `railway.json`. Set them as two
   more variables on the service: `RAILPACK_BUILD_CMD` (the build command above) and
   `RAILPACK_START_CMD` (the start command above).
4. `railway up --service web`, then `railway domain --service web` for a `*.up.railway.app`
   address.
5. **Region:** Railway's regions are US West (`us-west2`), US East (`us-east4-eqdc4a`), Amsterdam
   (`ams`; the docs also give `europe-west4-drams3a`) and Singapore (`asia-southeast1-eqsg3a`). We
   only used Amsterdam and Singapore. A new service starts in Amsterdam by default. Put it near your Supabase project
   (`railway scale --service web asia-southeast1-eqsg3a=1 ams=0` for Singapore). When we tested
   with Supabase in Sydney, Singapore roughly halved the time for pages that ask the database.
   Changing region rebuilds the site (about 6 minutes).

Measured on Railway: about 100 seconds for the first deploy; 60 to 140 MB of memory and under
0.01 of a processor on average for a small site, which fits inside the Hobby plan's included
usage. Published posts stay cached for 5 minutes, then refresh by themselves.

## Things to know

- The cache for published pages is in the server's memory and files; it is lost when the site is
  redeployed and is not shared between copies. Run one copy.
- Railway's terms allow your own site, including a business one; they don't allow running other
  people's sites in your account. Read their current terms.
- `railway.json` is deprecated by Railway (still works until 2027-01-01), which is why the
  commands above use variables.
