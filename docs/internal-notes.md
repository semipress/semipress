# Internal notes

For people working on Semipress itself: how the built parts are put together, the
history behind some choices, and how to run the tests. Writers and anyone running a
publication want [`documentation.md`](../documentation.md) instead. Design specs are in
[`docs/specs/`](specs/) and deferred work is in [`roadmap.md`](../roadmap.md). Keep this file
up to date when you change how something is built.

## Status

Status as of 2026-12-08. Phases from `CLAUDE.md`'s build order: spikes (1),
content pipeline + schema (2) and the public site (3) are built. The Studio
(4) edits posts, pages, series and every `site.yml` setting including the
theme, renames and removes posts (old slugs redirect), makes diagrams from a
selection with Claude Code, publishes, commits and pushes (see
[The Studio](guide/the-studio.md)); the rich editor is still to come. Of email tooling (6), Copy for
the newsletter is built, and a Full post copy pastes cleanly into Substack's
editor (checked 2026-12-08, centred diagram captions included). Readers/comments (5) and launch (7) are not built.

## How it's built

### Content pipeline (`cli/`)

What gets published, and what is checked, is in [How Semipress works](guide/how-it-works.md#what-gets-published). Implementation notes:

- **Validation details** the user docs leave out: `ext` became a reserved slug with extensions, so an existing page whose slug is `ext` must be renamed; `creator_bio`'s old name `bio` is still accepted, but not both; `hero.subheadline`, `nav` (list of `{label, href}`) and `footer` (`copyright` string, `links` list) are optional. Problems raise a `ValidationError` even on a dry run.
- **Shared helpers** live in `cli/src/sync/shared.ts` (`sha256`, slug checks,
  `SyncAction`). The four sync modules intentionally stay separate: posts
  hash diagrams and check the series, series compare fields instead of a
  hash, and `site.yml` is a singleton row, so a shared "sync engine" would
  save about six lines and cost clarity.
- **jsonb gotcha** — the DB client runs with `prepare: false`, so a jsonb
  column must be written with `sql.json(value)` / `tx.json(value)`, never
  `JSON.stringify(...)` (that stores a JSON string scalar instead of an
  array/object). Plain text columns take plain values.

### Database (`supabase/migrations/`)

The schema is one file, `0001_initial_schema.sql`: the content tables (`series`,
`post`, `diagram`, `post_diagram`, `page`), the `site_setting` singleton
(`id = 1`, everything `site.yml` sets, including the theme CSS, the email
settings and the creator bio), `redirect` (one table for the old addresses of
posts, pages and series: old path → exactly one of `post_id`, `page_id`,
`series_id`, each a real foreign key with on delete cascade; see *Renaming and
removing*), `extension_setting` (see *Extensions*), the read-only row-level
security policies, and the `diagrams`, `site-assets` and `post-images` public Storage buckets (the last from migration 0002). Migration 0003 grants the public (`anon`) and signed-in (`authenticated`) roles read-only access to just the tables the site reads, so Semipress works whether or not the Supabase project grants API access to new tables automatically (a project can leave that, and automatic row-level security, off).
On 2026-12-11, before the first release, it replaced the first seventeen
migrations. Both the old chain and the hosted project give exactly this schema
(compared column by column, constraint by constraint and policy by policy; the
only extra on the hosted project is Supabase's own `rls_auto_enable` helper
function), so a database set up from the old files needs no change beyond a one-time
`semi migrate --baseline` (the hosted project was baselined on 2026-12-11).

From now on a schema change is a new numbered file, never edited once applied.
`semi migrate` applies them (see *`semi migrate`* below), and `semi publish`
stops with a clear message if the database is behind. A change that removes
something the deployed site still reads is done in two steps: add the new
thing first, then, once the site that uses it is deployed, drop the old one, so
the site never breaks in between (a *contract* migration, held back until you
ask for it). There is no local Supabase project for tests; run the DB-gated
tests against a throwaway local Postgres (see *Tests*), never a live
publication's database.

### Public site (`web/`)

Next.js 15 App Router, server components, ISR (`revalidate = 300`).

| Route | What it renders |
| --- | --- |
| `/` | Hero (headline, publication description, creator bio), subscribe box, divider, 20 most recent posts |
| `/p/<slug>` | Post: header, reading time, TOC + series sidebar, body (diagram lightbox, prompt copy buttons), prev/next footer |
| `/series/<slug>` | Series title, blurb, ordered "Part N" post list |
| `/<slug>` | Generic page from `pages/*.md` (e.g. `/about`); 404s if unknown |

- **Data layer** — `lib/site.ts`, `lib/posts.ts`, `lib/series.ts`,
  `lib/pages.ts` talk to Supabase with the anon key (RLS-gated reads).
  Functions called from both `generateMetadata` and the page body are
  wrapped in React `cache()` so each request issues one query.
  `lib/post-list.ts` holds the shared row-to-list-item mapping used by the
  homepage and series page.
- **Titles** — the root layout sets a title template (`%s | <site_title>`),
  and the post, series and page routes set their own titles/descriptions.
- **Post page layout** — a full-width grid (same `px-6` gutter as the
  navbar) with columns `1fr | 680px | 1fr` from `xl` up: the Contents/series
  sidebar sits flush at the left edge, in line with the navbar, and the
  article stays centred. Below `xl`, Contents is a button that opens a sheet.
- **Share button** — centred under the last paragraph, above the footer
  divider. It only copies `<origin>/p/<slug>?utm_source=share&utm_medium=copy_link&utm_campaign=<slug>`
  to the clipboard and shows "Copied!" for two seconds (no share sheet, no
  description text).
- **`<main>` landmark** lives in the root layout; the post page's content
  wrapper is an `<article>`.
- **Tokens** — the default colours and fonts are defined once in
  `app/globals.css` (`ink`, `paper`, `accent`, `muted`; Source Serif 4 +
  Inter). A publication's `theme` in `site.yml` overrides them: the root
  layout adds `site_setting.theme_css` as an unlayered `<style>` block, which
  wins over Tailwind's layered styles. No theme, no block.

### Navbar behaviour (`components/nav/`)

- Below `sm` (640px): left-aligned wordmark only; the square icon and the
  reserved right-hand slot are hidden.
- `sm` and up: three columns — icon, centred wordmark, an empty slot
  reserved for the future auth/user-settings area.
- The wordmark never scales proportionally (`max-w-none shrink-0`) —
  Tailwind's preflight sets `img { max-width: 100% }`, which is what squished
  it before. It is 32px tall below `sm` (with a `px-4` gutter, so it fits
  down to 320px wide) and 40px from `sm` up; an e2e test checks there is no
  sideways scroll at 320px and 375px.
- The logo and icon images come from `site.yml` (`images.logo`,
  `images.icon`); with no logo the navbar shows the site title as text, and
  with no icon the slot stays empty. A permanent home link comes first (label
  from `home_label`, default "Home"), then the `site.yml` nav (deduped by
  href). Full-width rules sit above and below the row; the active link gets
  `aria-current="page"` and a marker positioned on the bottom rule
  (`-bottom-2.5` in `NavLinks.tsx` must match `py-2.5` in `Navbar.tsx`).

### Footer (`components/Footer.tsx`)

Configured in `site.yml`:

```yaml
footer:
  copyright: "My Publication"   # renders as "© <current year> My Publication"
  links:
    - label: "About"
      href: "/about"
```

Both keys are optional; with neither, no footer renders. The live footer
links to About, Privacy Policy (`/privacy`) and Terms of Service (`/terms`);
those two are ordinary pages (`pages/privacy.md`, `pages/terms.md` in the
content repo) and are currently drafts. "Series" is intentionally left out of
both the nav and the footer for now (the `/series/<slug>` route still works)
— re-add it by listing it in `site.yml`. Stored in
`site_setting.footer` (jsonb) and read by the root layout. The layout is a
full-height flex column (`min-h-screen`, `<main class="flex-1">`), so the
footer sits at the bottom of short pages like the 404. The post page's own
`<footer>` (Share/prev-next/subscribe) lives inside the `<article>`, so
e2e tests target the site footer as `body > footer`.

### Subscribe box (`components/Subscribe.tsx`)

Used on the homepage and in every post's footer, bare — no container box or
heading (it replaced Substack's iframe embed). A plain HTML form: `GET
<subscribe_url>` (from `site.yml`, for example
`https://yourname.substack.com/subscribe`; the box is hidden when it is
absent) with the reader's `email`, opened in a new tab. Substack's own
subscribe page pre-fills the email (verified in its raw HTML), and the reader
finishes the signup there. Other providers work the same way if their
subscribe page accepts an `email` query parameter. This replaced two rejected
options: Substack's iframe widget (can't be restyled) and posting to
Substack's undocumented `/api/v1/free` endpoint (unsupported, a reported 403,
and browser CORS would hide failures behind a fake "Subscribed!"). No
JavaScript is involved.

