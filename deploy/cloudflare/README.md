# Cloudflare Workers

A free home for the site, with limits you should know about. **Tested by hand** on a real
Cloudflare account (Free plan) and locally; there is no guided skill for it yet. The files in
this folder are copied into `web/` when you deploy; nothing here affects other hosts.

## Before you choose it

- **Cost:** Free plan: 100,000 requests a day. The $5 a month Workers plan removes the processor
  limit below and covers all your sites on the account.
- **The free plan's processor limit is real but loose.** Cloudflare says 10 ms of processor time
  per request. A page that has to be built from scratch used 25 to 55 ms for a normal post and
  80 to 220 ms for a very long one (400 KB of text). In a test burst, every normal post worked,
  but 8 of 40 very long posts failed. The cache in this folder fixes repeat visits (0 to 2 ms),
  so only the first visit to a page, every 5 minutes at most, is at risk. A site made of normal
  length posts is fine; a site of very long essays should use the $5 plan.
- **Terms.** Read Cloudflare's current terms for the Free plan before using it for a site that
  earns money. Their agreement says free services may not be used to "process or collect
  personal or business credit card information" on the site; payments through a provider's own
  checkout page are not that, but check.
- **Not tested here:** extension pages, sending email from the site, a custom domain.

## Steps

You need a free Cloudflare account and a terminal. From the top folder of your copy of Semipress:

1. Install the Cloudflare tools without changing your project files:
   `npm install --no-save -w web @opennextjs/cloudflare wrangler`
2. Copy the Cloudflare files into `web/`:
   `cp deploy/cloudflare/open-next.config.ts deploy/cloudflare/worker-cache.mjs web/`
   `cp deploy/cloudflare/wrangler.jsonc.example web/wrangler.jsonc`
3. Open `web/wrangler.jsonc` and replace the three `CHANGE` values: a name for the site, your
   Supabase project address and your publishable key. Git ignores this file and the other
   copied files, so they won't be committed by accident.
4. Build and deploy, from `web/`, with the two values in the terminal for the build:
   `cd web`
   `NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... npx opennextjs-cloudflare build`
   `npx wrangler login` (opens your browser; sign in and approve)
   `npx wrangler deploy`
5. The first deploy gives your account a free `*.workers.dev` address and prints the site's
   address. You can rename the account address in the Cloudflare dashboard (Workers).

To update after a new Semipress version: `git pull`, repeat step 4's build and deploy.

## What the files do

| File | Purpose |
| --- | --- |
| `open-next.config.ts` | Tells Cloudflare's Next.js adapter to use its defaults |
| `worker-cache.mjs` | Keeps each page for 5 minutes at Cloudflare's edge (matching the site's own refresh time). Adds an `x-semipress-cache: HIT` or `MISS` header you can check |
| `wrangler.jsonc.example` | The deploy settings: the name, the two public Supabase values, and flags the adapter needs |

The two Supabase values are public by design (see [../README.md](../README.md)). Never put the
database password or service-role key on Cloudflare.
