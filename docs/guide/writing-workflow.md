# From a Google Doc to a post

How a post gets from a Google Doc onto the site until the Studio (Phase 4)
exists. The Markdown file is the only source of truth; the Doc is a drafting
and review surface. Nothing in Semipress talks to Google (no Drive/Docs API,
no OAuth): the import happens in a Claude Code session through the Google
Docs/Drive connector, which brings its own auth.

1. **Draft and review in the Doc.** Use Google Docs comments and
   suggestions until the text is settled. Don't paste images, and don't type
   directives or frontmatter into the Doc (Docs smart-quotes and escapes
   them). Where a diagram or prompt block belongs, leave a placeholder such
   as `[DIAGRAM: ERD of users and orders]` or `[PROMPT: Title]` followed by
   the prompt text.
2. **Import.** Give Claude the Doc link and the post folder. It fetches the
   Doc through the connector and writes `posts/<slug>/post.md` in the content
   repo (`<content-folder>`). Two kinds of cleanup happen
   during import:
   - *Mechanical fixes that apply to any site:* un-escape characters
     (`_`, `[`, `{`), fix smart quotes and dashes inside code and prompt
     blocks, and check that bold, italics, code and links survived. Claude
     flags any formatting the connector dropped.
   - *Editorial conventions, read from the writing style guide* (below), not
     hardcoded in the workflow.
3. **Fill in the Markdown.** Everything below happens in `post.md`:
   - **Frontmatter** (YAML at the top): title, subtitle, slug, description,
     summary, author, series, series_order, level, status, publish_at, and so
     on. See `CLAUDE.md` or run `semi schema` for the full list. Claude drafts
     a skeleton; the values only the author knows (slug, series,
     `series_order`, status, `publish_at`) are filled in by the author, or by
     Claude when told.
   - **Directives** in the body: `::diagram{src alt caption}`,
     `:::prompt{title}`, and the others in `CLAUDE.md`. Claude converts the
     Doc's placeholders into these.
4. **Diagrams.** Create each diagram as an HTML/SVG file in the shared
   `diagrams/<topic>/` folder (mermaid, Claude Design or Claude Code; see the
   style guide below). A `::diagram` `src` must be `diagrams/<topic>/<file>`
   relative to the content dir, and the file must exist before publishing.
   Diagram paths are permanent and never moved.
5. **Series.** If the post belongs to a series, `series/<slug>.yml` must
   exist. The sync runs series first, so a new series and its posts can go
   out in the same run.
6. **Validate.** Load the env (see [The semi command](the-semi-command.md)), then run
   `semi publish --dry-run`. It validates frontmatter, slug rules, reserved
   slugs, diagram paths and series references, and reports what would change,
   without writing anything. Fix any `ValidationError` and re-run.
7. **Publish.** Run `semi publish` without `--dry-run`. Posts and the diagrams
   they reference are hash-gated, so only changed items sync and a re-run is
   safe. Diagrams are rendered to PNG, watermarked and uploaded to the
   `diagrams` bucket as part of the sync.
8. **Check the site.** `/p/<slug>` shows the post. Locally a refresh picks it
   up immediately; in production, ISR revalidates every 5 minutes (on-demand
   revalidation is on the roadmap).
9. **Later edits.** Edit `post.md` directly and re-run `semi publish`. Don't
   re-paste a whole Doc over a styled file, or the style edits are lost. If
   the Doc changed after import, have Claude diff it against `post.md` and
   apply only the changed paragraphs. Stable block ids keep comments attached
   to unchanged blocks.

## Writing style guide

The import step applies the author's own conventions from a style guide in
the content repo, so the workflow itself stays generic and anyone running
Semipress can set their own preferences. It sits alongside
`diagram-style.yml`, which does the same job for diagrams.

**Status: created** in the reference publication's content folder as `writing-style.md`
(first version: the entity-naming rule, code and prompt formatting, and what
to leave untouched). It is plain prose that Claude reads at import time, so
add rules to it as they come up, such as:

- naming and capitalization conventions for terms and entities
- how code, identifiers and prompts are formatted
- preferred spelling, punctuation and quote style
- anything to leave untouched

The import should read this file if it exists, apply it, and report which
rules it changed text for. Rules that are purely stylistic are applied
silently to formatting only; it never rewrites the author's wording.

## Post folder conventions

- Posts stay at `posts/<folder>/post.md`; `walkContent` looks for exactly that
  name. Flat `posts/<slug>.md` files are **not** picked up.
- Name the folder after the slug. The URL comes from the frontmatter slug, so
  the two can drift; the Studio renames the folder when you change the slug
  and offers **Rename folder** for one that's already out of step.
- The folder is also the home for per-post material: newsletter and social
  promo copy and images, video thumbnails and scripts. `semi publish` reads
  only `post.md`, so these files are never synced. Videos themselves live on
  YouTube or Bunny, never in the repo or in Supabase.

## Why not the Google API in the CLI

Using the Drive/Docs API from `semi` is free of charge, but it needs a Google
Cloud project, an OAuth consent screen and token handling. The connector
route needs none of that and keeps `semi publish` a pure files-to-DB sync.
The cost is that importing a Doc needs a Claude session. If that becomes a
bottleneck, a `semi import-doc` command is the upgrade path.
