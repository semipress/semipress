# Dates, addresses and search

How Semipress treats a post's publish date, what happens when you rename or remove something, how old links keep working, and what search engines, link previews, feed readers and AI tools see.

## Status and publish date

- **Status.** A post is a `draft` (the default) or `published`. Only published posts appear on the site. A third value, `scheduled`, is accepted but does nothing yet: the post stays off the site like a draft. The Studio offers Draft and Published, and Scheduled only for a file that already says it. Scheduling is on the [roadmap](../../roadmap.md).
- **Publish date.** The `publish_at` field overrides the date the site shows for a post, for example the date it first appeared on another platform. The site orders posts by that same date, so it also moves the post in the home page list and the feed, and the link preview reports it. The real moment the post first went live is kept separately. Clear the field and publish again to show the real date. **It doesn't schedule:** a published post with a future date is live now and shows the future date. In a feed reader, a post whose date changes keeps its address as its identity, so it isn't sent again.

## Renaming and removing

Posts, pages and series follow the same rules.

- **Renaming keeps the item.** Publishing finds each post, page or series by its file, then by its address (slug), then by any of its old addresses. So if you change a slug, move a file, or both, the existing item is updated instead of duplicated. A slug that belongs to a *different* item of the same kind is refused with a message.
- **Old addresses redirect.** Each old address redirects permanently to the item's current one: `/p/<address>` for posts, `/<address>` for pages and `/series/<address>` for series. The Studio records the old address when you change one (for posts, once they're published or scheduled). Old addresses are only added, never removed by hand: one goes away only when an item takes that address again, or when the item is deleted.
- **Removing.** An item with no file is deleted from the site on the next update, along with its redirects. A deleted post's diagrams stay in storage. Series are removed last, after posts. A series whose file is gone but that posts still use stops the publish and names the posts. If your content folder has no posts, pages or series at all but the site has some, publishing stops instead, because it's probably the wrong folder.
- **Dry runs and new series.** A dry run writes nothing, so a series that is new or renamed in the same publish isn't in the database yet. Posts naming it are still accepted, because its file is in your folder.
- **Renaming by hand.** If you change a slug and move the file outside the Studio without adding the old slug to `previous_slugs`, Semipress can't link them. It publishes a new item and removes the old one, with no redirect.
- **Folder and address drifting apart.** A post's address comes from the `slug` in its file, not from its folder name, so after a hand edit (or a copied folder) the folder can say one thing and the address another. Nothing breaks, but publishing warns, naming both, and suggests renaming the folder to match. The Studio's **Rename folder** button does that.

## Links to a previous site

If you're moving from Substack, Ghost, WordPress or another platform, set **Previous site address** (`previous_site_url` in `site.yml`, in the Studio's Site tab under General). It's an `http` or `https` address with no path, for example `https://you.substack.com`. Any address your new site doesn't have then goes to the same address on the previous site, with a temporary redirect: `/p/old-post`, Substack's `/archive` and `/s/<section>`, Ghost's `/old-post`, WordPress's `/2024/05/old-post`, and so on. `/subscribe` goes to your **Subscribe URL** when you've set one.

- **Your own content always comes first.** Your posts, pages, series and redirects are checked before the previous site, so a post you bring over later takes its address back without any change. That's why the redirect is temporary.
- **Without a previous site address,** an unknown address shows your own "not found" page. **With it,** a mistyped address shows the previous site's "not found" page instead. Remove the setting once old links stop mattering.
- **It only works while you keep your domain** and point it at Semipress, with the old platform moved to its own address (for Substack, back to `you.substack.com`). See [Moving from Substack](../moving-from-substack.md).
- **When old and new addresses differ,** such as Ghost's `/old-post` brought over as `/p/old-post`, the old one still goes to the previous site until you add a rule for it to the redirects list below.

## Your own redirects list

For addresses you want to send somewhere on purpose, add `redirects` to `site.yml`. Edit the file for now; the Studio's Site tab doesn't show this list yet.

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

- **`:name`** matches one part of the address and fills the same `:name` in `to`. A trailing **`/*`** takes the rest of the address as `:splat`. A trailing slash makes no difference.
- **The first rule that matches wins,** so put specific rules before general ones. Two rules with the same `from` are refused.
- **`to`** is an address on your site (it starts with `/`) or a full web address. It's a permanent redirect.
- **Order of checks:** your posts, pages and series, then renamed addresses, then this list, then the previous site. A rule never overrides something your site really has.
- **Limits:** `from` matches the address only (nothing after `?` or `#`), can't be `/`, and can't start with `/api` or `/_next`. At most 500 rules. Publishing refuses a bad list with a message that names the rule, even on a dry run.
- Like the previous-site links, this helps only while old addresses still reach your site, that is, while you keep your domain.

