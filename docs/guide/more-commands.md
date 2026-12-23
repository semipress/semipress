# migrate, update, import and doctor

Four commands you'll meet in setup and upkeep. Claude Code usually runs them for you. This page explains what each one does and what it won't do.

## `semi migrate`: set up or update your database

`semi migrate` brings your database to the shape this version of Semipress expects. It creates the tables on first setup, and adds anything new after you update Semipress. It uses the same database settings as `semi publish` and needs no content folder.

- **Running it.** `semi migrate` applies whatever is waiting: Semipress's own changes first, then those of each extension you've installed. Each change runs on its own, so if one fails, that one is undone, the run stops and names the file and the database's message, and the ones before it stay applied. There is no "undo" for a change that succeeded: a fix is a new change.
- **Checking first.** `semi migrate --dry-run` lists what would be applied and writes nothing.
- **It remembers what it did,** in a table in your database that the public key can't read. It warns, without stopping, if a file it applied has since been edited or is missing, or if a new file is numbered lower than one already applied. Two runs at once are safe.
- **Publishing checks too.** If your database is behind, `semi publish` stops with the missing changes named and "Run `npm run semi -- migrate`, then publish again". The Studio's Update site says the same.

**Special cases**

- **A database set up by hand** (from the old files, before this command existed) isn't tracked yet. `semi migrate` stops and says so. Run `semi migrate --baseline` once: it records Semipress's own changes as already applied, without running them. (`--through 0003` marks only changes up to number 0003, and `--dry-run` shows the list first.) It refuses a database with no Semipress tables, and one that is already tracked. If you also applied an installed extension's changes by hand, mark them afterwards with `semi migrate --baseline --extension <id>`, once for each extension.
- **Held-back changes.** A change whose first line is `-- semipress: contract` removes something your live site may still read. On a database already in use, `semi migrate` stops before it and lists it as waiting. Once the site that no longer needs it is deployed, run `semi migrate --contract`. A brand-new database holds nothing back.

For developers: a migration file that contains its own `begin`/`commit`/`rollback`, or `create index concurrently`, is refused, because each file already runs in its own transaction. With `--json` it prints `{ ok, command: "migrate", mode, dryRun, tracked, applied, pending, heldBack, warnings }`. Exit codes: 0 success, 2 usage, 4 config (missing database address, a badly named file, an untracked database), 5 a database error, including a migration whose SQL failed.

## `semi update`: get a new version of Semipress

`semi update --check` looks on GitHub and lists what's new (and the latest release, once there are tagged releases). `semi update` applies it: it brings in the new files, installs new packages only if the package list changed, then runs `semi migrate`. **Your writing, settings and keys are never touched,** and nothing updates unless you ask.

It refuses, and changes nothing, in two cases: if you've edited Semipress's own files, or if you have commits of your own in the Semipress folder, so a plain update isn't possible. The message tells you to ask Claude for help, and to keep customisations in your content folder or in an extension, which updates never touch. Held-back migrations stay held back, as always.

To hear about releases, watch the repository on GitHub (Watch, Custom, Releases) or follow `github.com/semipress/semipress/releases.atom` in any feed reader.

**Customising without blocking updates.** Build your change as an extension, in a repository of your own, and install it with `semi extension add`. Leave the downloaded `semipress/` folder as it is. If you really need to change Semipress's own code, make a fork on GitHub and work there, taking updates by merging from the original. Edits made straight into the downloaded folder will make `semi update` stop.

## `semi import`: bring posts over

`semi import <link> --content-dir <folder>` turns a public post into `posts/<address>/post.md`. It's for your own writing. It's also the first step of moving from another platform, and it shows a writer who doesn't write Markdown that they don't have to: the Studio is optional.

