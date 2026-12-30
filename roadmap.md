# Roadmap

Deferred items and future improvements surfaced while designing/building
each phase. Not required for the current ship — tracked here so they don't
get lost. What must happen before the public launch is in
`docs/launch-checklist.md`. Last checked against the code on 2026-12-30.

## Rendering

- **On-demand ISR.** Have `semi publish` call a revalidate webhook
  (`/api/revalidate`, bearer-token protected) right after a successful sync,
  instead of relying on time-based ISR alone (currently revalidate every
  5 minutes). Upgrade once a few minutes of staleness actually matters.

## Design system

- **More theme options.** Later, beyond the first version: a code font, a
  link colour separate from the accent, the background of quotes and prompt
  blocks, font sizes, and the width of the reading column.
- **Dark mode in the Studio.** About a day, with no open decisions. The
  Studio's own interface gets a dark palette, following the Mac's appearance
  setting. It is separate from the site's theme, because the Studio's chrome
  isn't the site. Most components already use the four colour variables
  (`ink`, `paper`, `accent`, `muted`) and flip with them. About 90 fixed
  colours need named roles (surface, danger, warning) with light and dark
  values: `bg-white` panels and inputs, `text-white` on buttons, the red and
  amber of errors and warnings. The `globals.css` dropdown chevron and
  default border colour need the same treatment. Previews (the post preview,
  the Site screen's live preview) keep showing the site in its own look.
- **Dark mode on the site.** Decide these first:
  - **Switching:** follow the reader's system setting (simplest; pages stay
    cacheable and never flash the wrong theme), or add a toggle (stores the
    choice and needs a small inline script against the flash).
  - **Colours:** opt-in from `site.yml` (for example `theme.dark.colors`,
    editable in Studio → Site → Theme), so a publication stays light unless
    its author sets dark colours. The sync's contrast check warns on
    unreadable pairs.
  - **Diagrams:** the PNGs are light. Start with a light card behind them
    (padding, rounded corners). A dark render of every diagram, with a dark
    variant of `diagram-style.yml`, is the costlier alternative.
  - **Logo and icon:** a dark-on-light logo disappears on dark, so add an
    optional `images.logo_dark` (and icon).
  - **Everything else:** prompt blocks, quotes, code and the subscribe box use
    the variables, so they mostly follow; check each. Emails and the
    newsletter copy stay light.

## Dependencies

- **`npm audit`: eight findings (four high, four moderate), checked 2026-12-30.**
  None is fixed by `npm audit fix`; npm's suggested fixes are major version
  changes or downgrades. They fall in two groups:
  - **HTML parsing in the importer and the Studio tests** (`linkedom`,
    `node-html-parser`, through `css-select`, `css-what`, `domutils` and
    `htmlparser2`): deeply nested documents overflow the call stack. `semi
    import` parses pages from the internet, so a crafted page can crash an
    import. Nothing worse is reported, but update these when a patched version
    is out, and consider a depth limit or running the parse in a try/catch that
    reports "this page can't be read".
  - **`@tailwindcss/typography`** (through `postcss-selector-parser`):
    build-time tooling that only reads this repo's own CSS. A root `overrides`
    entry in `package.json` pins the `postcss` inside Next to `^8.5.34` (drop it
    once Next ships a fixed one). An override for `postcss-selector-parser`
    broke the build, so it was dropped; revisit when typography updates.
  - Re-run `npm audit` before the 0.1.0 tag.

## Content model

- **`topics`.** No column or table exists yet.
  Add it, sync it from frontmatter, then build `/topics/<slug>` pages and
  topic chips on the post page.
