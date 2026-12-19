# Moving from Substack: the migration skill and what it needs

Status: design, approved by Arpit in conversation on 2026-12-19; not built.

## What this is for

A writer on Substack who wants their archive on their own Semipress site, keeping slugs,
dates and links, with a plain list of anything that didn't come across. Today
`semi import --all <address>` already brings over every **free** post from a public archive
(Markdown, images, same slugs) and the site-prep skill runs it. What's missing is: links
between posts still point at Substack, paid posts and drafts can't be reached, exact dates
and subtitles aren't carried, and there is no single account of what was left out.

Decided in conversation (2026-12-19):

- **Input:** the public archive first; the Substack export is an optional second pass.
- **Paid posts:** imported from the export as **drafts, never published**, marked `audience: paid`
  (option 1 of three: a frontmatter field, over a topic tag or a separate folder).
- **Code first, skill on top:** the CLI does the link rewriting, the report and the export
  import, so nothing that changes the writer's text depends on an agent's judgment. The skill
  asks, runs and reads results aloud.

## Parts

### 1. Link rewriting (extends `semi import --all`)

After the whole archive is imported, a link in an imported post to another imported post
(`<name>.substack.com/p/<slug>` or the publication's custom domain `/p/<slug>`, with or without
query string or trailing slash) becomes the relative `/p/<slug>`. Only links whose slug was
imported are rewritten; everything else (paid or skipped posts, other sites, `/archive`) is left
exactly as it was. Only the link address changes, never link text or any other words. The run
reports how many links were rewritten and which were left pointing at Substack.

### 2. The migration report

`semi import --all` and `semi import --export` both write `drafts/migration-report.md` in the
content folder (never synced; rewritten each run, with the date). It holds counts (found,
imported, skipped, failed, held as drafts), each skipped or failed post with its reason, what
came across only partly (buttons, subscribe forms, embeds, uploaded videos: the post and where),
links left pointing at Substack, and a "Paid posts held as drafts" section. The skill reads this
file to the writer rather than writing its own summary.

### 3. The export pass (new `semi import --export <zip or folder>`)

Reads `posts.csv` and the post HTML from a Substack export. It never opens the subscribers file
and the skill tells the writer to take that list to their newsletter provider.

- A post already in the content folder (matched by slug) gets its real publish date and
  subtitle only; the body is never replaced.
- A post not yet in the folder is created through the same converter as a public import.
- Paid posts (`audience` other than `everyone`; the original value is kept in the report) and
  Substack drafts come in as `status: draft`. Paid ones also get `audience: paid`.
- The exact column names, file naming inside the zip, and `audience` values are **not confirmed**:
  no official description exists. The parser reads the header row rather than fixed positions,
  reports a clear error naming what it didn't find, and is built and tested against a real export
  before release (see "Before building").

### 4. The `audience` field and keeping paid posts safe

- Post frontmatter gets an optional `audience`. Omitted means public. `paid` means the post is for
  paying readers.
- `semi publish` **refuses** a post that is `status: published` with `audience: paid`, with a plain
  message ("This post is marked paid-only, and Semipress can't restrict a post to paying readers
  yet. Publishing it would give it away. Change `status` back to `draft`, or remove `audience` if
  you mean to make it free."), exit code 3. `--dry-run` counts paid posts held back as drafts.
- `semi schema` lists the field as checked at publish and not saved to the site yet.
- The Studio's post list shows a small "Paid" tag beside the title, in any group, so a paid draft
  stands apart from other drafts. The editor's metadata form can set or clear the field.
- A real paywall is not built here; `audience` is the field the later Stripe extension would use.

### 5. The skill (`semipress-migrate`)

Order: ask for the Substack address; import three posts, then all; show the report; offer the
export for paid posts and exact dates, saying plainly that paid posts become drafts and are
never published; `semi publish --dry-run`; point to site-prep (policies, About, look) and deploy.
Site-prep's step 1 becomes a pointer to this skill. The usual rules hold: plain words, one step
at a time, no secrets in chat, never read `.env` files, never write or rewrite the author's words.

## Not in this piece

Comments, subscriber lists, podcasts, reader accounts, a real paywall, uploaded Substack videos
(a staged plan is in `roadmap.md`), other platforms' export formats, and the domain and
redirect cutover (its own skill next).

## Testing

Unit tests: the link rewriter (all address forms, left-alone cases, text untouched), the report
writer, the export parser against a fixture zip, the `audience` publish refusal, and the Studio
tag. The fixture is made up from the real export's layout once there is one.

## Before building

Substack's export format isn't documented, so build the parser against a real export of
Semitechnicals (Settings, Exports). Only `posts.csv` and the post HTML are read; the subscribers
file stays unopened. Until it exists, the link rewriting, the report, the `audience` field and the
public-archive path can be built first.

## Docs to update when built

`documentation.md` (behaviour, commands, the field), `docs/internal-notes.md` (implementation,
tests), `roadmap.md`, the launch checklist, `semipress-site-prep` and the new skill, and
`.claude/skills/semipress-cli`.
