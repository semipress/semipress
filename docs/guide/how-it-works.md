# How Semipress works

*The fields you can set on posts, pages and series are in the [fields reference](../reference/content-fields.md).*

## What works today

You write Markdown files in a content folder on your computer. The Studio, a local
editor, edits them: posts, pages, series and every setting in `site.yml` including the
theme; renaming and removing posts (old addresses redirect); making diagrams from a
selection with Claude; suggesting search metadata; and a "Copy for the newsletter"
version of a post that pastes cleanly into Substack's editor. `semi publish` copies the
files one way into your Supabase database, and the Next.js site reads from there. Setup,
tour, updates and putting the site online are guided by Claude Code skills (see
[Guided setup](guided-setup.md)). Not built yet: readers and comments, a rich-text editor
in the Studio, and a Studio editor for the redirects list. See [`roadmap.md`](../../roadmap.md).

## What gets published

`semi publish` is the only thing that writes to the database. It syncs, in order: series,
`site.yml`, posts, pages. Every sync is hash-gated, so running it again on unchanged
files changes nothing.

- **Posts** are frontmatter plus Markdown (with the custom directives) rendered to HTML.
  Diagrams a post references are rendered to PNG by Playwright, cropped to their content,
  watermarked if you set a watermark, and uploaded to the `diagrams` Storage bucket. A
  post is republished when the post or any diagram it references changes.
- **Post images** are pictures stored next to their post
  (`posts/<folder>/images/photo.png`) and written as plain Markdown,
  `![alt](images/photo.png)`. `semi publish` checks each one (it must be inside the post's
  own folder, a PNG, JPG, GIF, WebP or AVIF file, and at most 10 MB; a dry run reports a
  problem), uploads it to the public `post-images` bucket under a name made from the file's
  contents, and publishes the post with the public address. An unchanged image isn't
  uploaded again, and replacing only an image's bytes republishes the post. Web images
  (`https://...`) are left alone. The Studio's preview shows local images from your folder,
  and "Copy for the newsletter" uses the public addresses (and warns until you've
  published). Images you stop using stay in the bucket. Not supported yet: SVG images and
  reference-style `![alt][ref]` images.
- **Pages** (`pages/*.md`), **series** (`series/*.yml`) and **`site.yml`** (site title,
  hero headline and publication description, menu, creator bio, footer and more; run
  `semi schema` for every field).
- **Checks.** Slugs must be lowercase letters, digits and hyphens. Posts and pages may not
  use a reserved slug (`p`, `series`, `topics`, `feed`, `api`, `go`, `ext`). A series needs
  a valid slug and a title. `site.yml` needs `site_title` and `hero.headline`; the other
  fields are optional. Problems stop the publish with a plain message, even on a dry run.

## The public site

| Address | What it shows |
| --- | --- |
| `/` | The headline, publication description and creator bio, the subscribe box and your 20 most recent posts |
| `/p/<slug>` | A post: title, reading time, a contents list and series sidebar, the body (diagrams open larger; prompt blocks have a copy button), previous and next links |
| `/series/<slug>` | A series: title, blurb and its posts in order |
| `/<slug>` | A page from `pages/*.md`, for example `/about`; unknown addresses show a not-found page or go to your previous site (see [Links to a previous site](publishing-and-addresses.md#links-to-a-previous-site)) |

Changes you publish show up within about five minutes (pages are cached and refreshed on
that schedule). The share button under a post copies its link with tracking parameters
(`utm_source=share`).

**Menu and logo.** The menu has a home link first (its label comes from `home_label`,
default "Home"), then the `nav` list from `site.yml`. The logo and square icon come from
`images.logo` and `images.icon`; with no logo the site shows your title as text.

**Footer.** Optional, set in `site.yml`; with neither key, no footer shows:

```yaml
footer:
  copyright: "My Publication"   # shows as "© <current year> My Publication"
  links:
    - label: "About"
      href: "/about"
```

Privacy and terms pages are ordinary pages (`pages/privacy.md`, `pages/terms.md`); link
them from the footer. `semi init` puts templates in `drafts/legal/` for you to review.

**Subscribe box.** Shown on the home page and under every post when `subscribe_url` is set
in `site.yml` (for example `https://yourname.substack.com/subscribe`), hidden otherwise. It
is a plain form that sends the reader to that page with their email filled in, in a new
tab, and they finish the signup there. Any newsletter provider whose subscribe page
accepts an `email` query parameter works the same way. Nothing is sent from your site.

**Look.** Fonts and colours come from `theme` in `site.yml` (see [Theme](site-settings-and-theme.md#theme)); with no
theme the defaults apply.
