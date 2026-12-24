# How Semipress works

*Every field you can set on a post, page or series is listed in the [fields reference](../reference/content-fields.md).*

## The idea in a minute

Your writing is a folder of ordinary files on your computer. You edit them in **the Studio**, a writing app that runs on your computer, and see the page as readers will see it beside what you type. When you choose **Update site**, Semipress copies what changed into **your own database** (a free Supabase account in your name), and your website shows that copy.

The copy only ever goes one way. Your files are always the original: nothing on the website, and nothing in the database, can change them.

## What you can do today

- **Write and edit** posts, pages and series in the Studio, with a live preview. Everything you type is saved as a file on your computer.
- **Change every site setting** in the Studio, including the fonts and colours, without touching code.
- **Rename or remove** a post, and the old address keeps working.
- **Make diagrams** from text you select, in your own colours and fonts. Claude drafts them.
- **Get search text suggested** (a description, a summary, topics) so search engines and AI tools understand each post. Nothing is saved until you choose.
- **Copy a post for your newsletter** in a form that pastes cleanly into Substack's editor.
- **Set the whole thing up, take a tour, update it and put it online** by talking to Claude Code. See [Guided setup](guided-setup.md).

**Not built yet:** reader accounts and comments, a rich-text editor in the Studio (posts are Markdown today), sending newsletters from your own site, and a Studio editor for the redirects list. The [roadmap](../../roadmap.md) has the plan.

## What gets published

Publishing never changes your files. It copies, in this order: your series, your site settings, your posts, your pages. Publishing again with nothing changed changes nothing, so it's always safe to run.

- **Posts.** Each is Markdown text, rendered into a web page. A post is sent again when the post, or any diagram it uses, changes.
- **Diagrams.** A diagram you've added to a post is turned into a picture, cropped to its content, stamped with your watermark if you have one, and uploaded.
- **Pictures in posts.** Keep a post's pictures in an `images` folder beside it and write them as `![description](images/photo.png)`. To give a picture a caption, add it in quotes after the address: `![description](images/photo.png "The caption")`. On its own line, the picture then shows with its caption centred and in italics beneath it, on the site, in the Studio preview and in the newsletter copy; posts imported from Substack arrive this way. Each must be a PNG, JPG, GIF, WebP or AVIF file, at most 10 MB, and inside that post's own folder. Semipress checks them when you publish (a dry run reports any problem) and uploads each one once; a picture that hasn't changed isn't uploaded again. Pictures from other websites (`https://...`) are left as they are. The Studio's preview shows your local pictures, and "Copy for the newsletter" uses their public addresses (and warns you until you've published). Pictures you stop using stay in storage. Not supported yet: SVG pictures.
- **Pages, series and site settings.** Pages are `pages/*.md`, series are `series/*.yml`, and your site settings are `site.yml`.

**Checks before anything is sent.** Addresses (slugs) can use only lowercase letters, digits and hyphens. A post or page can't use one of these reserved words as its address: `p`, `series`, `topics`, `feed`, `api`, `go`, `ext`. A series needs a valid address and a title. `site.yml` needs a `site_title` and a `hero.headline`. If something is wrong, publishing stops with a plain message saying what, even on a dry run (a "what would change" check that sends nothing).

## What readers see

| Address | What it shows |
| --- | --- |
| `/` | Your headline, publication description and bio, the Subscribe button and your 20 most recent posts |
| `/p/<address>` | A post: title, reading time, a contents list and series list, the text (diagrams open larger; prompt blocks have a copy button), and links to the previous and next post |
| `/series/<address>` | A series: its title, a short description and its posts in order |
| `/<address>` | A page, for example `/about`. An address your site doesn't have shows a "not found" page, or goes to your previous site (see [Links to a previous site](publishing-and-addresses.md#links-to-a-previous-site)) |

Changes you publish show up within about five minutes.

**Menu and logo.** The menu starts with a home link (labelled "Home" unless you change it), then the links you choose. With no logo, the site shows your title as text.

**Footer.** Optional. You can set a copyright name and a list of links. The year is added for you. With neither, no footer shows. Privacy and terms pages are ordinary pages: write them, then link them from the footer. `semi init` puts starter templates in `drafts/legal/` for you to review.

**Subscribe button.** If you've set a **Subscribe URL** (for example `https://yourname.substack.com/subscribe` or your Beehiiv signup page), a Subscribe button appears on the home page and under every post. It opens that page in a new tab, and readers enter their email and finish signing up there. It works with any newsletter provider, and your site never sees or stores a reader's email. When Semipress can send newsletters itself, the button will become a signup box on your own site.

**Look.** Fonts and colours come from your theme (see [Site settings and theme](site-settings-and-theme.md#theme)). With no theme, sensible defaults apply.
