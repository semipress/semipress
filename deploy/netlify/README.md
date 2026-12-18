# Netlify

The free host Semipress recommends for sites that earn money, with a build that needs no change
to the site's code. **Tested by hand** on a real
Netlify free account, using Netlify's command line and a build on the tester's own computer.
Not tested: builds on Netlify's own servers from a GitHub repository, the "Deploy to Netlify"
button (written, see below), a custom domain, extension pages and sending email. There is no guided skill yet.

## Before you choose it

- **Cost and the free plan's hard limit.** The free plan gives 300 credits a month. Bandwidth
  costs 20 credits per GB, 2 credits per 10,000 requests, 10 credits per GB-hour of server time
  and 15 credits per production deploy; by those rates 300 credits is roughly 15 GB of traffic,
  about 1.5 million requests, or about 20 deploys. **When the credits run out, Netlify pauses
  all your projects and visitors see a "Site not available" page** until the next billing cycle
  or until you upgrade. A small publication should stay well inside; a post that suddenly goes
  viral might not. The Personal plan is $9 a month with 1,000 credits (Netlify's guide). See Netlify's current pricing.
- **New sites start private.** Teams created since July 28, 2026 start with project visibility
  set to private, so visitors see a Netlify login page. After the first successful deploy, go to
  your project's **Project configuration, General, Visitor access, Project visibility** and
  choose **Make public**. (A private site also can't receive webhooks, for example from Stripe.)
- **The server runs in Ohio, and the free plan can't change that.** Pages that Netlify has
  cached loaded in about half a second in our tests (from one laptop); the few that ask the database every time
  (`sitemap.xml`, `robots.txt`) take 0.8 to 1.4 seconds when your Supabase project is on the
  other side of the world (we tested Ohio to Sydney). Changing region is a Pro plan feature.
- **Commercial use.** Netlify's own comparison guide says: "Unlike Vercel, Netlify’s free plan can
  be used for commercial projects and businesses" (netlify.com/guides/netlify-vs-vercel). That
  is Netlify's marketing page, not the agreement itself, which we could not read; check the
  current terms before relying on it.

## Settings

The `netlify.toml` at the top of this repository already says them: build from the `web` folder
with `npm run build`; Netlify's Next.js support handles the rest. You add two variables
(see [../README.md](../README.md)): `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
Do not set `SEMIPRESS_OUTPUT`; Netlify uses its own build.

## The "Deploy to Netlify" button (written from Netlify's docs, never clicked)

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/semipress/semipress)

What Netlify's docs say it does: it copies this whole repository into **your own GitHub
account** (a copy, not a fork), builds it on Netlify's servers, and asks you for the two
public values listed under `[template.environment]` in [../../netlify.toml](../../netlify.toml).
Open `web/.env.local` on your computer and copy those two values across. Never paste the
secret key, the database address or the database password.

What we don't know, because it needs a real sign-in and a click-through:

- Whether Netlify shows the two boxes when the build folder is `web` (its docs say template
  settings "can't be used for sites with a different base directory"; ours is set in
  `netlify.toml`, not in the button's address, so it may be fine).
- Whether a build on Netlify's own servers works from the repository's workspace layout
  (we only tested building on our own computer).
- The copy is separate from the folder on your computer. `semi update` updates your computer's
  copy, not the one on GitHub, so after an update you would copy the new files across (or
  deploy from your computer with the command line below). Writing and settings changes are not
  affected: **Update site** in the Studio reaches the live site either way.
- A new site starts private (see above): make it public after the first deploy.

The `semipress-deploy` skill doesn't offer the button until someone has tried it end to end.

## Steps with the command line (what we tested)

From the top folder of your copy of Semipress:

1. `npx netlify-cli login` (opens your browser; approve).
2. `npx netlify-cli sites:create --name <a-name> --filter @semipress/web`
3. `npx netlify-cli env:set NEXT_PUBLIC_SUPABASE_URL <your project address> --filter @semipress/web`
   and the same for `NEXT_PUBLIC_SUPABASE_ANON_KEY` with your publishable key.
4. `npx netlify-cli deploy --build --prod --filter @semipress/web`
5. Make the project public (see above), then open the `*.netlify.app` address.

## What we measured

- Build and deploy: about 55 seconds for the build, about 60 seconds in all.
- Every page and route worked (home, posts, the `.md` version, feed, `llms.txt`, sitemap, robots,
  series, unknown addresses).
- A published page refreshes every 5 minutes: its age climbed to about 300 seconds, then it was
  rebuilt. New content shows up within about 5 minutes, with no redeploy.
- 100 requests that all ran the server, 10 at a time: 100 succeeded; median first byte 0.6 seconds.
- The server function has 1 GB of memory and a 60-second limit; no 10 ms processor limit as on
  Cloudflare's free plan.
