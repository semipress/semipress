# The semi command

*Every command and its options is in the [command reference](../reference/commands.md).*

`semi` is the only thing that writes to the database. It reads the content
folder and syncs it one way, from files to Supabase (database rows and Storage
images), and never writes back. Run it from the repo root (or `cli/`):

```bash
npm run --silent semi -- publish --content-dir <content-folder> --dry-run --json
```

What each part does:

- `npm run semi` runs the CLI's TypeScript source directly (no build step, so
  it can't be stale) and loads the credentials in `cli/.env`, such as
  `SUPABASE_DB_URL`. Without them the CLI stops with a `config` error. Copy
  `cli/.env.example` to start.
- `--silent` stops npm printing its own banner first, which would otherwise
  break `--json` output for scripts and agents. Optional for plain text.
- `--` tells npm that everything after it belongs to `semi`, not to npm.
  Wherever the docs or `--help` say `semi <command>`, type
  `npm run semi -- <command>`.
- `publish --content-dir <content-folder>` syncs everything in that folder:
  series, `site.yml`, posts and pages. Use an absolute path or `~/...`.
- `--dry-run` checks everything and reports what would change, but writes
  nothing. `--json` prints the result as structured data instead of text.

In help text, `<angle brackets>` mark a value you fill in and `[square
brackets]` mark something optional.

To publish for real, run the same command without `--dry-run`. Only changed
items are written (every sync is hash-gated), so re-running is safe.

| Command | What it does |
| --- | --- |
| `semi publish --content-dir <path> [--dry-run] [--json]` | Syncs the content folder to Supabase |
| `semi schema [--json]` | Prints the frontmatter fields and directives the CLI understands. No database needed |
| `semi migrate [--dry-run] [--baseline] [--contract] [--json]` | Brings the database to the schema this version expects (core and installed extensions) |
| `semi init --content-dir <path> --name <text> --byline <text> [--welcome-post] [--no-git] [--json]` | Creates a new content folder (`site.yml`, About page, `CLAUDE.md`, drafts and assets folders, a `diagrams/` folder, a commented `diagram-style.yml`, and privacy and terms templates in `drafts/legal/`) and starts a local Git history. Only works on a new or empty folder |
| `semi update [--check] [--json]` | Brings Semipress itself up to date from GitHub: `--check` only lists what's new. Updating only fast-forwards (it stops and changes nothing if you've changed Semipress's own code), installs new packages if needed, then runs `semi migrate`. Your writing, settings and keys aren't touched |
| `semi import --all <site address> --content-dir <path> [--limit <n>] [--draft] [--json]` | Brings every free post of a Substack publication in one go (paid posts, podcasts and posts already in the folder are skipped, each with its reason; one failing post doesn't stop the rest) |
| `semi check-site <address> --content-dir <path> [--json]` | Asks the live address what a visitor's browser would: posts load from this site, the Markdown version works, an unknown address goes to the previous site, the Site address matches, www and the bare domain both answer. Read-only; exit 4 if something fails |
| `semi import --export <zip or folder> <site address> --content-dir <path> [--include-drafts] [--also-host <address>] [--json]` | Second pass from Substack's export: exact dates, paid posts as drafts marked `audience: paid` (never published), drafts only with `--include-drafts`; writes `drafts/migration-report.md` |
| `semi import <url> --content-dir <path> [--slug <slug>] [--draft] [--json]` | Brings one of your own published posts (from Substack or any public page) into the content folder as Markdown, with its images stored beside it. Never changes the words |
| `semi env [--open]` | Creates `cli/.env` and `web/.env.local` from their examples (never overwrites one that exists); `--open` opens both in a plain text editor |
| `semi supabase create --name <name> --region <americas\|emea\|apac>` | Makes your Supabase project through Supabase's own API and fills in `cli/.env` and `web/.env.local`, printing no keys. You give it a Supabase access token (pasted into `cli/.env`), and it removes the token when done |
| `semi host-vars <netlify\|railway>` | Gives your hosting service the site's two public settings, read from `web/.env.local` (nothing else is sent, no value is printed) |
| `semi stop [--port <n>]` | Stops the site (port 3000) and the Studio (port 4000) running on this computer, on any system |
| `semi open <address or file>` | Opens an address in your browser, or a file in a plain text editor |
| `semi doctor [--content-dir <path>] [--json]` | Checks your setup (tools, credentials, database, migrations, extensions) and says how to fix what's wrong. Read-only |

Every command accepts `--help`.

## What to expect

With `--json`, a successful run prints one object. This is a dry run where
nothing needs publishing:

```json
{
  "ok": true,
  "command": "publish",
  "dryRun": true,
  "series": [{ "slug": "my-series", "action": "unchanged" }],
  "site": [{ "slug": "site", "action": "unchanged" }],
  "posts": [{ "slug": "my-post", "action": "unchanged" }],
  "pages": [{ "slug": "about", "action": "unchanged" }],
  "summary": { "synced": 0, "unchanged": 4, "wouldSync": 0, "removed": 0, "wouldRemove": 0 }
}
```

- `ok: true` means every file validated. Check `summary` first.
- Each item's `action` is one of:
  - `unchanged`: the content matches what is already published, so nothing happens.
  - `would-sync`: dry run only. The item is new or changed and the real run
    would write it.
  - `synced`: real run only. The item was written.
  - `would-remove` / `removed`: posts only. The post's file is gone, so the
    real run deletes it from the site (`removed`). Check these before
    publishing for real.
  - A post item may carry `previousSlug` when its slug changed; the old
    address redirects to the new one.
- In `summary`, `wouldSync` (dry run) and `synced` (real run) count what
  changes. **`0` means there is nothing to publish.** After a real run, expect
  `synced` to match what the dry run's `wouldSync` said.
- A post counts as changed when its text or any diagram it references changed.
  Changing the watermark image re-renders every diagram.
