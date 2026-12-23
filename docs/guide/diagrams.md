# Diagrams

Select a passage of your post and Claude drafts a diagram of it, in your own colours and fonts. You can adjust it with follow-up requests, then save it into your post. Claude only answers with a diagram. **The Studio, not Claude, writes the file**, and nothing is saved until you click **Save diagram**.

## Making a diagram

1. In a post's **Write** tab, select a passage and click **Make diagram** in the top bar.
2. Choose a format:
   - **Diagram** (the default): a picture built from separate boxes and labels on one fixed-size canvas, 1600 pixels wide. This is the shape Semipress crops to when it publishes.
   - **Entity relationship diagram**: for showing how things relate, such as users and orders. Claude writes the source and the Studio draws it in your theme's font and colours. The source stays in the file, so you can refine it later.
3. Add instructions if you want ("make it top-down", "only three boxes"), then click **Generate**.

A run takes from about 30 seconds to a couple of minutes, uses some of your Claude plan, and can be cancelled. It runs Claude Code on your computer on your own plan. There's no API key to set up, and Claude is given no tools, the same way Suggest metadata works. Claude Code must be installed and signed in.

## Refining and choosing a version

Each answer is a version (v1, v2 and so on). **Change…** sends a follow-up request with the version you're looking at, and you can flip between versions while the dialog is open. Closing the dialog drops versions you haven't saved.

The preview shows the diagram live. **Preview as published** runs it through the real publishing step (crop and watermark). Once there's a diagram, the dialog grows to fill the window and scales the preview so the whole diagram is visible without scrolling. The save fields and the **Save diagram** button stay in view on the left.

To change a diagram you saved earlier, put the cursor on its `::diagram` line: the same button becomes **Refine diagram** and starts from the saved file. It works on HTML diagrams only. A very large file, such as a saved mermaid page, points you to Claude Design instead.

## Saving it

**Save diagram** writes `diagrams/<topic>/<name>.html` in your content folder.

- **The folder** defaults to the one this post's diagrams already use, else the first existing folder, else one named after the post. It's created if it doesn't exist, and a line under the field says so.
- **The file name, alt text and caption** come from Claude's answer, and you can edit all three.
- **A new diagram never overwrites a file.** Refining overwrites its own file, because a diagram's path is permanent and never moves.
- **In your post,** saving inserts `::diagram{src alt caption}` after the selected paragraph (or updates the alt text and caption of the line you refined). Save the post as usual afterwards. The diagram file is committed when you publish.

**Open in Claude Design** copies the same prompt and style instructions, so you can make the diagram by hand there and save it into `diagrams/<topic>/` yourself.

## Your style guide

Diagrams follow a style guide that's built from two places in your content folder, plus a few fixed rules.

- **From your theme in `site.yml`** (shared with your site): the font (your body font), the text colour and the main accent. Each colour's light tint, used for fills, is worked out as 25% colour and 75% white (so `#1a6f9e` becomes `#c6dbe7`). With no theme, the site's defaults apply.
- **From `diagram-style.yml`** (diagrams only): the diagram background, an optional second accent for telling two groups apart, the canvas and the watermark clearance. There is no third accent colour: a diagram with three or more groups varies the shade within one colour instead. The canvas settings are all optional: `width` (default 1600 px), `aspect_ratios` (default 16:9, 4:3 and 1:1, and Claude picks one per diagram) and `padding` (default 64 px). The file `semi init` creates lists them as comments. Because the saved picture is cropped to its content, these set the canvas Claude draws on, not the published size. `layout` is `centered` by default, which centres a diagram's content with even space on each side, or `left`.
- **House rules:** flat, with no gradients or shadows; simple boxes and cards rather than heavy notation unless you ask for it; separate boxes, not one big drawing; no scripts; the font loaded from Google Fonts (a theme font that isn't on Google Fonts falls back in generated diagrams).
- **Your watermark** is stamped on automatically when a diagram is turned into a picture. Claude never draws one: it's told to leave the bottom-right corner clear of real content, so the logo can sit there. With no watermark set, diagrams get none.

**Changing colours doesn't recolour old diagrams.** Changing your theme or `diagram-style.yml` affects diagrams made or refined afterwards. A diagram's colours are written into its own file, and publishing redraws a diagram only when its file (or the watermark) changes. To bring an old one up to date, open it with **Refine diagram** and ask for the new colours. An entity relationship diagram made in the Studio is re-wrapped with your current colours whenever you refine and save it.

A check that warns, without blocking, when a diagram breaks the style guide is planned but not built. See the [roadmap](../../roadmap.md).

## What a diagram may load

A diagram is HTML, and Semipress treats it as untrusted, because it might have come from Claude or from a content folder you didn't write. While it's turned into a picture, it can use files stored in its own folder (`diagrams/<topic>/`), inline data, and fonts and libraries from Google Fonts, esm.sh, jsDelivr, cdnjs and unpkg. Pictures from other web addresses aren't loaded, and no diagram can read another file on your computer. If a diagram needs a picture, save it next to the diagram. A diagram whose script never finishes is stopped after a minute.

## For developers: what Claude is told

The prompt holds the selected passage, your instructions, the post's title and Markdown body for context, the style brief above and, when refining, the current version and the requested change. It asks for JSON: a file name, alt text, a caption, and the HTML or mermaid source. A Diagram must be an HTML document whose body starts with a fixed-width root `<div>`, and an entity relationship diagram must start with `erDiagram`. Anything else is reported as "not a usable diagram". The prompt builder is `studio/lib/make-diagram.ts`; the runner shared with Suggest metadata is `studio/lib/claude.ts`; the design is in [`docs/specs/2026-12-08-make-diagram-design.md`](../specs/2026-12-08-make-diagram-design.md).
