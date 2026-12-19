---
name: semipress-site-prep
description: Use when the writer wants to get their Semipress site ready to go live: import all their existing posts, put in their own privacy policy and terms, write their About page, set the site's look, and back up their writing. Triggers include "get my site ready", "import all my posts", "privacy policy", "terms of service", and the second option offered at the end of setup.
---

# Getting the site ready

The writer has Semipress running with a first post. This gets the site into the shape
they'd want before putting it online. **It doesn't put it online** (that's the deploy skill) **or connect a domain.**
Do the parts in this order, one at a time, and let them skip or come back to any.

## How to behave
Same rules as the setup skill: plain words, one step at a time, no secrets in chat, never
read `.env` files, and **never write or rewrite their words**: the About page, their
bio and any edits to a policy are theirs to say. You format, fix links, move files and run
commands.

## 1. Bring over all their posts
**Use the `semipress-migrate` skill for this step** (`semipress/.claude/skills/semipress-migrate/SKILL.md`): it also keeps links between posts, handles paid posts and drafts from Substack's export, and writes a report. The short version is below, for a writer who only wants the free posts.

Explain what happens first: it reads their public Substack archive, imports each **free**
post as Markdown with its pictures, and skips paid posts (can't be read), podcast episodes,
and anything already in their folder, listing each skip and why. Buttons, subscribe forms and
videos uploaded straight to Substack don't come across; the summary counts them.

1. Ask for their Substack address (for example `https://yourname.substack.com`, or their custom domain).
2. Try three first: `npm run semi -- import --all <address> --content-dir ../content --limit 3`
   from `semipress/`. Read the summary to them. Have them open two of the posts in the Studio.
3. If they're happy, run it without `--limit`. A large archive takes a while (one post at a
   time, with a pause), and big pictures take longer; say so.
4. `npm run semi -- publish --content-dir ../content --dry-run`, tell them what it would do, then publish.
   Uploading many pictures can take a few minutes.
5. Old posts keep their Substack addresses (`/p/<slug>`) so links keep working once the site has
   the same domain; that comes at the go-live step, not now.

## 2. Their own privacy policy and terms
Explain why, plainly: while readers were on Substack, Substack's policies covered them. On
their own site, readers deal with the writer's site, so the writer needs their own.
Semipress put **templates** in `content/drafts/legal/` (`privacy.md` and `terms.md`). They are a
starting point, **not legal advice**; say that, and that they should have them reviewed by
someone qualified, especially before taking payments or if readers are in the EU, UK or California.

1. Read each template with them in plain terms. Ask whether each statement is true for
   their site; if not, they say what to change and you make only that edit.
2. Fill every `[FILL IN: ...]` blank with what they tell you (contact email; the newsletter
   provider's name). Don't guess. Publishing warns about any blank left.
3. When they're satisfied (or have had it reviewed), remove the "Template: read it..." line
   (publishing warns if it's still there) and move the file for them (they can't do this in the
   Studio): `git -C ../content mv drafts/legal/privacy.md pages/privacy.md`, likewise terms (`git mv` works the same on a Mac and on Windows, and keeps the file's history; the content folder is a Git repository from `semi init`).
   Say what you're moving and why. Check the "Last updated" date.
4. Link them in the footer: Studio, **Site**, **Footer**, add "Privacy policy" (`/privacy`) and
   "Terms of service" (`/terms`).
5. `semi publish --dry-run`, then publish. Remind them to update the pages whenever the site
   starts collecting more (accounts, comments, analytics).

## 3. About page
`content/pages/about.md` has placeholder text. **They write it.** Open it in the Studio, offer to
discuss what readers would want to know, and format what they write, but don't draft it. It's
linked from the menu already.

## 4. The look of the site
In the Studio's **Site** tab, with the live preview: publication name, homepage headline and
sub-headline, creator bio, menu and footer links, logo, icon and favicon (the picture files
go in `content/assets/`; you can copy a file there for them), and the colours and fonts
under **Theme** (the Studio warns if text is hard to read). They choose; you help with files and
explain options. Set the **Subscribe URL** to their Substack signup page (the tour explains it).
Leave **Site address** empty until they have one. Save, **Update site**, look at http://localhost:3000.

## 5. Back up their writing
Their posts live in `content/`, with a Git history **on this computer only**. If the computer
were lost, so would the writing. Recommend one or both: Time Machine, and a **private**
repository on GitHub. For GitHub: they create an empty **private** repository on github.com
and give you its address; then from `content/`: `git remote add origin <address>` and
`git push -u origin HEAD` (a GitHub sign-in window may open). Tell them Semipress never pushes
anything on its own, and that "Push" in the Studio does it when they choose.

## Finish
Summarise what's ready and what isn't. Next is putting the site online
(`semipress/.claude/skills/semipress-deploy/SKILL.md`): offer it, and say it needs an account
with a hosting company (it helps them choose between Netlify, Railway and Vercel; they should read
the host's current terms for businesses and paid publications before relying on a free plan). A custom domain comes after that and isn't
covered yet. Don't start deploying unless they say yes. Offer the tour
(`semipress/.claude/skills/semipress-tour/SKILL.md`) if they haven't seen it.
