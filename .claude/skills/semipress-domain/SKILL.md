---
name: semipress-domain
description: Use when the writer wants their own domain on their Semipress site, to switch their real address from Substack (or another platform) to the new site, or to keep their old links working. Triggers include "use my domain", "go live on my domain", "switch my domain", "point my domain", "keep my old links working", "cut over".
---

# Moving their own address to the new site

The writer's site is online at the host's address and their posts are brought over (the deploy
and migrate skills). This makes **their own address** (for example `yourname.com`) show the new
site, and keeps their old links working. Nothing here is undone by waiting, but readers can
see a short gap, so do it when they're ready.

## How to behave
Same rules as the setup skill: plain words, one step at a time, no secrets in chat, never read
`.env` files, **never write or rewrite their words**. **Never ask for a registrar or Substack
password, or a code; they sign in themselves** while you tell them what to click. Their screens
differ from these instructions (registrars, Substack and the host all change theirs): ask what they
see and never guess a button. Name the exact records the host shows; never invent a value.

## 0. Before starting
Check, and stop to fix first if not:
- The site is online at the host's address and a post loads there (`semipress-deploy`).
- Their posts are published (`semipress-migrate`, then `semi publish`). Substack addresses are
  `/p/<slug>`; Semipress uses the same, so old links to posts keep working on the same domain.
- **This only works if they own the domain and it is the one on their Substack today** (Substack's
  Settings, Domain). A domain still held by Substack has to be released first (step 3).
- Make it clear: **the newsletter stays on Substack** (or their provider). Their subscribers and
  sending don't move. After the switch, emails Substack sends link to their Substack address.
- Ask which registrar holds the domain (where they pay for it). Ask them to **write down or
  screenshot every DNS record on the domain now**, so any step can be undone. Email records
  (MX, SPF, DKIM, "TXT") are for their email: **never delete those**.

## 1. Choose the address
Ask which they want people to see: `yourname.com` (the bare domain) or `www.yourname.com`. A
bare domain needs a record type some registrars don't offer (the host says which). Have both work
and one forward to the other; the host's page shows the records for each.

## 2. Add the domain on the host first
The host's records only verify once DNS points at it, but adding the domain first shows exactly what
to set. Per host (screens change; ask what they see):
- **Netlify:** the project's **Domain management**, add the domain, choose to keep their own DNS
  (not Netlify DNS). It shows an A record for the bare domain (or an ALIAS/ANAME if their registrar
  has one) and a CNAME for `www` pointing at the project's `.netlify.app` address. Netlify
  recommends `www` as the main address when DNS is elsewhere.
- **Vercel:** the project's **Settings, Domains, Add Existing**, or `vercel domains add <domain> <project>`
  then `vercel domains verify`. It shows an A record and a CNAME to enter; these are different for each
  project, so read them from Vercel.
- **Railway:** the service's **Settings, Public Networking, + Custom Domain**. It gives a **CNAME and a TXT
  record, and both are required** (without the TXT the address answers 404). The bare domain needs a registrar
  that supports ALIAS/CNAME flattening; if theirs doesn't, `www` works, or they can move the domain's
  nameservers to Cloudflare. Hobby plan: two custom domains.
Tell them the security certificate (the padlock) is issued by the host automatically once DNS is right,
which can take from a few minutes to an hour.

## 3. Release the domain from Substack
**Only when they're ready for the gap.** In Substack: **Settings, then Domain**, and disable the custom
domain (writers report a button called "Disable Custom Domain"; Substack's own help is the authority and
may differ). The publication goes back to `yourname.substack.com`. Reports say the Substack address can
answer a "not found" for a few minutes right after. Have them open `https://yourname.substack.com` in a
browser and tell you **what the address bar shows and whether their publication appears**. Don't carry
on until it shows their publication **on the substack.com address** (not redirecting to the custom domain).

## 4. Change the DNS records
At the registrar: delete the records that pointed the domain at Substack (the A or CNAME records for the
bare domain and `www`; **only those**), and add the records the host showed in step 2. Read each value back
to them against the host's page. They save, then wait. Tell them it can take minutes to hours to spread.
The host's page shows when the domain is verified.

## 5. Set the site's own settings
Only once `yourname.substack.com` works (step 3), and the domain reaches the host:
1. Studio, **Site** tab, General: **Site address** = `https://yourname.com` (the address they chose);
   **Previous site address** = `https://yourname.substack.com`; **Subscribe URL** =
   `https://yourname.substack.com/subscribe` (check it opens). **Update site.**
   (If Previous site address is set while the domain still sits on Substack, old links would go round in a
   circle. That's why this step comes after steps 3 and 4.)
2. Run `npm run semi -- check-site https://yourname.com --content-dir ../content` from `semipress/` and read it
   to them. It checks a sample of posts, that the Markdown version works (proof Semipress, not Substack, is
   answering), that an address this site doesn't have goes to the old site, the feed, the Site address, and the
   other of www and the bare domain. Fix each ✗ with the message's advice and run it again. A ✗ saying the
   address isn't serving a Semipress site usually means DNS hasn't spread yet: wait and retry.
3. Open three of their old links in a browser (an old post, `/archive`, and the home page).

## 6. After
- Search engines: they add the site in Google Search Console and submit `https://yourname.com/sitemap.xml`
  (the writer does this; walk them through it). Their post addresses haven't changed, so rankings carry over.
- Emails already in readers' inboxes link to `yourname.com/p/<slug>`: those keep working.
- The "Previous site address" can come out of `site.yml` once old links stop mattering (it also makes a mistyped
  address show Substack's not-found page).
- **To undo:** put the old DNS records back (their note from step 0) and turn the custom domain on in Substack again.

## Not covered yet
Redirects for posts whose address changed: add them to the `redirects` list in `site.yml` (see docs/guide/publishing-and-addresses.md, *Your own redirects list*; edit the file, the Studio doesn't show it yet). Substack's own post addresses already match. Moving to a
different domain from the one Substack held: old links then can't reach Semipress at all, and have to be
redirected on the old platform. Email on the domain (MX records) is the writer's own and untouched here.
If something in Semipress itself seems broken, offer to write a bug report for them to post (no secrets).
