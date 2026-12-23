# migrate, update, import and doctor

## `semi migrate`

`semi migrate` brings the database to the schema this version of Semipress
expects. It applies, in order, every migration the database hasn't run yet:
Semipress's own (`supabase/migrations/`), then each installed extension's. It
uses `SUPABASE_DB_URL` like `semi publish` and needs no content folder.

- `semi migrate` applies what is pending. Each migration runs in its own
  transaction, so a failing one is rolled back and the run stops there, naming
  the file and the database's message; the ones before it stay applied. There
  are no down migrations: a fix is a new migration.
- `semi migrate --dry-run` lists what would be applied and writes nothing.
- It remembers what it applied in a `semipress_migration` table (row-level
  security on, no policies, so the public key can't read it), with a checksum
  per file. It warns, without stopping, when an applied file was changed, when
  an applied file is missing, or when a new file is numbered lower than one
  already applied. Two runs at once are safe.
- **A database set up by hand** (from the old migration files, before this
  command existed) isn't tracked yet. `semi migrate` stops and says so;
  run `semi migrate --baseline` once. It records Semipress's own migrations as
  applied without running them (`--through 0003` marks only those up to 0003;
  `--dry-run` shows the list first). It refuses a database with no Semipress
  tables and one that is already tracked. If you also applied an installed
  extension's migrations by hand, mark them afterwards with
  `semi migrate --baseline --extension <id>` (once Semipress's own are
  tracked), and say `--extension` again for each extension. Writing
  `create ... if not exists` in an extension's migrations avoids the problem.
- **Contract migrations.** A migration whose first line is
  `-- semipress: contract` removes something the deployed site may still read.
  On a database already in use, `semi migrate` stops before it and lists it as
  waiting; once the site that no longer needs it is deployed, run
  `semi migrate --contract`. A brand-new database holds nothing back.
- **`semi publish` checks too.** Against a tracked database that is behind it
  stops (exit code 4) with the migrations named and "Run `npm run semi --
  migrate`, then publish again" (the Studio's Update site shows the same). A
  database with no Semipress tables says so. A database that isn't tracked
  yet publishes as before, with a warning to baseline it.
- A migration file that has its own `begin`/`commit`/`rollback`, or that uses
  `create index concurrently`, is refused: each file already runs in its own
  transaction. A first run that fails partway counts as a database in use.
- `--json` prints `{ ok, command: "migrate", mode, dryRun, tracked, applied,
  pending, heldBack, warnings }`. Exit codes: 0 success, 2 usage, 4 config
  (missing `SUPABASE_DB_URL`, a badly named file, an untracked database), 5 a
  database error, including a migration whose SQL failed.

## `semi update`

Writers get new Semipress features by updating their copy. `semi update --check`
fetches from GitHub and lists what's new (and the latest release, once there are
tagged releases); `semi update` applies it: `git merge --ff-only`, `npm ci` only if
`package.json` or `package-lock.json` changed, then `semi migrate`. It refuses, and
changes nothing, if Semipress's own files have edits in them or if the writer has
commits of their own (a fast-forward isn't possible); in both cases the message
says to ask Claude for help and to keep customizations in the content folder or an
extension, which updates never touch. Updates are applied when the writer asks:
nothing updates by itself. Contract migrations are still held back by
`semi migrate`, as always. To hear about releases, watch the repo on GitHub
(Watch, Custom, Releases) or follow `github.com/semipress/semipress/releases.atom`
in any feed reader.

**Customizing without blocking updates.** To customize Semipress without getting in the way of updates, build your change as an extension in a separate repository of your own (installed with `semi extension add`) and leave the downloaded `semipress/` folder as it is; if you need to change Semipress's own code, make a fork of it on GitHub and work there, taking updates by merging from the original, because edits made straight in the downloaded folder will make `semi update` stop.

## `semi import`

`semi import <url> --content-dir <path>` turns a public post into
`posts/<slug>/post.md`. It is for a writer's own writing: it shows a writer who
isn't comfortable with Markdown that they don't have to write in the Studio, and
it is the first step of moving from another platform.

- **Any public link works.** The page is fetched like a visitor would (a real
  headless browser is used when the page only shows its text once JavaScript has
  run). A reader-view style extraction finds the article; the title, date,
  description and cover come from the page's own metadata (JSON-LD, Open Graph).
- **Platform adapters** improve on that where a platform's pages are known.
  Substack is first (`cli/src/import/adapters/substack.ts`): the subtitle, the
  slug from `/p/<slug>`, the original image files rather than resized copies, and
  captions kept as an italic line under the image. Adding another platform is one
  file implementing the `Adapter` type.
- **Formatting is converted, words never are.** Headings, bold, italics, links,
  lists, quotes, code and tables become Markdown. A heading's own bold is
  dropped and spaces inside bold or italics move outside it.
- **What doesn't come across is listed:** buttons, subscribe forms and embedded
  players. The command prints each one so the writer knows.
- **Images** (PNG, JPG, GIF, WebP, AVIF, up to 10 MB) are downloaded into
  `posts/<slug>/images/` and the Markdown points at them, so publishing uploads
  them (see [Post images](how-it-works.md#what-gets-published)). An image that can't be downloaded or is another type
  keeps its original address and is reported.
- **The date** goes in `publish_at`, so the site shows the original date. The
  post is published unless `--draft`.
- **It refuses** a paid-only post, a page with no article in it, a page that
  blocks automated reading, and a post whose folder already exists (use
  `--slug`). In each case nothing is written.
- **A video uploaded straight to Substack** can't come across yet: it's reported
  (with the post's address, where it stays) and left out. See *Importing posts*
  in `roadmap.md`.
- **`--all`** reads the publication's list of posts from Substack's
  `/api/v1/archive` (25 per request, following its cursor), imports each free
  newsletter post through the same code as a single post, waits a moment between
  posts, and prints one summary: imported, skipped (with why) and failed (with
  why). Other platforms: one post at a time.
- **Links between your posts.** After `--all`, a link from one imported post to another post on the
  publication's own address (the one you gave, plus any `--also-host <address>`, such as an old
  `yourname.substack.com`) becomes `/p/<slug>`. Only the link address changes. Links to posts that
  weren't imported stay as they were and are listed.
- **`--export <zip or folder> <address>`** is the second pass, from Substack's own export
  (Settings, Exports). It reads only `posts.csv` and the post HTML; the subscriber list in the zip
  is never opened (keep the zip out of your content folder, which has a Git history). Posts you
  already have only get a missing date or subtitle filled in. Posts for paid subscribers come over
  as drafts marked `audience: paid` and are never published. Substack drafts come over only with
  `--include-drafts`. Podcasts and videos are listed, not imported. The export doesn't carry post
  descriptions, so those come from the public-archive pass.
- **`drafts/migration-report.md`** is written by both passes (a section each, replaced on a re-run;
  `drafts/` isn't published): counts, what was skipped or failed and why, what was left out of each
  post, pictures that couldn't be saved, links left pointing at the old address, and the paid posts
  held as drafts.
- Run `semi publish --dry-run` afterwards and read the post once.

## `semi doctor`

`semi doctor` answers "is my setup working, and if not, what do I do?". It only
reads: it never changes anything, and it never prints a secret (variables show
by name, the database by its host). Each check shows `✓` (fine), `!` (a
warning), `✗` (a failure) or `-` (skipped), and every `!` and `✗` comes with
the thing to do.

| Check | Fails or warns when |
| --- | --- |
| Node.js | Older than 22.9 (fails) |
| Git | Not installed (warns: the Studio needs it to commit and push) |
| Chromium | Playwright's Chromium isn't installed (warns: diagrams are rendered with it; `npx playwright install chromium`) |
| Claude Code | No `claude` command (warns: the Studio's Suggest metadata and Make diagram use it) |
| Credentials | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_DB_URL` is missing, still the example value, or the wrong shape (fails) |
| Site credentials | `web/.env.local` or its two `NEXT_PUBLIC_SUPABASE_` variables are missing (warns: only needed to run the site on this computer; on a host they are host settings) |
| Database | It can't connect (fails), explained: wrong password, host not found (with the IPv6 hint for `db.….supabase.co` and the "Session pooler" fix), unreachable (is the project paused?), wrong database name |
| Supabase API | `SUPABASE_URL` is unreachable or the service role key is rejected (fails) |
| Migrations | No Semipress tables (fails: `semi migrate`), set up by hand and not tracked (warns: `semi migrate --baseline`), behind (fails: `semi migrate`), contract migrations waiting (warns: `semi migrate --contract` once the new site is deployed), changed or missing files (warns) |
| Extensions | The generated files don't match `extensions.json` (fails: `semi extension regenerate`) |
| Content folder | Only with `--content-dir`: not a folder, no or invalid `site.yml`, an extension entry that isn't installed (fails) |

`npm run semi` needs Node.js 22.9 or newer to start at all, so on an older Node
it stops with `bad option: --env-file-if-exists` before doctor can run; the
Node.js check is for the case where it can run. Every warning and failure comes
with what to do, including a check that couldn't run.

If the credentials fail, the database, API and migrations checks are skipped
instead of piling on follow-on errors. Exit code 0 means nothing failed
(warnings are optional things); 4 means at least one check failed. With
`--json` it prints `{ ok, command: "doctor", checks: [{ id, title, status,
detail, fix? }], summary: { ok, warn, fail, skip } }`, where `ok` is true when
nothing failed.
