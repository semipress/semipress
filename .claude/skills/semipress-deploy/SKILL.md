---
name: semipress-deploy
description: Use when the writer wants to put their Semipress site online (publish the site on the internet so readers can visit it), asks which host to use, or asks about Netlify, Railway or Vercel. Triggers include "put my site online", "deploy my site", "make my site live", "hosting", "Netlify", "Railway", "Vercel", and the offer at the end of site preparation.
---

# Putting the site online

The writer has Semipress running on their computer with their posts published to their own
database. This puts the **site** (what readers see) online on a host's address such as
`your-name.netlify.app`, `your-name.up.railway.app` or `your-project.vercel.app`. **It doesn't
connect a custom domain** (a later step: `semipress-domain`), and it doesn't move the writer's
readers or links from Substack.

Three hosts are guided (below); each has its own file with the exact steps. Netlify and Railway were
run by hand on real accounts from the command line; Vercel was written from its documentation only.
**No writer has used any of them yet**, and the hosts' screens change. When the writer's screen doesn't match what's written, ask what they
see. Never guess at a button.

## How to behave
Same rules as the setup skill (`semipress/.claude/skills/semipress-setup/SKILL.md`), including
"If Semipress itself seems broken": plain words, one step at a time, never ask for a secret in
the chat, never read `.env` files, never write their words. Anything that creates something
outside their computer (a host account's project or site, a GitHub repository) happens **after
you say what it is and they agree**. The writer clicks in the host's screens themselves; you run
the commands and tell them exactly what to click and type.

## What goes online, in plain words
Say this first, briefly:
- Only the **site** goes online. Their writing and the Studio stay on their computer. Posts
  reach the site the way they already do: **Update site** copies them to their database, and
  the site reads that copy.
- The site's code holds **no writing and no keys**: their writing is in `content/`, which isn't
  part of it, and their keys live in two files that are never uploaded.
- The site needs only two values, both safe to show: the project web address and the
  **publishable** key. It never gets the database password or the secret key.

## Where are we?
Skip what's already done. Check from `semipress/` (read-only):
- Ask whether the site is already online, and where. If it is, go to "Updating later" in that
  host's file, **unless they say they want it on another host as well, or instead** (trying a second host, moving, or testing):
  then carry on with the new host's file. Say that the first site stays up and untouched, that both read the same database (so nothing
  conflicts, and **Update site** reaches both), and that they can delete the old one afterwards on its own host. A leftover link
  to the first host in the folder (such as a `.netlify/` folder) doesn't get in the way.
- `npm run semi -- doctor --content-dir ../content` must be all green before starting. If the
  site doesn't work on their computer, fix that first.
