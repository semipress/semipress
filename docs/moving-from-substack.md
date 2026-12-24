# Moving from Substack to your own site

This page is for a writer with a publication on Substack who wants their own site on
their own domain, with their posts and their old links coming along. You'll need
Semipress set up first: see [Getting started](getting-started.md).

**Your newsletter doesn't have to move.** Today you keep sending it from Substack (or
another provider), and your site's Subscribe button sends readers to its signup. Your subscribers and your
sending stay where they are. Sending newsletters from your own site is planned, not
built.

As in setup, **Claude does the technical steps and explains each one.** You sign in to
your own accounts and click the buttons on Substack, your domain registrar and your
host yourself, and Claude tells you exactly what to click. It never asks for a password
or a code. Semipress changes only formatting when it brings posts over; **it never
rewrites your words.**

## What comes across, and what doesn't

| | |
| --- | --- |
| **Free posts** | Come over with their text, pictures, subtitle, date and **their Substack address**, so old links keep working once your site has the same domain. |
| **Links between your posts** | Rewritten to point at the new site. Only the address inside a link changes, never your words. |
| **Paid posts** | Come over only from Substack's own export, **as drafts marked "Paid", and are never published.** See below. |
| **Drafts** | Left out unless you ask for them. |
| **Podcasts and videos** | Listed in a report, not imported. A video uploaded straight to Substack can't come across yet; it stays on Substack. |
| **Buttons, subscribe forms, embeds** | Don't come across. The report lists what each post lost. |
| **Your subscribers** | Stay with Substack. Semipress doesn't send newsletters or hold a subscriber list. |
| **Comments and likes** | Stay on Substack. Semipress comments are planned, not built. |

Substack has the deepest support today. For WordPress, Beehiiv and other platforms, see
[Other platforms](#other-platforms) at the end.

## Before you start

- Semipress is running on your computer, as in [Getting started](getting-started.md).
- You know your publication's address, such as `https://yourname.substack.com`, or your
  own domain if you already use one.
- You know **every address your publication has had.** Old posts often link to each
  other using an older one, for example `yourname.substack.com` from before you added a
  custom domain. Claude will ask.

The easiest way to begin is to open Claude Code in your Semipress folder and say:

> I want to move my Substack over to Semipress. Follow the semipress-migrate skill with
> me, one step at a time.

## Step 1: bring over your free posts

Claude reads your public archive and brings over each free post as a file with its
pictures. It starts with three, so you can check them in the Studio before it does the
rest. A big archive takes a while.

Afterwards it tells you how many came across, how many links between posts were
updated, and anything skipped or left out of a post. A full report is saved in your
content folder at `drafts/migration-report.md`. It is **never published**.

## Step 2 (optional): paid posts, exact dates and drafts

The public archive can't show paid posts or drafts, and it gives dates only to the day.
Substack's own export has them. If you want them:

1. On Substack, go to **Settings**, then **Exports**, then **New export**. Substack
   emails you a link, and you download a zip.
2. **Keep the zip outside your content folder**, for example in Downloads. It contains
   **your subscriber list**, which must never be committed to Git or shared. Semipress
   reads only the posts from it and never opens the subscriber file.
3. Tell Claude where the zip is.

What happens next:

- Posts you already have only get a missing date or subtitle filled in. Their text is
  never replaced.
- **Paid-subscriber posts come over as drafts marked `audience: paid`, and Semipress
  refuses to publish them.** Semipress can't yet hide a post from non-paying readers, so
  publishing one would give it away. You can only publish one by removing that line on
  purpose. They show a **Paid** tag in the Studio so you can tell them from ordinary
  drafts.
- Substack drafts stay out unless you ask for them. Many are old or half-finished.

(Substack's export format isn't documented, so this follows a real export. If it fails
on yours, Claude will say what it saw.)

## Step 3: read the report, then publish

Claude goes through the report with you in plain words. Check three or four posts in
the Studio against the originals. When you're happy, **Update site** copies them to
your database. Claude shows you what it would do first.

## Step 4: put the site online

Your site goes online on the host's own address first (Netlify, Railway or Vercel).
Claude walks you through the choice: see
[Putting the site online](getting-started.md#putting-the-site-online). **Don't submit that
address to Google or share it widely.** It's a temporary address.

## Step 5: switch your own domain

This is the step that makes `yourname.com` show your new site and keeps your old links
working. It only works if **you own the domain and it's the one on your Substack
today.** If you've been using a `substack.com` address, there is no old domain to move,
and old links can't reach your new site; you'd need to redirect them on Substack, which
doesn't support that for individual posts.

Tell Claude **"use my own domain"**. It follows the `semipress-domain` skill:

1. **Write down every DNS record on your domain first**, so any step can be undone.
   Email records (MX, SPF, DKIM, TXT) belong to your email. **Never delete those.**
2. **Add the domain on your host first.** It shows exactly which records to set.
3. **Release the domain from Substack.** In Substack's **Settings**, then **Domain**,
   disable the custom domain. Your publication goes back to
   `yourname.substack.com`. Don't carry on until that address shows your publication.
   This is the step that causes a short gap for readers, so do it when you're ready.
4. **Change the records at your registrar**: remove the ones that pointed at Substack,
   add the ones the host showed. It can take minutes to hours to spread.
5. **Then set your site's addresses**, in the Studio's **Site** tab: your **Site
   address**, the **Previous site address** (`https://yourname.substack.com`) and the
   **Subscribe URL**. Order matters here. If the previous address is set while Substack
   still holds your domain, old links go round in a circle.
6. **Check it.** Claude runs `semi check-site` against your address. It looks at a
   sample of your posts, confirms your new site (not Substack) is the one answering,
   and checks that an address your site doesn't have forwards to your old Substack
   address. Then open three old links in a browser yourself.

**To undo:** put the old DNS records back and switch the custom domain on again in
Substack.

Afterwards, add your site to Google Search Console and submit
`https://yourname.com/sitemap.xml`. Your post addresses haven't changed, so search
rankings carry over. Emails already in readers' inboxes keep working, because they
link to `yourname.com/p/<slug>`.

Some steps follow Substack's, your registrar's and your host's screens as they were
written down, and those screens change. Claude is told to ask what you see.

## Your newsletter after the move

You still send it from Substack (or another provider). Emails Substack sends after the
switch link to your Substack address. Your site has a Subscribe button that sends readers to
your newsletter's signup, and the Studio's **Copy for newsletter** prepares a post to
paste into Substack's editor.

If you later leave Substack for another provider, the subscriber list is yours to export
from Substack and import there. Semipress doesn't touch it.

## Other platforms

WordPress, Beehiiv, Ghost and others: Semipress can bring over **one post at a time**
from any public page, with its pictures, but it reads other platforms generically, so
expect some tidying. There's no whole-archive import, export import or address-keeping
redirect for them yet. Tell Claude **"import this post"** and give it the link.

## Honest status

Written and tested by the author's own checks: the import, the link rewriting, the
paid-post safety and the site check, including against a real Substack export. **Not
yet done by another writer:** the whole path, the domain switch, and the hosting steps.
If a post's address changed on the way over, or you want Substack's section pages
(`/s/<section>`) to land on a series, add rules to the `redirects` list in `site.yml`;
Claude can do it with you. Substack's post addresses already match Semipress's, so most
moves from Substack need none.
