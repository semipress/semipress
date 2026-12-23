# Diagrams

**Status: built** (`docs/specs/2026-12-08-make-diagram-design.md`). The
diagrams themselves still go through the same publish pipeline as any
hand-made diagram.

## Make diagram and Refine diagram

In a post's **Write** tab, select a passage and click **Make diagram** in the
editor's top bar. Put the cursor on an existing `::diagram` line and the same
button becomes **Refine diagram**, which starts from that saved file (HTML
diagrams only; a very large file, like Part 1's saved mermaid pages, points
you to Claude Design instead).

The dialog offers two formats:

- **Diagram** (default): an HTML page with one fixed-size canvas, 1600 px wide,
  built from separate absolutely positioned boxes and labels, the shape the
  renderer crops to.
- **Entity relationship diagram**: Claude writes mermaid `erDiagram` source and
  the Studio wraps it in a small page (`<!-- semipress:erd -->`) that draws it
  in the theme's font and colours. The source sits in the file, so Refine can
  read it back.

Add optional instructions, click **Generate**, and Claude Code runs on your
machine: headless `claude -p` with your own Claude plan, no API key and no
tools, the same way as Suggest metadata (the shared runner is
`studio/lib/claude.ts`). Claude only answers; the Studio writes the files. A
run takes from about 30 seconds to a couple of minutes, uses some of your
plan, and can be cancelled.

Each answer is a version (v1, v2, …). **Change…** sends a follow-up request
("make it top-down") with the shown version, and you can flip between versions
while the dialog is open; closing it drops unsaved versions. The preview shows
the diagram live; **Preview as published** runs it through the real renderer
(crop and watermark). Once there is a diagram the dialog grows to fill the
window and the preview is scaled down to show the whole diagram without
scrolling (a diagram is drawn at a fixed size, 1600 px wide by default). The
save fields and **Save diagram** are in the left column; the button stays in
view while the rest of that column scrolls.

**Save diagram** writes `diagrams/<topic>/<name>.html`. The folder defaults to
the one this post's diagrams use most, else the first existing folder, else one named after the post (and is created if it doesn't exist; a line under the field says so), and the file name, alt text and caption
come from Claude's answer, all editable. A new diagram never overwrites a file;
refining overwrites its own file, since diagram paths are permanent. Saving
inserts `::diagram{src alt caption}` after the selected paragraph (or updates
the refined line's alt and caption); save the post as usual afterwards. The
diagram file is committed when the post is published.

**Open in Claude Design** copies the same prompt and style brief, for making
the diagram by hand there and saving it into `diagrams/<topic>/` yourself.

## What Claude is told

The prompt holds the selected passage, any instructions, the post's title and
Markdown body for context, the style brief below, and, when refining, the
current version and the requested change. It asks for JSON: a file name, alt
text, a caption, and the HTML or mermaid source. A Diagram must be an HTML
document whose body starts with a fixed-width root `<div>`; an ERD must start
with `erDiagram`. Anything else is reported as "not a usable diagram".

## What a diagram may load

A diagram is HTML, and it is treated as untrusted: it might have come from Claude or from a content folder you didn't write. While it is turned into a picture it can use files stored in its own folder (`diagrams/<topic>/`), inline data, and fonts and libraries from Google Fonts, esm.sh, jsDelivr, cdnjs and unpkg. Pictures from other web addresses aren't loaded, and no diagram can read another file on your computer. If a diagram needs a picture, save it next to the diagram. A diagram whose script never finishes is stopped after a minute.

## Style guide

The style brief comes from two places in the content folder, plus a few fixed house rules:

- **From `site.yml`'s `theme`** (shared with the site): the font (the body
  font), the text colour and the main accent. Each colour's light **tint** for
  fills is worked out as 25% colour, 75% white (which turns `#1a6f9e` into
  `#c6dbe7`). With no theme, the site's defaults apply.
- **From `diagram-style.yml`** (diagrams only): the diagram background, an
  optional second accent for telling two groups apart (its tint is worked out
  the same way), the canvas and the watermark clearance. No third accent hue:
  a diagram with 3+ groups varies shade within one hue instead.
- **House rules** (in `studio/lib/make-diagram.ts`): flat, no gradients or
  shadows; simple boxes and cards rather than heavy notation unless asked;
  separate absolutely positioned elements, not one big SVG; no scripts; the
  font loaded from Google Fonts. A theme font that isn't on Google Fonts
  falls back in generated diagrams.

- **Canvas** (`canvas` in `diagram-style.yml`, all optional): `width` (default 1600 px),
  `aspect_ratios` (default 16:9, 4:3 and 1:1; Claude picks one per diagram) and `padding`
  (default 64 px). The file `semi init` creates lists them as comments. The saved
  picture is cropped to its content, so these set the canvas Claude draws on, not the
  published size.
- **Layout** (`layout` in `diagram-style.yml`): `centered`, the default,
  tells Claude to centre a canvas diagram's content with even space on each
  side; `left` aligns it to the left padding. Mermaid ERDs are laid out by
  mermaid and cropped to their content.

Changing colours (the theme or `diagram-style.yml`) affects diagrams generated
or refined afterwards. A diagram's colours are written into its own file, so
existing diagrams keep theirs, and publishing doesn't recolour them: the
publish step re-renders a diagram only when its file (or the watermark)
changes. To bring one up to date, open it with **Refine diagram** and ask for
the new colours; an ERD made in the Studio is re-wrapped with the current
colours whenever it's refined and saved.

- **Canvas** (fixed-canvas Design-style diagrams only — mermaid ERDs
  and other naturally-sized SVGs are exempt): 1600px logical width,
  16:9/4:3/1:1, 64px padding, exported at 2x, flat style
- **Watermark:** applied automatically by the render pipeline after
  generation. Claude Design / Claude Code never draws one — the style
  brief instead tells it to leave the bottom-right 20%×15% corner free
  of real content, so the renderer can overlay the logo in place
  instead of falling back to its canvas-extending band.

A check that warns (never blocks) at publish time when a diagram breaks the
guide is planned, not built (see `roadmap.md`).