### Tests

`cli`: 282 tests, some of them DB-gated (they run only with
`SUPABASE_DB_URL`; parsing, rendering, email rendering, theme, diagrams, sync
modules, renaming and removing posts, extensions). The suite runs with `--test-concurrency=1` because the DB tests share one database. Point `SUPABASE_DB_URL` at a throwaway
database, never a live publication's: the DB-gated tests write rows. A local
Postgres set up with `semi migrate` works (all of the CLI's tests pass against
one), with a stub `storage.buckets` table, which the schema's bucket insert
needs and Supabase normally provides. The migrate tests each create and drop
their own database on that server. `studio`: 153
unit tests and 19 Playwright e2e tests (a global setup visits every page
once first, so a cold dev-server compile can't time out the first test) (see
[The Studio](guide/the-studio.md)). `web`: 64 tests (helpers, data layer and extension routes). The ones that read the database, and the 25 browser specs below, run against `test-stack/`: a throwaway database with a made-up publication published into it, read through PostgREST (`npm run test:stack`, `test:stack:e2e`; see `test-stack/README.md`). Without it those tests skip, so never point them at a real project. `packages/extension-api`: 6 and `packages/example-extension`: 3 unit tests (`npm test -w @semipress/extension-api`). `web` e2e: 25 Playwright
specs (post, homepage, series, generic page, navbar, footer, subscribe forms,
active nav, titles, asset loading, Contents position, Share
behaviour/placement, no sideways scroll on phones). Playwright reuses whatever is already listening on port 3000,
so make sure that is this worktree's server or nothing.

