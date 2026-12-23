# From a Google Doc to a post

Many writers draft and review in Google Docs. This page shows how a Doc becomes a post on your site. **Your Markdown file is the only source of truth; the Doc is just a place to draft and get feedback.** Semipress itself never talks to Google. The import happens in a Claude Code session, through Claude's Google Docs and Drive connector, which signs in on its own. Claude changes only formatting. It never rewrites your wording.

You can also write straight in the Studio, which doesn't need any of this.

## The steps

1. **Draft and review in the Doc.** Use Google Docs comments and suggestions until the text is settled. Don't paste pictures into the Doc, and don't type frontmatter or special blocks into it: Docs turns quotes and symbols into other characters and breaks them. Where a diagram or a prompt block belongs, leave a placeholder, such as `[DIAGRAM: how orders connect to users]` or `[PROMPT: Title]` followed by the prompt text.
2. **Import.** Give Claude the Doc's link and the folder for the post. It reads the Doc and writes `posts/<address>/post.md` in your content folder. Two kinds of tidying happen:
   - *Fixes that apply to any site:* un-escaping characters that Docs mangled, fixing curly quotes and dashes inside code and prompt blocks, and checking that bold, italics, code and links survived. Claude tells you about any formatting the connector dropped.
   - *Your own conventions,* read from your [writing style guide](#writing-style-guide) (below), not built into the workflow.
3. **Fill in the details.** Everything below happens in `post.md`:
   - **The top of the file** (called frontmatter) holds the title, subtitle, address, description, summary, series, status and so on. See [Post, page and series fields](../reference/content-fields.md). Claude drafts a starting version. The things only you know (the address, series, series position, status and date) you fill in, or tell Claude to.
   - **Special blocks** in the text, such as `::diagram{src alt caption}` and `:::prompt{title}`. Claude turns your placeholders into these.
4. **Add diagrams.** Each diagram is a file in the shared `diagrams/<topic>/` folder. You can make them with Make diagram in the Studio (see [Diagrams](diagrams.md)). A diagram's file must exist before you publish, and its path is permanent: never move it.
5. **Series.** If the post belongs to a series, `series/<address>.yml` must exist. Publishing sends series first, so a new series and its posts can go out together.
6. **Check.** Run a dry run, `semi publish --dry-run` (Claude can do it, or use the Studio). It checks the frontmatter, addresses, reserved words, diagram paths and series references, and reports what would change without sending anything. Fix anything it flags and run it again.
7. **Publish.** Choose **Update site**, or run `semi publish`. Only what changed is sent, so running it again is safe. Diagrams are turned into pictures, stamped with your watermark and uploaded as part of the same step.
8. **Look at the result.** The post is at `/p/<address>`. On your own computer a refresh shows it immediately. On your live site it shows within about five minutes.
9. **Edit later.** Edit `post.md` directly (or in the Studio) and publish again. **Don't paste a whole Doc over a file you've styled**, or your edits are lost. If the Doc changed after you imported it, ask Claude to compare the Doc with `post.md` and apply only the changed paragraphs.

## Writing style guide

You can keep your own writing conventions in a file called `writing-style.md` in your content folder. Claude reads it when it imports a Doc and applies it, so the workflow stays generic and anyone can set their own preferences. It sits beside `diagram-style.yml`, which does the same job for diagrams.

It's plain prose, so write rules in your own words as they come up, such as:

- how to name and capitalise terms and names
- how to format code, identifiers and prompts
- preferred spelling, punctuation and quote style
- anything to leave untouched

Claude applies the rules to formatting only, silently, and reports which rules it changed text for. It never rewrites your wording.

## Where a post's files live

- A post is the file `posts/<folder>/post.md`. A loose file such as `posts/my-post.md` is **not** picked up.
- Name the folder after the post's address. The address on the site comes from the `slug` in the frontmatter, so the two can drift apart. The Studio renames the folder when you change the address, and offers **Rename folder** for one that is already out of step.
- The folder is also a home for anything else about the post: newsletter or social copy, pictures, video thumbnails, scripts. Publishing reads only `post.md`, so those files are never sent. Videos themselves live on YouTube, never in your folder or in your database.

## For developers: why the Google API isn't built in

Using Google's Drive and Docs API from `semi` costs nothing, but it needs a Google Cloud project, a consent screen and token handling. Going through Claude's connector needs none of that and keeps `semi publish` a plain files-to-database copy. The cost is that importing a Doc needs a Claude session. If that becomes a bottleneck, a `semi import-doc` command is the upgrade path.
