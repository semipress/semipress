# The Studio

A local app for writing and publishing without editing Markdown, frontmatter
or YAML by hand: posts, pages, series and the site's settings and theme. Start
it from the repo root:

```bash
npm run semi -- studio --content-dir ~/my-publication
```

It opens your browser at a link with a fresh token for this run. The Studio runs only
on your machine (`127.0.0.1`), and only that link can use it. Add
`--port <number>` to use a port other than 4000, or `--no-open` to print the
link without opening the browser. Stop it with Ctrl+C.

- **Posts:** every post, drafts first, then published, with its series part
  and when it was edited. **New post** creates
  `posts/<slug>/post.md` as a draft. **⌘S** (Ctrl+S) saves whatever editor is
  open, like its Save button. The header's **Push** button shows how many
  commits aren't pushed; its tooltip says how many files aren't committed.
  **Delete** (the trash icon in the editor) removes a
  draft's folder and commits the deletion to your content repo, so you can
  restore it from Git history (a draft never committed is gone for good).
  A published post can be deleted too: it stays on the site until the next
  publish, whose preview lists it under **Will be removed from the site**.
- **Changing a post's slug:** saving a new slug renames `posts/<old>/` to
  `posts/<new>/`, commits the rename and opens the post at its new address;
  a banner says so before you save. If that folder already exists, Save
  refuses and writes nothing. For a published or scheduled post the old slug
  goes into `previous_slugs`, so once published the old address redirects. A
  folder already out of step with its saved slug gets a **Rename folder**
  button. The publish preview shows renames as "Renamed from …; … will
  redirect".