### Decisions worth remembering

- Content and branding (title, hero, nav, creator bio, footer, description, byline
  author, home label, subscribe URL, empty-state text, logo/icon/favicon and
  the diagram watermark) live in `site.yml`, never in component code. Every
  one of the newer fields is optional and falls back to something neutral or
  hides the element, so a fork never inherits another publication's branding.
  Publication-specific plans and house rules live in the content folder's own
  `CLAUDE.md`, not in this repo's.
- `hero.subheadline` is the publication description, shown under the homepage
  headline; `creator_bio` (Markdown) follows it. Post-list subtitles are not
  fetched or rendered by the web app; they are still authored and synced, and
  re-enabled by adding the column back to `lib/post-list.ts`. The post page's
  own header subtitle is still shown.
- Raw HTML in Markdown is cleaned at build time (`cli/src/content/sanitize.ts`, 2026-12-19): `remark-rehype` (dangerous HTML on) → `rehype-raw` (parse it) → `rehype-sanitize` with the default GitHub-style allowlist, `clobber: ["name"]` (footnote ids are already prefixed by remark-rehype) and `data-src-start/end` allowed for the Studio preview. Output from Semipress's own directives (prompt, diagram, extension HTML) is trusted: `renderHtml` swaps it for a per-render random token before cleaning and restores it afterwards, so a post can't forge one. An extension's `ctx.renderChildren()` output is cleaned too (it is the author's text). What was removed is found by comparing element and attribute counts before and after, and reported through `options.warn` (sync warnings; not a failure). `HTML_VERSION` in `sync/shared.ts` is folded into post and page content hashes: bump it when Markdown-to-HTML changes so everything rebuilds. Not covered: the homepage bio is cleaned too but only rebuilds when `site.yml` changes; extension HTML itself is trusted code. Verified: the two real Semitechnicals posts render byte-for-byte as before.

### Domain cutover and `semi check-site` (2026-12-19)

`cli/src/check-site/check.ts`: `checkSite` fetches the live address with `redirect: "manual"` (so a 307 to the
old site is seen, not followed) and returns a list of ok/warn/fail checks, each with a plain fix. The Markdown
check (`/p/<slug>.md` must return a markdown content type) is what tells a Semipress site from the old platform
serving the same slugs. It uses the first sampled post that loaded, and samples at most 10 evenly. Tests use a fake
fetch. The skill `semipress-domain` sets `previous_site_url` only after Substack has released the domain: while it
holds the domain, `yourname.substack.com` redirects to it, which would loop with the site's fallback redirect.

### Substack migration (2026-12-19)

