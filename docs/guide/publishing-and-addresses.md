# Dates, addresses and search

## Status and publish date

- **Status.** `draft` (the default when a post has none) or `published`; only
  published posts appear on the site. `scheduled` is accepted but does
  nothing yet: the post stays off the site like a draft. The Studio offers
  Draft and Published, plus Scheduled only for a file that already says it.
  Scheduling is on the roadmap.
- **Publish date (`publish_at`).** Overrides the date the site shows for a
  post, for example the date it first appeared elsewhere. The site orders
  posts by that same date, so it also moves the post in the home list and the
  feed, and its link preview reports it. Publishing keeps the real moment the
  post first went live in `first_published_at`, and
  `published_at` holds the date shown: `publish_at` when set, otherwise that
  moment. Clear the field and publish to show the real date again. It doesn't
  schedule: a published post with a future date is live now and shows the
  future date. In a feed reader, a post whose date changes keeps its address
  as its id, so it isn't sent again.

## Renaming and removing

Posts, pages and series follow the same rules (`cli/src/sync/identity.ts`).

- **Finding an item's row.** Publishing looks up each post, page or series by
  its file path, then by its slug, then by any slug in its `previous_slugs`.
  An item whose slug changed, whose file moved, or both, updates its existing
  row and keeps its id (comments will stay attached once they exist). A slug
  that belongs to a different item of the same kind is a validation error.
- **Redirects.** Every slug in `previous_slugs` redirects (308) to the item's
  current address: `/p/<slug>`, `/<slug>` or `/series/<slug>`. So does the
  slug an item had until now when only the slug changed in the same file
  (posts only once published). The Studio adds the old slug to
  `previous_slugs` when you change a slug (posts: published or scheduled
  ones). Redirects live in one `redirect` table keyed by the old path.
  They're only added: one goes away when an item takes that address again or
  when its item is deleted, not when you delete the entry from the list.