- **Any public link works.** The page is read the way a visitor would read it (including pages that only show their text after scripts run). The title, date, description and cover come from the page's own information.
- **Platform support.** Substack is understood best: its subtitle, its address from `/p/<address>`, the original picture files rather than shrunken copies, and picture captions kept as an italic line under the picture. Other platforms are read generically and may need tidying.
- **Formatting is converted, your words never are.** Headings, bold, italics, links, lists, quotes, code and tables become Markdown.
- **What doesn't come across is listed:** buttons, subscribe forms and embedded players. The command prints each one so you know.
- **Pictures** (PNG, JPG, GIF, WebP or AVIF, up to 10 MB) are downloaded into `posts/<address>/images/` and the Markdown points at them, so publishing uploads them (see [What gets published](how-it-works.md#what-gets-published)). A picture that can't be downloaded or is another type keeps its original address and is reported.
- **The date** goes in `publish_at`, so the site shows the original date. The post is published unless you add `--draft`.
- **It refuses,** and writes nothing, for a paid-only post, a page with no article in it, a page that blocks automated reading, and a post whose folder already exists (use `--slug` to pick another address).
- **A video uploaded straight to Substack** can't come across yet. It's reported, with the post's address (where the video stays), and left out.
- **`--all`** brings over a Substack publication's whole public archive: it imports each free newsletter post the same way as a single post, waits a moment between posts, and prints one summary of what was imported, skipped and failed, with reasons. Other platforms import one post at a time.
- **Links between your posts.** After `--all`, a link from one imported post to another post on your own publication's address (the one you gave, plus any `--also-host <address>`, such as an old `yourname.substack.com`) becomes `/p/<address>`. Only the address inside the link changes. Links to posts that weren't imported stay as they were, and are listed.
- **`--export <zip or folder> <address>`** is a second pass, from Substack's own export (Substack: Settings, Exports). It reads only the post list and the post text. **It never opens the subscriber list in the zip.** Keep the zip out of your content folder, which has a Git history. Posts you already have only get a missing date or subtitle filled in. Posts for paid subscribers come over as drafts marked `audience: paid` and are never published. Substack drafts come over only with `--include-drafts`. Podcasts and videos are listed, not imported. The export doesn't carry post descriptions, so those come from the public-archive pass.
- **`drafts/migration-report.md`** is written by both passes (a section each, replaced on a re-run; the `drafts/` folder is never published). It holds the counts, what was skipped or failed and why, what was left out of each post, pictures that couldn't be saved, links still pointing at the old address, and the paid posts held as drafts.

Afterwards, run `semi publish --dry-run`, and read a post or two. See [Moving from Substack](../moving-from-substack.md) for the whole path.

## `semi doctor`: is my setup working?

`semi doctor` answers "is my setup working, and if not, what do I do?". It only reads: it never changes anything, and it never prints a secret (settings show by name, and the database by its host). Each check shows ✓ (fine), ! (a warning), ✗ (a failure) or - (skipped), and every warning and failure comes with what to do.

| Check | It fails or warns when |
| --- | --- |
| Node.js | It's older than 22.9 (fails). |
| Git | It isn't installed (warns: the Studio needs it to commit and push). |
| Chromium | Playwright's Chromium isn't installed (warns: diagrams are drawn with it; fix with `npx playwright install chromium`). |
| Claude Code | There's no `claude` command (warns: the Studio's Suggest metadata and Make diagram use it). |
| Credentials | A database setting is missing, still the example value, or the wrong shape (fails). |
| Site credentials | `web/.env.local` or its two public settings are missing (warns: only needed to run the site on this computer; on a host they're host settings). |
| Database | It can't connect (fails), with the reason: wrong password, host not found (with the hint to use Supabase's "Session pooler" address), unreachable (is the project paused?), or wrong database name. |
| Supabase API | The project address is unreachable or the secret key is rejected (fails). |
| Migrations | There are no Semipress tables yet (fails: run `semi migrate`); the database was set up by hand and isn't tracked (warns: `semi migrate --baseline`); it's behind (fails: `semi migrate`); held-back changes are waiting (warns: `semi migrate --contract` once the new site is deployed); or applied files changed or are missing (warns). |
| Extensions | The generated extension files don't match `extensions.json` (fails: `semi extension regenerate`). |
| Content folder | Only with `--content-dir`: it isn't a folder, `site.yml` is missing or invalid, or an extension entry isn't installed (fails). |

`npm run semi` needs Node.js 22.9 or newer to start at all, so on an older Node it stops with `bad option: --env-file-if-exists` before doctor can run; the Node.js check is for when it can run. If the credentials fail, the database, API and migrations checks are skipped instead of piling on follow-on errors. Exit code 0 means nothing failed (warnings are optional things); 4 means at least one check failed. With `--json` it prints `{ ok, command: "doctor", checks: [{ id, title, status, detail, fix? }], summary: { ok, warn, fail, skip } }`.
