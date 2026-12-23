# Site settings and theme

*Every `site.yml` field, with its type, is listed in the [site.yml reference](../reference/site-yml.md).*

`site.yml` lives in the content repo, not in this codebase
(`<content-folder>/site.yml`). It holds `site_title`,
the homepage hero `headline`, and optional `hero.subheadline` (the
publication description, under the headline), `nav` (links after Home; the
navbar itself always shows), `creator_bio` (Markdown, under the description;
`bio` is its old name), `footer` (`copyright`, `links`), `description`, `author`, `home_label`,
`subscribe_url`, `email` (`from` and `reply_to`, see [Email](email.md)), `site_url` (your site's public address, used for links in
newsletter copies and the sitemap), `previous_site_url` (see [Links to a previous
site](publishing-and-addresses.md#links-to-a-previous-site)), `empty_state`, `images` (`logo`, `icon`, `favicon`, `social`,
`watermark`) and `theme` (fonts and colours) — run `semi schema` for every field, or see
`CLAUDE.md`'s Content folder section for the shape. Edit it in the
Studio's Site tab, or directly with any editor.
## Site images

`images.*` paths in `site.yml` are relative to the content folder and must
stay inside it (by convention in `<content-folder>/assets/`).
`logo`, `icon` and `favicon` accept png, jpg, webp, svg or ico (favicon and
icon may be ico) and are uploaded by `semi publish` to the public
`site-assets` bucket under a content-hashed name (`logo-3fa9c1d2.png`), so a
changed image gets a new URL. Editing only an image re-syncs `site.yml`.
`watermark` (png, jpg, webp or svg) is never uploaded: the diagram renderer
reads it locally, and its bytes feed every diagram's hash, so swapping it
re-renders all diagrams on the next publish. With no watermark, diagrams get
none. `--dry-run` checks that every image exists and has a supported type.

## Theme

The optional `theme` section sets the site's fonts and colours:

```yaml
theme:
  fonts:
    heading:              # titles and headings
      name: Fraunces      # the CSS family name
      files: [assets/fonts/fraunces.woff2, assets/fonts/fraunces-italic.woff2]
    body:                 # post text and everything else
      name: Inter
      files: [assets/fonts/inter.woff2]
  colors:                 # hex
    text: "#1a1a1a"
    background: "#fdfcfa"
    accent: "#1a6f9e"     # links, quote borders, new diagrams
    muted: "#6b6b6b"      # captions, dates, secondary text
```

- Every key is optional; anything left out keeps the default (Source Serif 4,
  Inter and the colours shown).
- Font files are `.woff2`, `.woff`, `.ttf` or `.otf` inside the content folder.
  One variable font file covers every weight; static fonts need a file per
  weight and style. Semipress reads each file's weight and style itself. Fonts
  from Google Fonts work: download them into `assets/fonts/`. A paid font needs a
  licence that allows embedding on a website; that's your responsibility.
- `semi publish` (and `--dry-run`) fails with the field named when a colour
  isn't hex or a font file is missing, outside the folder, of another type or
  unreadable. It uploads font files to `site-assets` under hash-based names
  (`font-3fa9c1d2.woff2`) and stores the generated CSS in
  `site_setting.theme_css`. Changing a font file re-syncs `site.yml`.
- On the site, each theme font comes first in its stack, then the built-in
  font, then system fonts, so a font that fails to load falls back cleanly.
- The theme also sets new diagrams' text colour, accent and font (see the
  diagram *Style guide*). Existing diagrams keep the colours in their files.

### Making a theme change live

1. **Save** (in the Studio's Site tab) or edit `site.yml` by hand. This only
   changes the file on your machine.
2. **Update site** (in the Studio), or `semi publish`. This uploads any new
   font files and stores the theme in the database. If the Studio has unsaved
   theme edits, Update site offers to save them first.
3. **Commit and push** the content repo (the Studio commits on Publish; Push
   sends it), so GitHub matches what's live.
4. **Wait up to 5 minutes.** The site refreshes each page from the database
   every 5 minutes, so the new fonts and colours appear on the next refresh.

The deployed site must be running a version of `web/` that includes the theme.
If your host deploys automatically
when `main` changes, it already does; otherwise deploy first.

## Publishing notes

The command and the environment setup are in [The semi command](the-semi-command.md).

- **Raw HTML is cleaned when the site is built.** You can put a little
  HTML in a post or page (`<kbd>`, `<sup>`, `<details>`, tables, links,
  images), and it stays. Scripts, iframes (embedded frames), styles, forms,
  event handlers such as `onclick`, and `javascript:` links are removed, so a
  guest or contributor can't run code on your site. Publishing and the Studio's
  preview both tell you what was removed ("Some raw HTML was removed for
  safety: `<iframe>`"). Your Markdown file is never changed, only the
  published copy. To embed a YouTube video, use `::video` instead of an iframe.
  The first publish after this change rebuilds every post and page once.

- `--dry-run` only **validates** (catches things like an unknown
  series reference) and reports what *would* change — it writes
  nothing to the database. A dry run can never be "seen" on
  localhost, since the dev server reads from Supabase, not from
  `site.yml` directly.
- The final summary counts every item type ("Done. N item(s) synced, M
  unchanged"), not just posts — a run that only syncs `site.yml` used to
  print "0 post(s) synced", which looked like nothing happened.
- Drop `--dry-run` to actually write the change to the live Supabase
  `site_setting` row. Refresh the local dev server afterward to see
  it — `getSiteSettings()` isn't deduped across requests in dev mode,
  so a normal page refresh picks up the new value immediately.
