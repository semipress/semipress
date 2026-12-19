---
name: semipress-migrate
description: Use when the writer wants to move their writing from Substack (or is about to import their old posts) into Semipress: bring over all their posts, keep the links between them, and bring over paid posts and drafts from Substack's export. Triggers include "move my Substack", "import my archive", "bring over my posts", "my Substack export", "paid posts".
---

# Moving their writing over from Substack

The writer has Semipress running (the setup skill). This brings their old posts over, with
the same addresses, and tells them plainly what didn't come across. **It doesn't put the site
online or connect a domain** (the deploy skill, and a later cutover step).

Other platforms (WordPress, Beehiiv, Ghost) import one post at a time with
`npm run semi -- import <link> --content-dir ../content`; everything below is for Substack.

## How to behave
Same rules as the setup skill: plain words, one step at a time, no secrets in chat, never read
`.env` files, and **never write or rewrite their words**. You run commands and read the report;
the report is the commands' own account, so read it rather than inventing a summary. If a screen
or message differs from this, ask what they see.

## 1. Their address, and every address they've had
Ask for their publication's address (`https://yourname.substack.com`, or their own domain).
Ask: "Did your publication ever have another address, such as a `yourname.substack.com` before you
added your own domain?" Old posts often link to each other using the older one. Note each as an
`--also-host` (the bare name, for example `--also-host yourname.substack.com`).

## 2. Their free posts, from the public archive
Explain: this reads the public archive, brings over each free post as Markdown with its pictures
and its Substack address (so old links keep working once the site has the same domain), and skips
paid posts, podcasts and anything already in their folder. Buttons, subscribe forms and videos
uploaded straight to Substack don't come across.

1. Try three first, from `semipress/`:
   `npm run semi -- import --all <address> --also-host <old> --content-dir ../content --limit 3`
2. Have them open two of the posts in the Studio. If they look right, run it again without `--limit`
   (a big archive takes a while; say so).
3. Links from one imported post to another now point at the new site (`/p/<slug>`); the summary says
   how many. Only the address inside a link changes, never their words.

## 3. Paid posts, exact dates and drafts: the Substack export (optional)
Offer it plainly: "The public archive can't show paid posts or drafts, and gives dates only to the
day. Substack's own export has them." Only if they want it:

1. They request it themselves on Substack: **Settings, Exports, New export**. Substack emails a link; they
   download a zip. Tell them to **keep the zip outside their content folder** (for example in Downloads):
   it contains their **subscriber list**, which must never be committed to Git or shared. You never open
   that file, and Semipress doesn't either (it reads only the posts).
2. Run, from `semipress/`:
   `npm run semi -- import --export <path to the zip> <address> --also-host <old> --content-dir ../content`
3. Say what it did, from its summary:
   - Posts they already have only get a missing date or subtitle filled in; their text is never replaced.
   - **Paid-subscriber posts come over as drafts marked `audience: paid` and are never published.**
     Semipress can't hide a post from non-paying readers yet, so publishing one would give it away; publishing
     refuses until they remove that line on purpose. They show a "Paid" tag in the Studio.
   - Substack **drafts are left out unless they ask for them**: the summary says how many. Many are old
     or half-finished, and would fill the Studio's Drafts list. If they want them, run again with
     `--include-drafts` (they come over as drafts).
   - Podcast and video entries are listed, not imported.

## 4. Read them the report
Open `content/drafts/migration-report.md` (written by both commands; it isn't published) and go through it
in plain words: how many came over, each post skipped or failed and why, what was left out of a post
(buttons, forms, embeds, uploaded videos), pictures that couldn't be saved, links that still point at the old
address (a post that wasn't imported), and the **Paid posts held as drafts** section. Suggest they read three
or four posts in the Studio against the originals.

## 5. Check, then publish
1. `npm run semi -- publish --content-dir ../content --dry-run`. Tell them what it would do. Paid posts stay drafts.
2. If they're happy: `npm run semi -- publish --content-dir ../content` (many pictures can take a few minutes).
3. Their **subscribers** stay with their newsletter provider: Semipress doesn't send newsletters. If they're
   leaving Substack for another provider, that list is theirs to export from Substack and import there; say
   this, and don't touch the file.

## What comes next
Say what isn't done: the site isn't online, and their own domain and keeping old Substack links working is a later
step (don't submit the host's address to Google or share it widely). Offer the site-prep skill (policies, About
page, the look, backup) and the deploy skill. If something in Semipress itself seems broken, offer to write a bug
report for them to post (no secrets or private writing in it).