- **Removal.** A row that no file matches is deleted from the site on the next
  publish, with its redirects (and a post's diagram links; the diagrams stay).
  Series go last, after posts have synced; a series whose file is gone but
  that posts still use stops publishing and names the posts. If the content
  folder has no posts, pages or series at all but the site has some,
  publishing stops instead (it's probably the wrong `--content-dir`).
- **Dry runs and series.** A dry run writes nothing, so a series that is new
  or renamed in this publish isn't in the database yet. Posts naming it are
  still accepted, because its file is in the content folder.
- **Renaming by hand.** Changing the slug and moving the file outside the
  Studio, without adding the old slug to `previous_slugs`, can't be linked:
  it publishes as a new item plus a removal, with no redirect.

## Links to a previous site

A publication moving off Substack (or Ghost, WordPress or another platform)
can set `previous_site_url` in `site.yml` (Site tab, General: "Previous site
address"), for example `https://you.substack.com`: an http(s) address with no
path. Any address this site doesn't have then goes to the same address on the
previous site with a temporary redirect (307) (`web/lib/fallback.ts`):
`/p/old-post`, Substack's `/archive` and `/s/<section>`, Ghost's `/old-post`,
WordPress's `/2024/05/old-post`, and so on. `/subscribe` goes to
`subscribe_url` when one is set.

The site's own posts, pages, series and redirects always come first, so a post
you bring over later takes its address back without any change (which is why
the redirect is temporary). Without `previous_site_url`, unknown addresses are
a 404. With it, a mistyped address on this site shows the previous site's 404
instead; remove the setting once old links stop mattering. The catch-all
`web/app/[...path]` route serves pages (`/<slug>`) and sends everything else
on. This only helps while the publication keeps its domain and points it at
Semipress, with the old platform moved to its own address (for Substack, back
to `you.substack.com`). When a post's old and new addresses differ
(Ghost's `/old-post` brought over as `/p/old-post`), the old one still goes to
the previous site until you add a rule for it to the `redirects` list below.

## Your own redirects list

For addresses you want to send somewhere on purpose, add `redirects` to
`site.yml` (edit the file for now; the Studio's Site tab doesn't show it yet):

```yaml
redirects:
  - from: /s/:section        # Substack's section pages...
    to: /series/:section     # ...to the series with the same name
  - from: /about-me
    to: /about
  - from: /:year/:month/:slug   # WordPress-style dated addresses
    to: /p/:slug
  - from: /blog/*              # everything under /blog/
    to: /p/:splat
  - from: /podcast
    to: https://podcast.example.com
```

- **`:name`** matches one part of the address and fills the same `:name` in
  `to`. A trailing **`/*`** takes the rest as `:splat`. A trailing slash makes
  no difference.
- **The first rule that matches wins**, so put specific rules before general
  ones. Two rules with the same `from` are refused.
- **`to`** is an address on this site (starts with `/`) or a full web address.
  It's a permanent redirect (308).
- **Order of checks:** your posts, pages and series first, then renamed
  addresses, then this list, then `previous_site_url`. A rule never overrides
  something your site really has.
- `from` matches the address only (nothing after `?` or `#`), can't be `/`, and
  can't start with `/api` or `/_next`. At most 500 rules. `semi publish` refuses
  a bad list with a message that names the rule, even on a `--dry-run`.
- Like the previous-site links, this only helps while the old addresses still
  reach your site, that is, while the publication keeps its domain.

## Error pages

- **Not found** (`web/app/not-found.tsx`): "Page not found" and a link home,
  inside the usual navbar and footer. With `previous_site_url` set, unknown
  addresses go to the previous site instead (see [Links to a previous site](#links-to-a-previous-site)).
- **A page fails** (`web/app/error.tsx`), for example when the database is
  unreachable: "Something went wrong", with Try again and a link home,
  inside the navbar and footer.
- **The layout fails.** The root layout loads the site settings on every
  page; if that fails it logs the error and uses the neutral defaults (no
  logo, theme or nav links), so the page error above still shows.
  `web/app/global-error.tsx` is the last resort, with no navbar or theme.

All three use neutral copy, never a publication's name. A post page Next.js
has already cached keeps serving that copy during an outage; a post address
never rendered before gets Next.js's plain "500 Internal Server Error"
instead of the page above. In development, Next.js shows its error overlay;
the error pages appear in a production build (checked on 2026-12-08 with the
database unreachable). `robots.txt` still works without the database;
`sitemap.xml` returns an error until it's back. A build (deploy) fails while
the database is unreachable, which leaves the previous deploy live.

## Link previews and the feed

Every page tells link previews (LinkedIn, X, Slack, iMessage; Open Graph and
X card tags) and search engines what to show, from `web/lib/social.ts`:

- **Home page:** the site title, the search description (`description`) and
  the link preview image (`images.social`: PNG or JPG, ideally 1200 × 630).
  Like the other site images, put the file in the `assets/` folder of your
  content folder first, then pick it in the Studio (Site → Search and
  sharing) or set its path in `site.yml`; `semi publish` uploads it.
- **Posts:** the post's title (in search results too: a post page's
  `<title>` is the post title alone, without the " | <site title>" other
  pages get, since Google shows the site name separately and cuts titles off
  at about 60 characters), its description (else subtitle, else summary), its first diagram as the image (else the site's), and its
  publish date; previews show the site title as the site name.
- **Pages and series:** their own title and description, with the site's
  image.
- **Last updated:** a post's preview tags also carry its last-modified time,
  `updated_at`, which every publish that changed the post sets (any edit to
  its file or its diagrams). The sitemap gives the same date.
- **Structured data:** each post page includes a schema.org `BlogPosting`
  block (JSON-LD) with its headline, description, image, author, publisher
  (the site title), and `datePublished` (the date shown) and `dateModified`
  (`updated_at`). Google uses these for the date in search results. Readers
  don't see the updated date yet; see roadmap.md.
- **Canonical address:** every page names its own address on `site_url`, so
  a copy on a `*.vercel.app` address or with tracking parameters counts as the
  same page. Without `site_url`, Next.js uses the deploy's own address.

In the Studio, the description and image are under Site → Search and
sharing; the site title is under General. In the post editor, Search description sits
right after Title and Subtitle, and both Title and Search description show a
live character count against what search results show (60 and 160), warning
when it's over. There is no separate search title: add one only if a post's
headline doesn't work in search (see roadmap.md).

`/feed` (`web/app/feed/route.ts`, built by `web/lib/feed.ts`) is an RSS 2.0
feed of the 20 newest published posts with their full text (links and images
made absolute), the post's description, publish date and the site-wide
author. Every page links to it, so feed readers find it from the site's
address. It's cached for five minutes like the pages.

## Search engines

`/robots.txt` (`web/app/robots.ts`) allows every crawler except the ones that
collect AI training data (`GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot`;
the list is `TRAINING_CRAWLERS` in `web/lib/seo.ts`), and points to the
sitemap. `Google-Extended` only controls AI training, so Google Search still
indexes the site.

`/sitemap.xml` (`web/app/sitemap.ts`) lists the home page, every published
post, every series and every page, each with when it last changed (the home
page takes the newest of those). Both use `site_url` from `site.yml` for
their absolute addresses; without it, they use the address the request came
in on, which is right locally and on a preview deploy but means search
engines could see a preview address, so set `site_url` before launch. Submit
`<site_url>/sitemap.xml` in Google Search Console and Bing Webmaster Tools
once the domain points at the site.

## AI tools and agents

`/llms.txt` (`web/app/llms.txt/route.ts`, built by `buildLlmsTxt` in
`web/lib/markdown-export.ts`) follows the llmstxt.org proposal: the site
title, its description from `site.yml`, the author, then a one-line entry for
every published post (linking to its `.md` version), series and page.

`/p/<slug>.md` is the post as plain Markdown. `next.config.ts` rewrites it to
`web/app/md/p/[slug]/route.ts`, because `/p/[slug]` owns that path. It starts
with YAML details (title, description, address, publish date, author, level,
series and part), then the title, subtitle, summary and **Questions it
answers**, the body, and the **FAQ** at the end. The web page and the
newsletter copy never show Questions it answers or FAQ; this file is where
they're used. In the body, `::diagram` lines become images with their public
PNG and an italic caption (left out if the diagram has no PNG),
`:::prompt` blocks become blockquotes led by their title, and site-relative
links become absolute. The response carries `X-Robots-Tag: noindex` and a
canonical `Link` header so search engines list the web page instead, and the
web page links to it with `<link rel="alternate" type="text/markdown">`. An old
slug redirects to the current `.md`; an unknown one is a 404 (no fallback to
the previous site, which has no `.md` versions).

`robots.txt` still blocks the training crawlers. Tools fetching a page because
a person asked (ChatGPT, Claude or Perplexity answering a question) aren't
training crawlers, so they can read both. No major AI company has said its
crawler reads `llms.txt`; today it mostly helps agents pointed at the site.
