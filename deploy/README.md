# Putting the site online

Semipress's public site is an ordinary Next.js app in `web/`. It only needs two public
values from your Supabase project (the project address and the publishable key) and can run
on several hosts. Pick the one that fits how you publish. Your writing stays in files on your
computer whichever you choose; the host only runs the site.

| Host | Cost for a small site | Good for | Status |
| --- | --- | --- | --- |
| **Vercel** | Free for non-commercial use; Pro $20 a month otherwise | Simple, if you already use it; free only for non-commercial sites | Guided (written from Vercel's docs; not run on a real account) |
| **Cloudflare Workers** | Free; $5 a month removes the free plan's CPU limit | Technical writers who want a free host that never pauses; needs a terminal | Tested by hand; documented, not planned for a guided skill. See [cloudflare/](cloudflare/README.md) |
| **Railway** | $5 a month (Hobby plan) | A steady price and no CPU limit | Guided (the skill was written from hand tests; no writer has used it yet). See [node/](node/README.md) |
| **Other Node hosts** (Render, Fly.io, DigitalOcean, your own server) | Varies | Technical writers | Same build as Railway; not tested |
| **Netlify** | Free (300 credits a month; the site pauses if they run out); Personal $9 | The recommended free host for a site that earns money; no change to the code; new sites start private and need switching to public | Guided (the skill was written from hand tests; no writer has used it yet). See [netlify/](netlify/README.md) |

Costs and terms change. Before you rely on a free plan for a site that earns money, read the
host's current terms. Plans described as "personal" or "non-commercial" are not meant for that.

## What every host needs

1. The site's code (this repository), with **`web`** as the folder to build.
2. Two variables, copied from your Supabase project (Project Settings, then API):
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the publishable key). They
   are safe to put on a host: row-level security limits them to reading published content.
   Never put the database password or the service-role key on a host.
3. Optional: `RESEND_API_KEY` if the site sends email.

## The one build setting

By default `web/` builds the way Vercel expects. For a host that runs Node, set
`SEMIPRESS_OUTPUT=standalone` when building; that produces a self-contained server
(`web/.next/standalone/web/server.js`). Cloudflare does not use it; Cloudflare has its own build.

## Keeping a host current

`git pull` the new Semipress version into your copy, then redeploy. A change to the database
needs `semi migrate` first (see `semipress-update`).

## A prompt to give your agent

> Read `deploy/README.md`, then help me put my Semipress site online on <host>. Explain each
> step before you do it, and don't ask me to paste any key into the chat. I type secrets into
> the host's own screens.
