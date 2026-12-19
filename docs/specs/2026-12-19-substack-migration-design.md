# Moving from Substack: the migration skill and what it needs

Status: built 2026-12-19 (branch `substack-migration`); the skill hasn't been run end to end by a writer. Dry-run counting was dropped as unnecessary.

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
- **Drafts are opt-in** (`--include-drafts`; the skill asks), decided 2026-12-19 after seeing 117 titled drafts in a real export.
- **Code first, skill on top:** the CLI does the link rewriting, the report and the export
  import, so nothing that changes the writer's text depends on an agent's judgment. The skill
  asks, runs and reads results aloud.

## Parts

### 1. Link rewriting (extends `semi import --all`)

After the whole archive is imported, a link in an imported post to another imported post
(only on the publication's own addresses, never on someone else's: the address given to the import,
plus any others the writer names with `--also-host`, for example an older `yourname.substack.com`;
the Semitechnicals export links to both its custom domain, 74 times, and its old subdomain, 9 times;
with or without query string or trailing slash) becomes the relative `/p/<slug>`. Only links whose slug was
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
- **The real format** (seen in a 2026-12-19 export of Semitechnicals; Substack doesn't document it):
  a zip with `posts.csv`, `posts/<post_id>.html` and a subscriber list at the top level (never
  opened). `posts.csv` columns: `post_id, post_date, is_published, email_sent_at, inbox_sent_at,
  type, audience, title, subtitle, podcast_url`. `post_id` is `<number>.<slug>`, so the slug is
  everything after the first dot. Dates are ISO (`2026-10-07T09:54:44.746Z`). `is_published` is
  `true`/`false`; `type` is `newsletter`, `podcast` or `video`; `audience` was `everyone` or
  `only_paid` (other values are treated as paid, and shown in the report). Each HTML file is the
  **body only** (no title, no page wrapper), with Substack's usual pieces: `captioned-image-container`
  figures, `button-wrapper` buttons, `native-video-embed` placeholders.
- The parser reads the header row by name, not by position, and says plainly what it can't find.
- **Unpublished rows are mostly junk:** 130 of 144 rows were unpublished (117 with a title, 13 with a
  tiny or empty file; the four paid rows were all untitled empty drafts, so this export has no real
  paid post to test with). Drafts are therefore **opt-in** (`--include-drafts`; the skill asks), and an
  empty draft is always skipped. Podcast and video types are listed in the report, not imported.

### 4. The `audience` field and keeping paid posts safe

- Post frontmatter gets an optional `audience`. Omitted means public. `paid` means the post is for
  paying readers.
- `semi publish` **refuses** a post that is `status: published` with `audience: paid`, with a plain
  message ("This post is marked paid-only, and Semipress can't restrict a post to paying readers
  yet. Publishing it would give it away. Change `status` back to `draft`, or remove `audience` if
  you mean to make it free."), exit code 3. `--dry-run` is unchanged (a paid post is a draft, which is already held back).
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

Done: a real export of Semitechnicals is in hand (its format is in part 3). Only `posts.csv`, the
list of file names and a few post HTML files were read to design this; the subscriber list was
never opened. The export holds no titled paid post, so the paid path is tested with a made-up
fixture row (`audience: only_paid`, titled, with a body).

**Keep the export out of Git.** It contains the subscriber list. Before building, the writer's
content folder should ignore it, and the skill tells every writer to keep the zip outside their
content folder or to add it to `.gitignore` (the content folder has a Git history, often pushed
to a GitHub copy).

## Docs to update when built

`documentation.md` (behaviour, commands, the field), `docs/internal-notes.md` (implementation,
tests), `roadmap.md`, the launch checklist, `semipress-site-prep` and the new skill, and
`.claude/skills/semipress-cli`.
