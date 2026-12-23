# The semi command

*Every command and its options is in the [command reference](../reference/commands.md).*

`semi` is the program that copies your writing to your database. It reads your content folder and copies it, one way, to your Supabase database (the text) and storage (the pictures). It never writes back to your files, and it is the only thing that writes to your database. Most of the time Claude Code runs it for you, and the Studio's **Update site** button runs the same thing. This page is for when you want to know what it's doing, or to run it yourself.

## Running it

From your `semipress` folder:

```bash
npm run semi -- publish --content-dir ~/my-publication --dry-run
```

What each part means:

- `npm run semi` runs Semipress's command-line program and loads your database settings from `cli/.env`. Without them it stops with a message saying what's missing. (`cli/.env.example` shows what goes in it.)
- `--` tells npm that everything after it belongs to `semi`. Wherever the docs or a `--help` say `semi <command>`, type `npm run semi -- <command>`.
- `publish --content-dir <folder>` copies everything in that folder: series, site settings, posts and pages. Use the full path or one starting `~/`.
- `--dry-run` checks everything and reports what *would* change, but sends nothing. Always a safe thing to try first.

To publish for real, run the same command without `--dry-run`. Only what changed is sent, so running it again is safe.

In help text, `<angle brackets>` mark a value you fill in and `[square brackets]` mark something optional. **Every command accepts `--help`.**

## The commands

| Command | What it does |
| --- | --- |
| `semi publish` | Copies your content folder to your database and storage. This is what **Update site** does. |
| `semi schema` | Lists every field Semipress understands in a post, page, series or site settings. Needs no database. |
| `semi init` | Creates a new content folder, with a starter About page, a notes file for Claude, drafts and assets folders, a diagram style file, privacy and terms templates, and its own Git history. Only works on a new or empty folder. |
| `semi migrate` | Brings your database up to the version Semipress expects. See [migrate, update, import and doctor](more-commands.md). |
| `semi update` | Brings Semipress itself up to date from GitHub, without touching your writing, settings or keys. |
| `semi import` | Brings posts over from Substack or any public page. Never changes the words. |
| `semi check-site` | Asks your live address what a visitor would see, to confirm your own site is the one answering. Read-only. |
| `semi doctor` | Checks your setup and says how to fix what's wrong. Read-only. |
| `semi env` | Creates your two settings files from their examples, ready to fill in. It never overwrites one that already exists. `--open` opens them for you. |
| `semi supabase create` | Makes your Supabase project through Supabase's own service and fills in your settings files, printing no keys. You give it a Supabase access token, pasted into `cli/.env`, and it removes the token when it's done. |
| `semi host-vars` | Gives your hosting service (Netlify or Railway) the site's two public settings. Nothing else is sent, and no value is printed. |
| `semi studio` | Starts the Studio. |
| `semi stop` | Stops the site (port 3000) and the Studio (port 4000) running on this computer. |
| `semi open` | Opens an address in your browser, or a file in a plain text editor. |
| `semi extension` | Installs, removes and lists extensions. |

## What the output means

A dry run prints one line for each item that would change, then a summary:

```text
site: site (would sync)
post: hello-world (would sync)

Dry run: 2 item(s) would sync, 0 unchanged. Nothing was written.
```

Each item is marked one of:

- **unchanged**: it matches what's already published, so nothing happens.
- **would sync** (dry run) or **synced** (real run): it's new or changed.
- **would remove** or **removed**: for posts only. The post's file is gone, so the real run deletes it from the site. Check these before publishing for real.

A post's entry can also say it was **renamed from** an old address, which will redirect to the new one. In the summary, the count of items that would sync (or did) is what matters: **0 means there is nothing to publish.** After a real run, it should match what the dry run said.

A post counts as changed when its text, or any diagram it uses, changed. Changing your watermark redraws every diagram.

## For developers and agents

Every command supports `--json`, which prints one machine-readable object instead of text, and failures exit with a distinct code per kind of problem (bad input, invalid content, missing config, network error, conflict). Add `--silent` to npm (`npm run --silent semi -- ...`) so npm's own banner doesn't break the JSON. A dry run's JSON looks like this:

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

`ok: true` means every file validated. Each item's `action` is `unchanged`, `would-sync`, `synced`, `would-remove` or `removed`. The agent skill [`semipress-cli`](../../.claude/skills/semipress-cli/SKILL.md) holds the full command reference, JSON shapes and exit codes.