Spec: `docs/specs/2026-12-19-substack-migration-design.md`. `cli/src/import/`: `rewrite-links.ts`
(a pure rewriter that leaves code spans, fenced blocks and images alone, plus `rewriteLinksInPosts`),
`migration-report.ts` (a section per pass, upserted between `<!-- section:... -->` markers in
`drafts/migration-report.md`), `export-pass.ts` (a small CSV reader; `readExport` for a zip, using `fflate`'s
`unzipSync` with a filter so only `posts.csv` and `posts/*.html` are ever inflated and sizes are capped, or a
folder; `importExport` wraps each post body in a minimal Substack-shaped page so `extractArticle` and the
Substack adapter clean it, then `writeArticle`, split out of `importPost`). `sync/audience.ts`: `audience`
must be omitted, `everyone` or `paid`; published plus paid is a validation error before any database work.
The Studio's post list shows a "Paid" badge. The export format was read from a real export (not documented by
Substack): `posts.csv` columns `post_id` (`<number>.<slug>`), `post_date`, `is_published`, `type`, `audience`
(`everyone`, `only_paid`), `title`, `subtitle`, `podcast_url`; bodies only, in `posts/<post_id>.html`. Tests:
`rewrite-links`, `migration-report`, `export-pass`, `import-command`, `audience`, `import-all`, and the
Studio's `posts`. Not covered: a paid post that is also listed by the archive API (it is skipped there).

### The Studio: designs, tests and dev-server notes

Designs: `docs/specs/2026-12-05-studio-slice-1-design.md` (with its plan,
`docs/specs/2026-12-05-studio-slice-1-plan.md`),
`docs/specs/2026-12-06-theme-design.md` and
`docs/specs/2026-12-07-studio-slice-2-design.md` and
`docs/specs/2026-12-07-copy-for-newsletter-design.md`.

Tests: `npm test --workspace studio` (unit) and
`npm run test:e2e --workspace studio` (Playwright, with a fake publisher and a
fake `claude`, never a real database; run it through the workspace script,
since paths in its config are relative to `studio/`). It uses port 4100 and a
fixed scratch content folder, which each run wipes. Two runs at once (two
checkouts or Claude sessions) break each other: give the second run its own
port and folder, and its own checkout so Next.js's `.next` cache isn't
shared, for example `STUDIO_E2E_PORT=4217 STUDIO_E2E_DIR=/tmp/e2e-2 npm run
test:e2e --workspace studio` in a `git worktree`.

Two things about running on Next's dev server, which `semi studio` uses:

- Next keeps only the 5 most recently used routes compiled by default and
  disposes of the rest, and a request that arrives while a route recompiles
  gets a bare 404. `studio/next.config.ts` keeps every route compiled for the
  session (`onDemandEntries`).
- Each page compiles on its first visit, which can take several seconds, so
  the e2e checks wait up to 15 s (`expect.timeout` in
  `studio/playwright.config.ts`).

Editors ignore a repeat load of the same unchanged file (React runs mount
effects twice in development), so a second load can't wipe what you've typed.

### Running `semi publish` from an older checkout

If a `semi publish` run looks wrong, check you're in the right checkout. `walkContent`/`syncSite` in
`cli/src/index.ts` and `cli/src/walk-content.ts` handle it. If a
`semi publish` run shows no `site: ...` line at all even though
`site.yml` exists at `--content-dir`, you're likely running an older
checkout that predates this feature — check that
`grep -n "syncSite" cli/src/index.ts` comes back non-empty in whichever
`cli/` you're invoking.

### History