## When something goes wrong

Readers see plain pages, never a publication's name or a technical error:

- **Not found:** "Page not found" and a link home, inside your usual menu and footer. With a previous site address set, unknown addresses go to the previous site instead.
- **A page fails to load,** for example when the database can't be reached: "Something went wrong", with Try again and a link home, inside your menu and footer.
- **The site's settings can't be loaded:** the page still shows, with neutral defaults (no logo, theme or menu links). A last-resort page with no menu or theme exists for the worst case.

During an outage, a post page the site has already cached keeps showing that copy. A post address that was never loaded before shows a plain "500 Internal Server Error" instead. `robots.txt` keeps working, but `sitemap.xml` returns an error until the database is back. If the database is unreachable while you deploy, the deploy fails and the previous version stays live.

## Link previews and the feed

Every page tells link previews (LinkedIn, X, Slack, iMessage) and search engines what to show:

- **Home page:** your site title, your description and your link preview image (`images.social`: PNG or JPG, ideally 1200 × 630). Put the image file in your content folder's `assets/` folder, then pick it in the Studio (Site → Search and sharing), or set its path in `site.yml`. Publishing uploads it.
- **Posts:** the post's title, then its description (else its subtitle, else its summary), its first diagram as the image (else your site image) and its publish date. In search results, a post page's title is the post title alone, without your site name after it, because Google shows the site name separately and cuts titles off at about 60 characters.
- **Pages and series:** their own title and description, with your site image.
- **Last updated:** a post's preview also carries when it last changed, which every publish that changed it sets. Your sitemap gives the same date.
- **Structured data:** each post includes a standard `BlogPosting` block with its headline, description, image, author, publisher, date shown and last-modified date. Google uses these for the date in search results. Readers don't see the updated date yet (see the roadmap).
- **Canonical address:** every page names its own address on your `site_url`, so a copy on a hosting address or with tracking parameters counts as the same page. Without `site_url`, the deployment's own address is used.

In the Studio, the description and image are under Site → Search and sharing, and the site title is under General. In the post editor, Search description sits right after Title and Subtitle, and both show a live character count against what search results display (60 for titles, 160 for descriptions) and warn when you're over. There's no separate "search title": add one only if a post's headline doesn't work in search (see the roadmap).

**The feed.** `/feed` is an RSS feed of your 20 newest published posts, with their full text (links and images made absolute), description, publish date and your site-wide author. Every page links to it, so feed readers find it from your site's address. It refreshes every five minutes, like the pages.

## Search engines

- **`/robots.txt`** allows every crawler except those that collect AI training data (`GPTBot`, `ClaudeBot`, `Google-Extended` and `CCBot`), and points to your sitemap. `Google-Extended` controls only AI training, so Google Search still indexes your site.
- **`/sitemap.xml`** lists your home page, every published post, every series and every page, each with when it last changed. Both files use your `site_url` for their addresses. Without it, they use the address the request came in on, which is right on your own computer and on a preview deploy, but means search engines could see a preview address. **Set `site_url` before launch.** Submit `<your site address>/sitemap.xml` in Google Search Console and Bing Webmaster Tools once your domain points at the site.

## AI tools and agents

- **`/llms.txt`** follows the [llmstxt.org](https://llmstxt.org) proposal: your site title and description, your author name, then a one-line entry for every published post (linking to its Markdown version), series and page.
- **`/p/<address>.md`** is a post as plain Markdown. It starts with the post's details (title, description, address, publish date, author, level, series and part), then the title, subtitle, summary and **Questions it answers**, the text, and the **FAQ** at the end. Your web pages and newsletter copies never show "Questions it answers" or the FAQ; this file is where they're used. Diagram lines become images with their public picture and an italic caption (left out if the diagram has no picture yet), prompt blocks become quotes led by their title, and links within your site become full addresses. It tells search engines not to list it, so they list the web page instead, and the web page links to it. An old address redirects to the current `.md`; an unknown one is "not found" (it doesn't fall back to a previous site, which has no Markdown versions).
- **Training crawlers** stay blocked by `robots.txt`. Tools fetching a page because a person asked (ChatGPT, Claude or Perplexity answering a question) aren't training crawlers, so they can read both. No major AI company has said its crawler reads `llms.txt`; today it mostly helps agents someone points at your site.
