---
name: semipress-deploy
description: Use when the writer wants to put their Semipress site online (publish the site on the internet so readers can visit it), on Vercel. Walks a writer with no technical background from a site running on their computer to a live site on a Vercel address, and explains how changes and updates reach it afterwards. Triggers include "put my site online", "deploy my site", "make my site live", "Vercel", and the offer at the end of site preparation.
---

# Putting the site online (Vercel)

The writer has Semipress running on their computer with their posts published to their own
database. This puts the **site** (what readers see) online on Vercel, on a Vercel address such
as `your-project.vercel.app`. **It doesn't connect a custom domain** (a later step, not covered
yet), and it doesn't move the writer's readers or links from Substack.

This skill was written from Vercel's and GitHub's documentation and hasn't yet been run on a
real account. Vercel's and GitHub's screens change: when the writer's screen doesn't match
what's written here, ask what they see and adapt. Never guess at a button.

## How to behave
Same rules as the setup skill (`semipress/.claude/skills/semipress-setup/SKILL.md`), including
"If Semipress itself seems broken": plain words, one step at a time, never ask for a secret in
the chat, never read `.env` files, never write their words. Anything that creates something
outside their computer (a GitHub repository, a Vercel project) happens **after you say what
it is and they agree**. The writer clicks in the GitHub and Vercel screens themselves; you run
the commands and tell them exactly what to click and type.

## What goes online, in plain words
Say this first, briefly:
- Only the **site** goes online. Their writing and the Studio stay on their computer. Posts
  reach the site the way they already do: **Update site** copies them to their database, and
  the site reads that copy.
- Vercel builds the site from a copy of Semipress's code kept on GitHub. That copy holds **no
  writing and no keys**: their writing is in `content/`, which isn't part of it, and their keys
  live in two files that are never uploaded.
- The site needs only two values, both safe to show: the project web address and the
  **publishable** key. It never gets the database password or the secret key.

## Where are we?
Skip what's already done. Check from `semipress/` (read-only):
- `git remote -v`: an `upstream` remote and an `origin` that is **their own** GitHub repository
  means step 3 is done.
- Ask whether they already have a Vercel project for this site.
- `npm run semi -- doctor --content-dir ../content` must be all green before starting. If the
  site doesn't work on their computer, fix that first.

## 1. Before you start
They need:
1. A **GitHub** account (free). They may already have one from backing up their writing.
2. A **Vercel** account. Signing up with their GitHub account is simplest. Tell them to read
   Vercel's current plan terms for commercial use and paid publications before relying on a free
   plan; don't state prices or limits yourself, plans change.
3. Their site published at least once (`doctor` green, and the posts show at http://localhost:3000).

Also suggest they read Supabase's current rules for projects that sit unused: a paused project
would stop the live site working until it's restarted.

## 2. Check nothing secret can go up
From `semipress/`:
1. `git status --short`: it should print nothing. If it lists files, stop and ask what
   they changed. Don't commit for them.
2. `git check-ignore cli/.env web/.env.local`: it must print both names. That proves Git ignores
   them. It never opens the files.

If either check fails, stop, explain, and fix before going on.

## 3. Their own copy of Semipress on GitHub
Explain: Vercel can only build code that lives on GitHub in an account the writer controls, so
they get their own private copy of the code. It stays linked to the original so updates still
work, and it can't send anything back to the original.

**3a. Let this computer talk to GitHub.** `gh --version`. If GitHub's command-line tool isn't
installed, have them download the macOS installer from https://cli.github.com and run it (like
installing Node in setup). Then they sign in: they run `gh auth login` themselves in the Claude
Code prompt by typing `!` before the command (it asks questions and opens a browser; choose
GitHub.com, HTTPS, and sign in with the browser). Check with `gh auth status`. If you
can't tell which answers to pick, ask what the screen says.
(If they'd rather not install anything: they can create an empty **private** repository on
github.com by hand and give you its address; then use the same git commands below with that
address instead of `gh repo create`. Pushing then needs a token, which is harder for a first
timer, so recommend `gh`.)

**3b. Make the copy.** Ask what to call it (suggest `<publication>-site`, lowercase). With their
agreement, from `semipress/`:
```
git remote rename origin upstream
git remote set-url --push upstream DISABLED-pull-only
gh repo create <name> --private --source=. --remote=origin --push
git branch -u upstream/main main
```
What each does, in plain words: rename the link to the original, make it read-only for safety,
create their private repository and upload the code, then make updates keep coming from the
original. Check `git remote -v` and `git status -sb` (it should say `main...upstream/main`).
If a command fails, read the message to them; don't improvise around it.

## 4. Create the project on Vercel
They do this on vercel.com, you guide:
1. **Add New**, then **Project**, and **import** the repository they just made (Vercel asks to
   connect to GitHub; they should allow access to that one repository).
2. Before pressing Deploy, set:
   - **Framework Preset**: Next.js.
   - **Root Directory**: `web`. The "Include files outside the root directory" option must be
     **on**, because the site's code uses shared packages above `web/`.
   - **Environment Variables**, exactly these two (they copy the values themselves from
     Supabase, as in setup stage 4; you never see them):
     - `NEXT_PUBLIC_SUPABASE_URL`: the project web address (`https://....supabase.co`).
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the **publishable** key (starts `sb_publishable_`).
   **Warn plainly: do not add the database address, the database password or the secret key
   anywhere in Vercel.** If they ever did, those need replacing in Supabase.
3. **Deploy**. It takes a minute or two.

If the build fails, read the log **with** them. Likely causes: Root Directory not set to `web`,
the include-outside-root option off, a mistyped variable name, a key copied with a space, or
the database unreachable (a paused Supabase project makes the build fail by design, which
leaves the previous version live). Fix one thing at a time, then **Redeploy** from the Vercel
project's Deployments tab.

## 5. Check the live site
Have them open their `.vercel.app` address and check, together:
- The home page shows their publication name and posts.
- A post opens and its pictures load.
- `/feed`, `/llms.txt` and `/sitemap.xml` on the same address each load something.
- The subscribe box shows only if a **Subscribe URL** is set in the Studio's Site tab.
If posts are missing, `doctor` and **Update site** in the Studio check the database side; nothing
is wrong with Vercel if the database has them locally but not live (the site shows changes within
about five minutes).

## 6. How changes reach the site afterwards
Say this plainly:
- **Writing and settings:** in the Studio, **Update site** as always. The live site shows it within
  about five minutes. Nothing is redeployed.
- **Semipress updates:** follow `semipress/.claude/skills/semipress-update/SKILL.md`, then
  `git push origin main` so Vercel rebuilds. (That skill covers it.) If an update says it has a
  "contract" migration, only run it after the new version is live.
- **Never push content or keys** to this repository: the writing is in `content/`, which isn't in it.

## 7. What's not done yet
Be honest about the edges:
- The address is Vercel's. **Don't submit it to Google Search Console or share it widely yet:**
  their posts also exist on Substack, and the real address will be their own domain. A custom
  domain, and keeping readers' old Substack links working, is a later step that isn't covered yet.
- Leave **Site address** in the Studio's Site tab empty until they have the real domain.
- Nothing is sent to subscribers from the site. The newsletter stays on their provider.

## Finish
Say what's now live and where, and how to change it (step 6). Offer the tour
(`semipress/.claude/skills/semipress-tour/SKILL.md`) if they haven't seen it.