- The Studio's **Update site** button was called Publish until 2026-12-09; it was renamed because, in a post's editor, Publish read as "publish this post".
- **Prompt buttons in the Studio preview** (`studio/lib/prompt-actions.ts`): the preview frame is sandboxed without scripts, so the Copy and Run in Claude buttons under a prompt block are added from the Studio page (event handlers are the Studio's own functions, which keeps the no-script guarantee). Copy writes through the frame's clipboard, because that is the document the click happened in. The patching code ignores the buttons when it decides whether a block changed, so typing doesn't rebuild every prompt block.

### Security notes

Reviewed on 2026-12-15 by the author's session and, independently, by a fresh reviewer; every issue they proved is fixed and has a test that fails without the fix.

- **Diagrams are untrusted HTML.** They come from Claude (which reads post text that may carry instructions) or from a content folder someone else wrote. While one renders, `cli/src/diagrams/request-guard.ts` lets the page load only its own folder (by real path, so a symlink can't lead out), `data:`/`blob:`/`about:` and https from a short list of hosts (Google Fonts, esm.sh, jsDelivr, cdnjs, unpkg); every WebSocket is closed; and rendering stops after 60 seconds (`RENDER_TIMEOUT_MS`), because a script that never ends would otherwise hold the publish lock until the Studio restarted. It is a list of hosts, not "any public address", because a redirect or a public name that points at this computer is never looked at again after the first request. Without the guard a diagram could frame `cli/.env` into the PNG that publishing uploads to a public bucket. Mermaid for ERD pages is pinned to an exact version on esm.sh.
- **Real paths, not path text.** A symlink in a content folder (Git keeps them) can lead anywhere. `cli/src/content/real-path.ts` (`realInside`, `realInsideOrNew`) is used for site images, theme fonts, post diagrams, post images, the Studio's asset and diagram routes and an extension's folder. Extension folders may not start with a dot (a panel that could write `.git/config` could make Git run a program).
- **"No tools" for Claude takes three flags.** `--tools ""` removes the built-in tools; `--strict-mcp-config` with an empty config stops the writer's own MCP servers and connected services (Drive, Gmail...) being offered to the model; `--safe-mode` (when the installed Claude Code has it) also turns off their hooks, plugins, skills and `CLAUDE.md` for the call. `studio/test/fixtures/fake-claude.mjs` checks all three.
- **Child processes** (git, claude) get the Studio's environment without the database address, service key, mail and extension secrets (`studio/lib/child-env.ts`), and git runs with `core.fsmonitor=false`.
- **Studio access** is the token cookie (SameSite=Strict), a Host check against 127.0.0.1/localhost, and an Origin check on writes. Every response also carries `frame-ancestors 'self'`, `X-Frame-Options`, `nosniff` and a same-origin referrer policy, and `allowedDevOrigins: []` makes Next refuse requests to its own dev endpoints from other sites (`studio/next.config.ts`).
- **Known and open** (see `roadmap.md`, Security follow-ups): a DNS-rebinding page can still reach Next's dev endpoints; the prompt for Claude is one command-line argument, so a post over about 1 MB fails; `semi import` fetches image addresses on the local network.

### Packaging `@semipress/extension-api` (2026-12-22)

In the repo the package points at its TypeScript source (`exports` is `./src/index.ts`), because every tool here (tsx, Next with `transpilePackages`) runs source. npm needs built JavaScript plus `.d.ts`, so `prepack` runs `scripts/pack-swap.mjs prepare` (build with `tsconfig.build.json`, then rewrite `exports`/`main`/`types` to `dist` and drop `scripts`/`devDependencies`) and `postpack` restores the file; the repo never changes. `test/package.test.ts` packs it, unpacks the tarball as if installed, and checks the file list, the manifest, plain Node import, and TypeScript acceptance and rejection (it uses Node plus `typescript/bin/tsc` so it also runs on Windows). It caught a wrong example in the README (a directive needs `kind` and `email`). Not yet published: see the launch checklist.

### Starting npm on Windows (2026-12-22)

`execFile("npm", ...)` fails on Windows (npm is `npm.cmd`, and Node won't start a `.cmd` without a shell; a shell would run a package name as a command). `cli/src/local/npm-command.ts` returns `node <npm-cli.js> <args>` there (from `npm_execpath`, else beside `node.exe`) and plain `npm` elsewhere; `semi update` (`npm ci`, migrate) and `semi extension add/remove` use it. Found by reading, not by running on Windows. Other child processes are `git`, `gh`, `claude` (native `.exe`) or already handled (`host-vars` quotes through a shell, `open`, `stop`).

### The redirects list (2026-12-22)

`redirects` in `site.yml` is validated by `cli/src/sync/redirect-rules.ts` (`parseRedirects`, run on every `syncSite` including dry runs), stored as jsonb in `site_setting.redirects` (migration `0004_site_redirects.sql`, additive, covered by the existing read grant) and matched at request time by `web/lib/redirect-rules.ts` (`matchRedirect`). The two files state the same rules (`:name` is one segment, trailing `*` is `:splat`, first match wins, trailing slash ignored, encoding kept) but are separate code, so change both together; each has its own tests. `fallbackToPreviousSite` (web/lib/fallback-redirect.ts) tries the list first (`permanentRedirect`), then `previous_site_url` (temporary). It runs only from the routes that found nothing (`[...path]`, `p/[slug]`, `series/[slug]`), so real content wins. Placeholders are `:` plus a letter or underscore, so a port number in a target (`:8080`) is left alone. DB test: `sync-site.test.ts` stores and reads the list (run against a throwaway Postgres with all 407 CLI tests passing). The site's side (`getSiteSettings` reading the column) is covered by typecheck only: the web tests that need PostgREST weren't run for this change.

### The site (`site/`, 2026-12-23)

semipress.ink: an Astro 7 + Starlight project, landing page at `/`, How it works at `/how-it-works/` (both rebuilt 2026-12-29, see below) and docs at `/docs`. Deliberately **not** in the root `workspaces`, with its own `package-lock.json`, so a writer's `npm ci` never installs Astro, and its Node requirement (22.23.4+) doesn't touch the setup's 22.9 minimum. Docs pages are generated from the repo's `docs/*.md` by `site/scripts/sync-docs.mjs` (`convert.mjs` adds frontmatter with `slug: docs/<name>`, drops the file's H1, rewrites links between pages to `/docs/<name>/` and other repo files to GitHub; code is left alone; tested in `site/test`). Output goes to `src/content/docs/docs/generated/` (gitignored). Styling reuses the Studio's palette and the serif-for-headings convention. All pages carry `noindex` until launch. CI job `site` runs `npm ci`, the tests and the build. Built output checked by hand: five pages, no broken internal links, search index built by Pagefind.

**Slice 2 (2026-12-23): the guide.** The old `documentation.md` (1,507 lines) is now `docs/guide/*.md`, 13 pages, listed in `site/scripts/convert.mjs` (`PAGES`) and the sidebar in `site/astro.config.mjs`; `documentation.md` is only the map. Page links are relative paths (`site-settings-and-theme.md#theme`, `../getting-started.md`), which read right on GitHub, and the site converter resolves them against each page's folder (pages on the site, anything else to GitHub). `npm run check-links` (CI, after the build) checks every internal link and `#heading` on the built pages. When you add or change a feature, update the matching page in `docs/guide/`; to add a page, create it and add it to `PAGES` and the sidebar.

**Slice 3 (2026-12-23): generated reference.** `cli/src/docs/reference.ts` builds four pages in `docs/reference/` from `getSchema()` (the same data as `semi schema`), each command's real `--help` (it runs `semi <command> --help`, so adding a command means adding it to `COMMANDS` there), and the TypeScript AST of `packages/extension-api/src/index.ts` (exported names, their leading `/** */` comments, signatures without bodies, grouped by the `// ---------- Section ----------` markers). `npm run docs:reference` rewrites them; `cli/test/docs-reference.test.ts` (part of the normal CLI tests, so also CI) fails when the committed files are stale, so a change to a field description, a help text or an exported type needs that command run and the result committed. Table cells escape `|` and write `<`/`>` outside code as entities (a note mentioning `<title>` would otherwise become an HTML tag on the site). Not generated yet: the `semi schema` output of extensions' own directives and settings.

**The landing page and Setup (2026-12-29; Setup was first called How it works).** Built from the artboards on the Design canvas. Both use `site/src/layouts/Marketing.astro` (which holds their `noindex`) and `site/src/styles/marketing.css`; the setup guide is `components/SetupDialog.astro`, and without JavaScript its buttons go to `/docs/getting-started/`. The old way of working is drawn grey and dashed, the new way solid and bright. Motion is CSS only, off for anyone who asks for reduced motion, and tied to scrolling only where the browser supports it; the pages are complete without it. CSS minifying is off in `astro.config.mjs` because it folds `animation-timeline` into the `animation` shorthand, which browsers ignore; `npm run check-links` fails if that happens again. The Create section's picture is drawn in HTML (`components/MakeDiagram.astro`), not a screenshot. "Your first session" on the How it works artboard is hidden there and left out of the page. The line that Substack has no official way to publish through an API was checked against its API terms (updated 8 January 2026), which cover reading public data only; check it again before launch.

### Branch rules

`main` has a GitHub ruleset, "Protect main" (repository settings, Rules). It blocks force-pushes and deleting the branch, and nothing else, so a commit made in GitHub's web editor can go straight to `main`. It used to also require pull requests with passing CI (`test`, and `dco` for pull requests) and the code owner's approval for paths in `.github/CODEOWNERS`; those rules were taken out on 2026-12-30 because the web editor then put every edit on a side branch. Only the maintainer has write access, and a stranger's pull request from a fork can still not be merged without them, so nothing is exposed. **Put the rules back (add "Require a pull request before merging" and "Require status checks to pass", with `test` and `dco`) before giving anyone else write access.** CODEOWNERS still asks for the owner's review on pull requests.