- **Per-post `author`.** The byline is a single site-wide `author` from
  `site.yml`, guest posts included (the Site tab's Author hint says so). The
  post frontmatter `author` is parsed but not persisted. Add a
  real per-post `author` column + sync it once guest posts are a real need.
- **Folder/slug mismatch warning.** Posts stay at `posts/<folder>/post.md`
  (the folder holds per-post promo material and video assets). Name the
  folder after the slug; the URL comes from frontmatter, so the two can
  drift. Make `semi publish` print a warning (never block) when the folder
  name differs from the slug, in both plain and `--json` output. `semi publish`
  already has a warnings list (`PublishWarning`, shown in both outputs), so this
  is one more warning; the check itself isn't written.
- **Books, and other pre-built content types.** Series stays as it is. The
  direction is pre-built types, not author-defined ones: the primary audience
  doesn't need to define types, and a developer who wants one can self-host
  and change the code. Books come next, the second most useful type and one
  Substack writers keep asking for. A book *owns* its chapters (a series
  *groups* posts that stand alone): nested addresses, kept off the home page
  and feed, with a table of contents, next/previous links and a landing page;
  chapters reuse the post machinery. Several books with configurable words
  and address could also serve a documentation site. Renaming "series" and
  custom types are shelved. Topics are low priority. Open: building types as
  extensions on a "content kind" seam (the core's parse and block-id
  pipeline, the Studio editor and the sitemap, feed and newsletter copy made
  available to extensions). The seam would cover every type, series included.
  It is not built before the public launch; the extension API is experimental
  until then. The reasoning, options and open questions are in
  `docs/content-types-brainstorm.md`.
- **Top-level series addresses.** An option for series to live at
  `/<slug>` instead of `/series/<slug>`: shorter and brand-like, at the cost
  of sharing one namespace with pages and reserved slugs (the sync must
  refuse clashes), riskier renames, and checking series before the
  previous-site fallback.

## Hosting

Three hosts are guided through the `semipress-deploy` skill: Netlify, Railway and
Vercel. The skill asks two questions (does the site earn money; is a card
acceptable) to pick one, and has a file per host. Each was run end to end on a real
account on 2026-12-29, and the shared live-site check passed on all three; no writer
other than the author has run it yet. `deploy/` also covers Cloudflare Workers and any
host that runs Node (tested by hand on Railway), with one build setting,
`SEMIPRESS_OUTPUT=standalone`. Left to do:

- **Netlify, not Cloudflare, is the guided free host**; Cloudflare stays documented
  for technical writers. Each guided host is something to keep working, so keep
  the list to three or four (Vercel, Netlify, Railway).
- **Netlify** works with no change to the code (`netlify.toml` in the repository; see
  `deploy/netlify/`). The guided route deploys from the writer's computer. Not tested:
  builds on Netlify's own servers from GitHub. Its free plan pauses every project when
  the monthly credits run out, and its server region can't be changed on the free plan.
- **Cloudflare on the free plan** is loose, not guaranteed: long posts (about 400 KB) failed
  some of the time in a burst test even with the cache. The table of contents and reading
  time cost about 10 to 15 percent of a page build (measured: 2.4 ms for a normal post), so
  storing them at publish would need a schema change for a small gain; not planned.
  Cloudflare now recommends a newer Next.js adapter (vinext) than the one used here; watch it.
- **Node hosts keep the published-page cache in the server itself**, so it is lost on
  redeploy and not shared between copies; run one copy, or add a shared cache if a site needs
  more.
- **A custom domain and cutover** are guided by the `semipress-domain` skill (written
  2026-12-19) but have not been run on a real domain; that run is on the launch
  checklist.
- **A "Deploy to Netlify" button (idea, not offered in 0.1.0; decided 2026-12-29).** It would copy the Semipress
  software into the writer's own GitHub account and build it on Netlify's servers. Left out because it doesn't
  deploy the writer's own setup, leaves a second copy of the software that `semi update` doesn't reach, adds a
  GitHub account to the steps, and was never tested (the two public-value boxes, the build from the workspace
  layout, the private-by-default site). The guided route deploys from the writer's computer and is the only
  Netlify route. Revisit if writers ask for automatic redeploys from GitHub; `netlify.toml` keeps its
  `[template.environment]` block for that.

## Extension points

Small seams that let a downstream project (a hosted service, team features)
add behaviour without editing core files. Cheaper to add now than after the
code grows.

- **Pluggable sync target.** `semi publish` writes straight to Postgres and
  Storage through one connection. Put the "write a post/page/series/site row"
  and "upload an image" steps behind a small interface, with the current
  direct-to-Supabase path as the default, so a different transport (for
  example an authenticated API) can replace it without forking the CLI.
- **Per-post `author`.** See Content model. Multi-author setups depend on it.
- **Extensions platform** (v1 built 2026-12-10; design in
  `docs/specs/2026-12-10-extensions-platform-design.md`). Still to build, each
  with the first extension that needs it: Studio server handlers (§14a),
  top-level route prefixes (§14b), post-page slots (§14c), reader context and
  mail (§14d). Later: extension buttons in the Studio editor; a Studio settings UI for
  extensions; members-only extension content; a registry; publishing
  `@semipress/extension-api` to npm (until then, extensions depend on it by
  Git URL or local path).

- **Bookings (idea, not scheduled).** An extension that lets a writer offer calls on their own site: readers pick a
  time, pay if the call is paid, and get an email with a calendar invite. A small first version could just place a
  booking page from Cal.com, Calendly or another service on a page. A full one would keep bookings in the
  writer's own database. [Cal.diy](https://github.com/calcom/cal.diy) (MIT, checked 2026-12-30) can be a source
  of ideas and small pieces of code, with its copyright notice kept, but it is a complete app with its own
  database of about 100 tables, not something an extension can include whole. To work out first: how to read
  the writer's calendar without each writer having to set up a Google developer project.

## MCP server for non-terminal clients (idea, not scheduled)

Today the agent runs the `semi` CLI through Bash, guided by the skills. That
works in Claude Code and is the supported path. An MCP server would matter
when a writer works in a client with no shell (the Claude desktop app,
claude.ai chat). Nothing is built. The extensions platform has only the types
for an MCP seam (the optional `tools` entry, below); its working surfaces are
CLI sync and directives, site routes, widgets and the Studio panel.

Proposed shape (a recommendation, not decided):
- `semi mcp`: a local stdio server inside the CLI that calls the CLI's own
  modules, so it can't drift from the commands. Local only, never hosted.
- Start small: status, list and read posts, `doctor`, the publish preview;
  publish only after the writer confirms. The server reads `cli/.env`
  itself, so the agent never sees secrets.
- Setup and update stay skills (they run before the CLI exists, or change it).
- Extensions: the optional `tools` entry on the CLI part is in the API
  types and designed (extensions spec §14e), namespaced `<id>_<tool>`. Nothing
  loads or calls it until `semi mcp` exists. Build the loading with the
  server; a first extension can use it (for example comments: "list
  unanswered questions").
- Build when the Claude desktop app becomes a supported path, or when the
  first extension needs tools.

## Database migrations (follow-ups to `semi migrate`)

`semi migrate` shipped 2026-12-11 (see `docs/specs/2026-12-11-semi-migrate-design.md`).
Three small things were left out on purpose. None is a bug and none is
scheduled; they fit naturally with a `semi doctor` command, which would report
the migration state anyway.

- **Say so when contract migrations are waiting.** `semi doctor` now reports
  them. `semi publish` still ignores held-back contract migrations, so a writer
  who has deployed the new site but forgotten `semi migrate --contract` gets no
  reminder at publish time. Add a non-blocking publish warning ("N migrations
  are waiting for `semi migrate --contract`"), which could also show the
  changed-file warnings `semi migrate` prints.
- **Clean up after `semi extension remove`.** It leaves the removed extension's
  rows in `semipress_migration`. They no longer warn, but they stay. Offer to
  delete them (and, if the writer wants, the extension's tables, which are never
  touched today).
- **A first run that fails partway counts as "in use".** If core migrates and
  then an extension's migration fails on a brand-new database, the next run
  holds back any contract migration, though no site was ever deployed. It is
  documented. Treat a database as in use only when its tracking rows predate the
  current run's start by a finished run, if it ever causes confusion.

## Updating (follow-ups)
- Publish tagged releases (0.1.0 first) with release notes, so `semi update --check`
  and GitHub's "Releases" watch have something to say.
- Offer to update from the Studio (a banner when `--check` finds something).
- Updating while the site and Studio are running: restart them automatically.

## Importing posts (follow-ups and future optimizations)
- **Videos uploaded straight to Substack.** `semi import` now reports one and leaves
  it out (the page only holds an empty placeholder with a media id). Bringing it
  across means downloading the file (Substack's public
  `/api/v1/video/upload/<id>/src?type=mp4` redirects to a signed Mux MP4; it's
  undocumented, so it can change, and the signed link expires) and hosting it
  somewhere that suits video: never Supabase Storage (CLAUDE.md). Staged plan:
  (1) leave an invisible marker where the video was, such as an HTML comment with
  the media id and original post address, so a later step can find the spot;
  (2) the migration skill downloads the file into a folder, the writer uploads it
  to YouTube (or the planned paid-video extension uploads to Bunny Stream through
  its API), and the skill swaps the marker for `::video{youtube=...}`; (3) a poster
  frame for the click-to-load facade, captions, and the email thumbnail. Pairs with
  the planned embedded-YouTube support.
- **Doubled formatting.** Where Substack splits a phrase into pieces, the
  conversion can give odd bold/italic markers (for example `__.__` after a bold
  sentence). It displays correctly; merge adjacent marks when converting.
- **Large images** (a 4000 px wide, several-megabyte picture): resize and compress
  on publish; see *Post images* below.
- Other platform adapters (Beehiiv, Ghost, WordPress) where the generic extraction
  falls short; reference-style `![alt][ref]` images in `body_md`.

## Post images (follow-ups)
- Clean up images in the `post-images` bucket that no post uses any more
  (they're named after their contents, so they only add storage).
- SVG images and reference-style `![alt][ref]` images; a warning for the latter.
- Resize or compress large images on publish; add width/height to the `<img>`.

## Before a publication goes live (Phase 7)

- **Redirects: the list shipped (2026-12-22); the Studio editor didn't.** Substack's
  common addresses are covered by `previous_site_url`, and `redirects` in
  `site.yml` covers the rest (`docs/guide/publishing-and-addresses.md`, *Your own redirects list*). Still to do:
  a Site-tab editor for the list (it's edited in `site.yml` today, like `extensions`),
  and, for a publication that changes domain, nothing here can help: requests for the
  old addresses never reach Semipress and have to be redirected on the old platform,
  which Substack doesn't support for individual paths.
- **Privacy Policy and Terms of Service.** Each publication needs its own,
  as ordinary pages (`pages/privacy.md`, `pages/terms.md`) linked from the
  footer. `semi init` writes starter templates and site preparation walks the
  writer through them; publishing warns about a leftover `[FILL IN: ...]` blank
  or "Template: read it..." line. They must match what the site does: today no
  accounts, newsletter signup handled by the writer's provider, and visit
  counting only if the writer turns on `analytics` (the template has a
  "Counting visits" section to fill in or delete). Update them before shipping
  accounts or comments, or if analytics is switched on later.

## Reader analytics (follow-ups)
- **Done:** `analytics` in `site.yml` loads a cookieless tool's script (Plausible, Umami, Fathom, Simple Analytics or Cloudflare Web Analytics) on the live site. Semipress counts nothing itself.
- **Later, as an extension:** first-party analytics in the writer's own Supabase: page views with path, referrer, country and device type, no cookie and no stored IP, unique visitors from a daily-rotating hash, bot filtering and rollups, and a "what's being read" panel in the Studio. Needs a way for an extension to add a script or tag to every page; check the extension platform first. The privacy page template needs a matching line.
- **Studio:** a section in the Site tab for the tool and id (needs a choice list field type).
- **Not planned:** telemetry from Semipress installs back to us. If we ever want usage data it will be opt-in only.

## Public site, later specs

Built: homepage, `/p/<slug>`, `/series/<slug>`, generic `/<slug>` pages,
navbar, subscribe box, per-page titles, link previews, canonical addresses,
`/feed` (RSS), `/p/<slug>.md` and `/llms.txt` (2026-12-09). Still to build:
`/topics/<slug>`, `/links`, `/testimonials`, `/go/<id>` sponsor redirect,
a `.md` version of pages, and `llms-full.txt` if agents ask for it.
(sitemap.xml and robots.txt shipped 2026-12-08; the writer's own `redirects`
list, the previous-site fallback and reader analytics have shipped since.)

- **A visible "Updated" date, and an author-set one.** Posts tell search
  engines their last-modified time (`updated_at`, structured data), but any
  edit bumps it, even a typo fix, and Google discourages changing a post's
  date for small edits. Add a frontmatter field for the date of the last
  meaningful update (like `publish_at` for the publish date), use it for
  `dateModified`, and show "Updated <date>" under the post's date when set.

- **Optional search title for posts.** A post's title is also its title in
  search results. If a headline is too clever or long for search, add an
  optional field that falls back to the title (like Substack's "SEO title").
  Not needed while titles are descriptive and under 60 characters.

- **Scheduling.** `status: scheduled` with a `publish_at` date is accepted
  but does nothing yet (the post stays off the site). Cheapest version: the
  site treats a scheduled post as published once its date has passed, so it
  appears within the usual five-minute refresh, with no extra service. Until
  then `publish_at` only overrides the date shown (see
  `docs/guide/publishing-and-addresses.md`, *Status and publish date*), and the Studio hides Scheduled.

- **Richer footer.** Today it is a copyright line plus a row of links from
  `site.yml` (a link to another site opens in a new tab). Later: social links, an RSS link to `/feed`, and a
  newsletter blurb if wanted.
- **Navbar right-hand slot.** Reserved but empty (desktop only) — becomes
  the auth/user-settings area in Phase 5.
- **Hidden-for-now copy.** Post-list subtitles are still authored and synced
  to the DB but the web app no longer fetches or renders them. Re-enable by
  selecting the column again and rendering it.
- **A real author bio.** `creator_bio` is a short line under the publication
  description. A fuller author bio (photo, links, shown on posts or an author
  page) can come later, alongside per-post authors.
- **Series nav link is hidden for now** (removed from `site.yml`'s nav and
  footer; the route still works). When re-added, note the nav active state is
  exact-match only and the link points at one specific series, so it won't
  highlight on `/p/<slug>` pages in that series. Revisit with a real `/series`
  index.
- **Dates use the server's timezone** (`PostListItem`, `PostHeader`).
  Pin an explicit timezone so a post's date can't shift by region.
- **A proper multi-size favicon set** (only a single `images.favicon` is
  supported). Link-preview images shipped as `images.social`.
- **Old site-asset cleanup.** Each changed logo/icon/favicon uploads a new
  hash-named file to the `site-assets` bucket; old ones are never deleted.

## Studio (Phase 4)

Built: slice 1 (post list, post editor, Suggest metadata, publish, commit and
push), the theme, slice 2 (pages, series, site settings with a live preview),
Copy for the newsletter, renaming and removing posts, pages and series (one
`redirect` table), Make diagram, menu and footer links to pages or other sites
with a page picker, and a warning before leaving any editor with unsaved edits;
see `docs/specs/`. Still to do:

- **The unsaved-edits warning doesn't cover the browser's Back button** inside
  the Studio. Closing or reloading the tab and every link in the Studio are
  covered (2026-12-30). Catching Back needs a history entry that the guard can
  intercept.

- **Diagram follow-ups.** Make diagram is built
  (`docs/specs/2026-12-08-make-diagram-design.md`). Still to do: a publish-time
  warning when a diagram breaks the style guide; theme fonts that aren't on
  Google Fonts in generated diagrams; reconciling Part 1's mermaid pages so
  Refine can read them.
- **Click in the preview to jump to the Markdown.** The reverse of what the
  Write tab already does (clicking a paragraph there scrolls the preview). The
  preview's blocks carry the offset of the Markdown they came from
  (`data-src-start`), so a click finds the innermost marked block and moves the
  cursor to its start, scrolling the text box there. A text box can't scroll
  to an offset directly (the Markdown wraps), so measure where the character
  sits with a hidden copy of the box in the same font and width. Details:
  put the cursor at the block's start without selecting it (a selection would
  also enable Make diagram for that paragraph); ignore a click that ends a text
  selection, a click on the title or subtitle, and a click while the preview
  is behind the typing; from the Details tab, switch to Write first. The cursor
  lands at the start of the block, not the clicked word. Test: an end-to-end
  check on a long post, plus a unit test for the offset lookup.
- **Rich editor (Tiptap).** The round-trip spike collapsed `:::prompt` blocks
  onto one line, so it needs custom nodes for the directives first.
- **Approve testimonials** (Phase 5, once readers can submit them) and
  **import a Google Doc** into a post (see
  `docs/guide/writing-workflow.md`).

- **Draft status for pages (decided 2026-12-24 to leave for now).** Posts have a Status (draft or
  published), but pages don't: anything in `pages/` goes live at the next Update site. That matters
  for the privacy policy and terms, which site preparation moves into `pages/` so the writer can edit
  them in the Studio while they still hold template text. Today it is handled with warnings: the
  skill says plainly the pages publish at the next update, `semi publish` warns about any
  `[FILL IN: ...]` blank or leftover "Template: read it..." line, and the deploy skill checks the dry
  run before the site goes online. Wanted later: a `status` field on pages (`draft | published`),
  a Status control in the Studio's page form, sync that skips draft pages (and removes a page that
  becomes a draft), and `semi init` putting the templates in `pages/` as drafts instead of in
  `drafts/legal/`, so no file move is needed.
- **Rewrite site.yml links when a page is renamed.** Renaming a page leaves
  nav and footer links on the old address, which redirects; the Studio could
  update them in the same commit.
- **Warn before removing a post that has comments.** Removal deletes the
  row; once comments exist they go with it (cascade). The publish preview
  should say how many.

- **Run the Studio on a server for collaborators (idea, not scheduled).** Today the Studio only answers to
  `localhost` (a safety check in `studio/lib/auth.ts`), so serving it to others means editing that check,
  which a writer would have to maintain through updates. Decided 2026-12-24 to leave it as an unsupported,
  documented route (`docs/guide/the-studio.md`, *If you want to collaborate with others in the Studio*) and
  **not** promise a hosted Studio. If it's wanted later: a documented "allowed hosts" setting, meant only for use
  behind a login or private network, with a warning in the docs, instead of a code edit. Per-post authors and
  roles (core, planned) are the in-product answer to several people writing.

### From idea to promotion

The goal for the Studio is to cover the whole path, from idea through
writing and publishing to promotion. Two pieces are missing, one at each end:

- **Ideas.** One Markdown file of ideas (`ideas.md` at the top of the
  content folder, never synced), which the Studio shows as an interactive
  list. The file stays readable and editable by hand, in the shape an ideas
  doc naturally takes: `##` headings group ideas (a series candidate, a
  theme), a paragraph under a heading describes the group, and each idea is
  a table row whose first column is the title and whose `Status` column is
  one of `idea`, `outline`, `drafting` or `published`; any other columns are
  notes. In the Studio you add, edit, regroup and re-status ideas, and
  **Start a draft** creates `posts/<slug>/post.md` (status draft, the notes
  carried over as a comment) and sets the idea to `drafting` with a link to
  the post; publishing it sets `published`. Saving rewrites only the rows
  that changed.
- **Social posts.** Write promotion posts for a published post from inside
  the Studio, LinkedIn first and other networks later. **Suggest a LinkedIn
  post** drafts one from the post body, in the author's voice, with headless
  Claude Code (`claude -p`, the author's own plan, no API key, as Suggest
  metadata does). Drafts are
  saved next to the post (for example `posts/<folder>/social/linkedin.md`)
  with a Copy button, and each network's limits are shown as counts.
  Posting through each network's API comes later, if ever: it means app
  review and OAuth tokens on the author's machine, so copy and paste comes
  first. Open: a post-to-post history (what was shared where, when);
  scheduling.

## Newsletter copy (Phase 6)

Copy for the newsletter is built (`docs/specs/2026-12-07-copy-for-newsletter-design.md`),
and a Full post copy pastes cleanly into Substack's editor (checked
2026-12-08). Decided against or left for later:

- **Tables as images in email.** Tables are sent as bulleted lists, which
  read poorly for wide tables. A per-table option to render one as a PNG
  (like a diagram, with its text as alt text) would cover those.
- **An issue that wraps posts.** A newsletter email with its own subject and a
  personal note, then one or more posts. It needs its own editor; only if the
  need shows up.
- **"Opening + keep reading" teaser.** Considered as a replacement for the
  summary teaser (the post up to its first `##` heading, then a link); not
  chosen. The teaser stays a short blurb for mentioning a post in another
  issue, and Full post is the default.
- **Videos in the email.** When the site renders `::video`, an email shows its
  thumbnail linking to the post (CLAUDE.md).

## Email sending (Phase 6)

One-at-a-time sending is built (`docs/specs/2026-12-10-email-sending-design.md`).
Later:

- **Sign-in emails.** Supabase Auth sending through Resend's SMTP, with
  templates generated from `renderMailLayout` (built with sign-in).
- **`sendMail` in Studio server handlers** (with extensions §14a). The key goes
  in `cli/.env` and `semi studio` passes it through, optional, like the
  database credentials. Without it, anything that sends shows "Email isn't set
  up" and sends nothing.
- **Contact lists.** Adding people to a Resend list (for example a waitlist) so
  you can email them all from Resend's dashboard.
- **Sending to a list from the Studio**, with `subscriber`/`email_send`
  tables, only if newsletters leave the external provider.

## Readers & comments (Phase 5)

- Comment margin, "+Comment" hover UI, sponsor banner, "Got a question?",
  "all comments" list — deferred per the plan's own phase boundaries. The
  v1 post page ships without this chrome; it's layered on in Phase 5.

## Diagramming

- **JointJS for diagram rendering.** Considered as a renderer alongside
  mermaid.js in the Playwright crop pipeline — it draws to SVG, so the same
  crop-to-bounding-box approach would work. Upside: a generic graph model
  that could cover flowcharts/architecture diagrams as structured JSON
  instead of freehand SVG, which would be more reliable for Claude to
  generate and easier to keep on-style than hoping freehand SVG follows
  `diagram-style.yml`. Downside: JointJS Core is built for interactive
  editors (drag, select, link-routing UI), none of which is needed for a
  one-shot static render, and it ships no pre-built diagram types (UML/ERD/
  org-chart shapes are JointJS+, the paid tier) — each diagram type would
  need its own layout/shape logic written by hand. Not adopted now: mermaid
  covers ERDs and the Claude Design/Claude Code SVG flow covers everything
  else. Revisit only if a specific diagram type mermaid can't express comes
  up and Claude's freehand SVG keeps failing style-guide compliance.
- **Edit a saved diagram in Claude Design (to explore later).** A button on a
  saved diagram (Refine diagram) that sends it to Claude Design for hand
  editing, and a way back: pick or paste the exported file, strip the editor
  scaffold (the renderer already does this for `.dc.html`), check it with
  Preview as published, then overwrite the same file (paths are permanent; Git
  keeps the earlier version). Today the dialog only copies the prompt and style
  brief for making a new diagram there. First find out how Claude Design takes
  input, since it has no API: does it accept an uploaded or pasted HTML file,
  is there a link that opens with text filled in, and what does its export look
  like. If it can't take an existing file, the button becomes "copy the HTML and
  start a new design from it". The pasted file is untrusted HTML like any
  diagram, so it goes through the renderer's request guard and the sandboxed
  preview. Rough size: about a day once those answers are in.
- **Pan/zoom SVG diagram viewer.** Diagrams are flat PNGs today, so zooming
  into a specific table on a dense ERD means zooming the whole page. Design
  (not yet written up as a spec): scope to diagrams that have a real
  rendered `<svg>` behind them — mermaid ERDs rendered via the `#erd` host
  (7 of today's 11 diagrams) plus literal `.svg` sources via
  `renderSvgFile` — never the Design-canvas `.dc.html` artboards, which
  have no vector SVG to capture. Keep the inline PNG in the post body
  unchanged (so the newsletter-email `<img>` path is untouched); clicking an
  eligible diagram opens a pan/zoom SVG view (`svg-pan-zoom` library)
  instead of today's plain enlarged-PNG lightbox, falling back to the PNG
  lightbox if the SVG fetch fails. Needs: `render-diagram.ts` to also
  return the live-rendered/raw SVG text, a nullable `diagram.svg_url`
  column, a second Storage upload per diagram, and a `data-svg-url`
  attribute threaded onto the `<figure class="diagram">` tag so the public
  site knows which diagrams qualify. The homepage/navbar/series page work
  it was waiting on has landed, so this is ready to pick up next.

## Security follow-ups (from the 2026-12-15 Studio review)

Everything proven was fixed (see `docs/internal-notes.md`, Security notes). Left open on purpose:

- **DNS rebinding against Next's dev endpoints.** `allowedDevOrigins: []` stops other sites, but a page that rebinds its own name to 127.0.0.1 is the same origin, and Next handles `/__nextjs_launch-editor` and `/_next/*` before the Studio's middleware, so no Host check applies. It can open a file in the writer's editor and learn whether a path exists; it can't read files. Fully closing it needs a small front server that checks the Host header (and the token) and proxies to Next, started by `semi studio`.
- **The prompt goes to Claude as one command-line argument**, so a post over about 1 MB fails with a system error. Send it on stdin instead.
- **`semi import` size and address limits.** It reads a whole response before checking its size and downloads image addresses that point at the local network (`http://127.0.0.1/...`). Cap the size and refuse private addresses.
- **Mermaid is still loaded from esm.sh at render time** with no integrity check, so ER diagrams depend on that CDN. Vendor it or check a hash.

## Testing & tooling

- **DB-gated tests run against the live production Supabase.** There is no
  local Supabase/Docker, so `cli/test/*` and `web/test/*` hit the real
  database. They use disposable slugs (or snapshot/restore for the
  `site_setting` singleton), but a crash or Ctrl-C mid-run can leave test
  data behind. Move to a separate Supabase project or schema for tests.
  **Done 2026-12-15:** `test-stack/` (see its README) gives the tests a throwaway
  database, the real migrations, a storage stub, PostgREST and a made-up fixture
  publication, so the web database tests and browser specs no longer need a real
  project, and CI runs them. The CLI database tests already ran on a throwaway
  Postgres. Left: any contributor still needs PostgREST and a local Postgres to run
  them (CI does it for them), and a Docker-based one-command version would help.
- **E2E needs port 3000 free** (or a server from *this* worktree on it):
  Playwright's `reuseExistingServer` silently reuses whatever is listening,
  including a stale server from another checkout.