- Their site published at least once (the posts show at http://localhost:3000).
- **Their privacy policy and terms are finished.** If they have them (`content/pages/privacy.md`, `terms.md`), `npm run semi -- publish --content-dir ../content --dry-run` warns about any `[FILL IN: ...]` blank or leftover "Template: read it..." line. Those pages go live with the site, so have them finish the page in the Studio (Pages) before going online.
- Suggest they read Supabase's current rules for projects that sit unused: a paused project
  would stop the live site working until it's restarted.

## 1. Pick a host
Read `semipress/deploy/README.md` and the host's own guide (`deploy/<host>/README.md`) for the facts.
Ask two things:
1. **Will the site earn money** (sponsors, paid posts, ads, selling anything)?
2. **Are they happy to pay about $5 a month and add a payment card?**

Then give a recommendation and your reason, and let them choose:

| Their situation | Suggest | File |
| --- | --- | --- |
| Free is a must, or they're unsure | **Netlify**: a free plan that its own guide says can be used commercially; no GitHub needed. Be honest about its limits (the monthly allowance, private at first) | `hosts/netlify.md` |
| A steady monthly price with no allowance that pauses the site, or they expect big spikes in traffic | **Railway**: about $5 a month, always on, no cap; no GitHub needed | `hosts/railway.md` |
| They already use Vercel, or prefer it | **Vercel**: simple, but the free plan is for non-commercial sites only; needs GitHub | `hosts/vercel.md` |

Not guided here: Render, Fly.io, DigitalOcean or their own server (`semipress/deploy/node/README.md`)
and Cloudflare (`semipress/deploy/cloudflare/README.md`); both are for technical writers. Say so if
asked, and don't improvise.

Never state prices or limits as fact: say "about" and send them to the host's pricing page, because
plans change. Tell them to read the host's current terms before relying on a plan for a site that
earns money.

## 2. Check nothing secret can go up
From `semipress/`:
1. `git status --short`: it should print nothing. If it lists files, stop and ask what
   they changed. Don't commit for them.
2. `git check-ignore cli/.env web/.env.local`: it must print both names. That proves Git ignores
   them. It never opens the files.

If either check fails, stop, explain, and fix before going on.

## 3. Follow the host's file
Read the file for the host they chose and follow it, one step at a time:
`semipress/.claude/skills/semipress-deploy/hosts/<host>.md`.

The host's command-line tool may leave marks in the checkout: a changed `.gitignore`, or a new folder
such as `.netlify/`. That is the tool's own bookkeeping. Tell the writer so, and don't commit or
discard it without asking. (Semipress already ignores `.netlify/`, so with a current version it
shouldn't show.)

## 4. Check the live site
Have them open the address and check, together:
- The home page shows their publication name and posts.
- A post opens and its pictures load.
- `/feed`, `/llms.txt` and `/sitemap.xml` on the same address each load something.
- The Subscribe button shows only if a **Subscribe URL** is set in the Studio's Site tab.
If posts are missing, `doctor` and **Update site** in the Studio check the database side; nothing
is wrong with the host if the database has them locally but not live (the site shows changes
within about five minutes).

## 5. How changes reach the site afterwards
Say this plainly:
- **Writing and settings:** in the Studio, **Update site** as always. The live site shows it within
  about five minutes. Nothing is redeployed.
- **Semipress updates:** follow `semipress/.claude/skills/semipress-update/SKILL.md`; the site only
  changes once it's redeployed, which is a different step on each host (see "Updating later" in its
  file). If an update says it has a "contract" migration, only run it after the new version is live.

## 5b. If someone else will help run the site (only when the writer says so)
Skip this unless the writer mentions a person or service who will look after the site for them
(a helper, a developer, a managed-hosting service they've hired). Never offer it otherwise.

**What never to share: their host password, a login code, or a token pasted into a chat.** The safe
way is to **invite the helper by email** from the host's own team page, which gives them their own
login and can be taken away at any time. Ask the writer for the helper's email address and type
nothing of it into a command; they enter it on the host's page.

Tell them first, in plain words: **adding a person needs a paid plan on both Netlify and Vercel**,
so this may cost them a monthly fee or a seat. Netlify's free plan has no extra member seats, and
Vercel's free Hobby plan has no team members. Say "about", send them to the host's pricing page, and
don't quote a price. Then, as Netlify and Vercel's docs describe it (screens change; if theirs
differs, ask what they see):

- **Netlify:** the team page, **Team settings, Members, Add members**. Pick the **Developer** role: it
  can build and deploy and change the site's settings, but can't delete the team or manage members.
  To limit the helper to this one site, the owner can use **Options, Edit member** afterwards and
  choose the site.
- **Vercel:** the team, **Settings, Members**, enter the email, pick the **Member** role, **Invite**.
  (Developer can't change production settings; Member can deploy and manage settings and domains,
  but can't invite people or change billing.) Vercel can't limit a helper to one site on its Pro
  plan. Invites expire after 7 days.

To end the access later: Netlify **Team settings, Members, Options, Remove from team**; Vercel
**Settings, Members, the three dots, Remove from Team**. Say that the helper never sees their
Supabase secret key or database password: those live only in `cli/.env` on the writer's computer,
and the host only ever holds the two public values.

## 6. What's not done yet
Be honest about the edges:
- The address is the host's. **Don't submit it to Google Search Console or share it widely yet:**
  their posts also exist on Substack, and the real address will be their own domain. Their own
  domain, and keeping readers' old Substack links working, is the `semipress-domain` skill
  (`semipress/.claude/skills/semipress-domain/SKILL.md`): offer it once the site works.
- Leave **Site address** in the Studio's Site tab empty until they have the real domain. (If they already typed their planned domain there for the newsletter copy during the tour, that's fine as long as it's the one they'll really use; check it with them.)
- Nothing is sent to subscribers from the site. The newsletter stays on their provider.

## Finish
Say what's now live and where, and how to change it (step 5). Offer the tour
(`semipress/.claude/skills/semipress-tour/SKILL.md`) if they haven't seen it.