- **Pages:** saving a new slug renames `pages/<old>.md` to `pages/<new>.md`,
  adds the old slug to `previous_slugs` and commits ("Rename page: old →
  new"); a banner says so first. **Delete** commits the deletion; the page
  stays on the site until the next Update site. Nav and footer links in
  `site.yml` aren't rewritten: the old address redirects.
- **Series:** the slug is editable on the Series tab. Saving a new one renames
  `series/<old>.yml`, adds `previous_slugs`, and rewrites `series:` in every
  post of that series, in one commit ("Rename series: old → new"); the banner
  lists the posts first. **Delete series** works only when no post uses it.
- **New series from a post:** the post's Series field has **New series…**,
  which creates `series/<slug>.yml` and selects it.
- **Editor:** **Details** is a form for the frontmatter, built from
  `semi schema`; **Write** is the Markdown body; the preview uses the site's
  styles and shows diagrams as they'll be published. Prompt blocks show the same
  **Copy** and **Run in Claude** buttons as the site (the preview runs no script of
  its own, so the Studio adds them). Drag the divider between
  the editor and the preview to resize them (double-click it to reset); the
  Studio remembers the width. Click a paragraph in **Write** (or move between
  lines with the up and down keys) and the preview scrolls to that block, a
  third of the way down; a block already fully on screen leaves the preview
  where it is. The top bar shows a live word count of the
  body (link text counts, URLs, images, directives and HTML tags don't). **Save** rewrites
  only the frontmatter lines of the fields you changed (a changed field keeps
  its trailing comment, quotes and `[a, b]` list style), so every other line
  stays exactly as you wrote it and Git diffs show just your edit. The body is
  written exactly as typed. If the file changes elsewhere (another editor, Claude
  Code), the Studio warns you and won't overwrite it without asking.
- **Copy for newsletter** (the outlined button beside Delete and Save in the
  post editor): copies an email version of the saved
  post to paste into a new post in your newsletter's editor (for example
  Substack's). **Full post** (default) is the whole body, ending with "Read
  this on <site title>"; the title and subtitle have their own Copy buttons,
  for the editor's separate boxes. **Teaser** is a short blurb for mentioning
  the post inside another issue: the Summary, a diagram you pick (the first by
  default) and a "Read the full post →" link, with no title or subtitle. The body is plain
  semantic HTML: prompts become quotes with a bold title, diagrams become their
  published PNG in a `<figure>`, centred, with the caption centred and in italics below it (as in the editor),
  tables become bulleted lists (Substack's editor has no tables: one item per
  row, the first cell in bold, later cells labelled with their header when
  there are three or more columns; the dialog says so), links to your own pages become
  full addresses, and site-only blocks and raw HTML are left out. The dialog
  warns when the post isn't published, a diagram's image isn't online yet,
  there are unsaved edits, or there's no Summary; it needs **Site address**
  (`site_url`) set on the Site tab before it can copy. A spinner shows while
  it prepares the email; most of that time is checking each diagram's image
  is online, and images found online are remembered for five minutes.
  The email follows the editor's styling: any change to how the editor or
  site styles content (captions, quotes, prompts, code, images) needs the
  matching change in `renderEmailHtml`.
- **Suggest metadata:** drafts the search description, summary, questions it
  answers, FAQ and topics with Claude Code on your machine, using your own
  Claude plan. Needs Claude Code installed and signed in. Each click is a
  separate run and uses some of your plan. Suggestions only fill the form;
  nothing is written until you Save.
- **For AI tools:** Questions it answers and FAQ sit in a collapsed section
  of Details, because readers never see them; they go only in the post's
  `/p/<slug>.md`. Changing Status to Published (from anything else) fills
  whichever of the two is empty, with one Suggest metadata run that asks for
  just those fields (`fields` in `POST /api/suggest`; `lib/publish-fill.ts`
  decides which). It never overwrites what you wrote, opens the section with
  a note saying what happened, and writes nothing until you Save. Without
  Claude Code the note says so and the fields stay empty. A post whose file
  already says `status: published` isn't filled; run Suggest metadata.
- **Update site** (runs `semi publish`): sends every saved change in the
  content folder (posts, pages, series, site settings), not just the item
  open in the editor. It shows what will change (a dry run), sends it after
  you confirm, then commits those files in your content folder. Drafts are
  sent but stay hidden; a post's Status decides whether it's on the site.
  Nothing is deployed: the site's code isn't rebuilt, it just reads the
  database. Other files
  you've changed or staged stay out of the commit (its message still starts
  `Publish:`). **Push** sends those commits to your remote; the Studio never
  pulls or force-pushes. Pushing doesn't change the site: Update site does,
  and Push is a backup. Update site first, then Push. The dialog and the Push
  button's tooltip say this in the Studio. Updating uses the same
  credentials as `semi publish` (`cli/.env`).
- **Pages:** every page in `pages/` with its address. **New page** creates
  `pages/<slug>.md` (refusing reserved slugs and ones another page uses) and
  can add a link to it in the nav or the footer (Footer by default). A page
  opens in the same editor as a post, without Delete, Suggest metadata or a
  subtitle. The file name stays fixed if you change the slug.
- **Series:** every series with how many posts use it. **New series** creates
  `series/<slug>.yml`. A series has a title and a blurb; its slug can't change
  in the Studio, because posts point at it.
- **Site:** every `site.yml` setting in sections (General, Homepage,
  Navigation, Footer, Newsletter, Images, Theme), with one **Save**, and a live
  preview beside the form: a small mock of the navbar, the top of the homepage,
  a byline and the footer, in your theme, that outlines where the field you're
  editing appears (fields that never appear on a page say where they're used).
  Nav and footer links are rows you can reorder; images are picked from the
  files in `assets/`. The Theme section has four colour pickers, a heading and
  a body font picked from font files in `assets/`, and a live sample of your
  unsaved choices; it warns when text on the background is hard to read
  (contrast below 4.5:1) and when no bold file is chosen (see [Theme](site-settings-and-theme.md#theme)).
  The post preview uses the saved theme.
- **Saving pages, series and `site.yml`** rewrites only the changed fields'
  lines. A changed nested field (say the hero headline) rewrites its small
  block, and the values in it you didn't touch keep their quoting. Before
  writing, the Studio runs the same checks `semi publish` does and refuses a
  file that publishing would reject. Saving never changes the live site;
  Publish does (see [Making a theme change live](site-settings-and-theme.md#making-a-theme-change-live) for the steps).

Designs and tests for the Studio are in [`docs/internal-notes.md`](../../docs/internal-notes.md).
