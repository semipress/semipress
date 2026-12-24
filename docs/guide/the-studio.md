# The Studio

The Studio is a writing app that runs on your computer. You use it to write posts and pages, organise series, change your site's settings and look, and send your changes to your site. It saves everything as ordinary files in your content folder, so there is nothing to export and nothing it can lock you into.

## Starting it

Ask Claude Code to **"start the Studio"**. It opens in your browser at a private link that changes every time the Studio starts. The Studio runs only on your computer, and only that link can open it. To start it yourself, from your `semipress` folder:

```bash
npm run semi -- studio --content-dir ~/my-publication
```

Use `--port <number>` for a port other than 4000, or `--no-open` to print the link without opening the browser. Stop it with Ctrl+C, or ask Claude to "stop the Studio".

## Using the Studio from another computer

Today the Studio runs only on the computer that has your writing. You can't open it from a
phone, a borrowed laptop or any other browser. This is deliberate, not an oversight. The Studio can
change your files, publish to your site using your secret database key, and run Claude on your own
plan. So it sits behind a private link that works only on your computer, and nothing on the
internet can reach it. A Studio you could open from anywhere needs real sign-in and a safe place to keep
those keys, and we haven't built that yet.

**What is planned.** A hosted Studio is something we expect to build, not something that's scheduled.
The Studio is already written to talk to your files through a small, defined set of messages, so that a
hosted version can answer the same messages behind a sign-in. Until then, your writing is yours and
stays on your computer.

**If you want it sooner.** Your writing is plain files, so the practical options today are:

1. **Keep your content folder on GitHub (a private repository)**, which the site-preparation step offers as a
   backup, and set Semipress up on a second computer with the same content folder. Write on either one;
   `Push` on one and `git pull` on the other keep them in step. This works now, but it's by hand and
   isn't a guided step yet, and two computers editing the same post at once cause a conflict you'd
   have to resolve.
2. **Leave one computer on and reach it remotely** with a remote-desktop app. Simple, but that computer
   has to stay on, and you're using its screen.
3. **Run the Studio on a server you manage** (a small always-on machine with a login in front of it).
   This is for people comfortable with servers, and it's not supported: the Studio has no sign-in of its
   own, so don't put it on the internet without one in front.

**What a hosted Studio needs**, in short, for anyone building toward it:
- **No second database.** The Studio doesn't use Supabase: it edits your Markdown files and publishes them
  through the same `semi` command. So there's no separate schema or Supabase project, and the site's database
  stays as it is.
- **A place for the files that isn't your laptop**, usually a Git repository the hosted Studio saves to.
- **A server that stays running** (not the kind of host that only runs short requests): it keeps a copy
  of your files, runs Git, and renders diagrams with a headless browser. That's a separate host from your site.
- **Sign-in and HTTPS**, since this app can change your site.
- **Your secret database key on that server**, to publish. Your site never has it today.
- **A different way to run Claude**: today the diagram and metadata helpers use Claude Code on your own
  computer and your own plan, so they wouldn't work on a server without an API key.

## The top bar

- **Update site** sends everything you've saved to your site. See [Update site and Push](#update-site-and-push).
- **Push** backs up your changes to a copy of your folder on GitHub (or another remote), if you've set one up. Its tooltip says how many changes haven't been pushed yet.
- **Save** (or **⌘S**, **Ctrl+S** on Windows) saves whatever you're editing.

## Posts

The Posts tab lists every post, drafts first, then published, with its place in a series and when it was last edited. **New post** creates a draft.

### Writing a post

A post has two tabs and a preview:

- **Details** is a form for the post's title, address, description and other settings. It's built from the same field list as [Post, page and series fields](../reference/content-fields.md).
- **Write** is where the text goes, in Markdown.
- **The preview** beside them uses your site's own look and shows diagrams as they'll be published. Prompt blocks show the same **Copy** and **Run in Claude** buttons as the site. Drag the divider to resize the two sides (double-click it to reset); the Studio remembers the width. Click a paragraph in **Write** and the preview scrolls to it.

The top bar shows a live word count (the words of the text; link addresses, images and directives don't count).

**Saving changes only what you changed.** The Studio rewrites just the lines of the fields you edited. Every other line stays exactly as you wrote it, so your Git history shows only your edit, and the text of the post is saved exactly as you typed it. If the file changes somewhere else while it's open (another editor, Claude Code), the Studio warns you and won't overwrite it without asking.

### Changing a post's address

The address of a post is its **URL slug**. If you change it and save, the Studio renames the post's folder to match, commits the rename, and opens the post at its new address. A banner tells you this before you save. If a folder with that name already exists, saving stops and changes nothing. For a post that is already published, the old address is remembered and redirects to the new one the next time you update the site. The update dialog shows these as "Renamed from …; … will redirect".

### Deleting a post

Use the trash icon in the editor. A draft's folder is removed and the deletion is committed to your content folder's history, so you can get it back from Git (a draft that was never committed is gone for good). A published post can be deleted too. It stays on your site until the next update, where it's listed under **Will be removed from the site**.

## Pages

The Pages tab lists every page with its address. **New page** creates one, refuses reserved or already-used addresses, and can add a link to it in your menu or footer (the footer by default). A page edits like a post, without Delete, Suggest metadata or a subtitle.

Changing a page's address renames its file, remembers the old address so it redirects, and commits the change; a banner says so first. Links in your menu or footer aren't rewritten, but the old address redirects, so they keep working. Deleting a page commits the deletion, and the page stays on the site until your next update.

## Series

The Series tab lists every series and how many posts use it. **New series** creates one with a title and a short description. You can also create one from a post: the post's **Series** field has a **New series…** choice.

Changing a series' address renames its file, remembers the old address, and updates the `series` field in every post of that series, all in one commit. The banner lists the posts first. A series can only be deleted when no post uses it.

## Copy for newsletter

The **Copy for newsletter** button in the post editor copies an email version of the saved post, ready to paste into a new post in your newsletter's editor (checked with Substack's; other editors may differ).

- **Full post** (the default) is the whole text, ending with "Read this on <your site title>". The title and subtitle have their own Copy buttons, for the editor's separate boxes.
- **Teaser** is a short blurb for mentioning the post inside another issue: the summary, a diagram you pick (the first by default) and a "Read the full post →" link, with no title or subtitle.

The copy uses only formatting that a newsletter editor keeps: prompts become quotes with a bold title, diagrams become their published picture with a centred, italic caption, links to your own pages become full addresses, and raw HTML and site-only blocks are left out. Tables become bulleted lists, because Substack's editor has no tables: one item per row, with the first cell in bold.

The dialog warns you if the post isn't published, a diagram's picture isn't online yet, you have unsaved edits, or there's no summary. It needs your **Site address** set on the Site tab before it can copy.

## Suggest metadata

On the Details tab, **Suggest metadata** drafts the search description, summary, the questions the post answers, a short FAQ and topics. It runs Claude Code on your computer, on your own Claude plan: it needs Claude Code installed and signed in, and each click is a separate run that uses a little of your plan. Suggestions only fill in the form. Nothing is written until you Save, and you can undo.

**For AI tools.** The "questions it answers" and FAQ fields sit in a collapsed section, because readers never see them. They appear only in the post's Markdown version (`/p/<address>.md`), which AI tools read. When you change a post's Status to **Published**, the Studio fills whichever of the two is empty with one suggestion run, opens the section with a note saying what happened, and writes nothing until you Save. It never overwrites what you wrote. Without Claude Code, the note says so and the fields stay empty. A post whose file already says `status: published` isn't filled automatically: run Suggest metadata yourself.

## Make diagram

Select text in **Write** and choose **Make diagram**, or **Refine diagram** on an existing diagram line. See [Diagrams](diagrams.md).

## Update site and Push

**Update site** sends every saved change in your content folder (posts, pages, series and site settings), not only the item open in the editor. It first shows what will change, sends it after you confirm, then commits those files to your content folder's history. Details:

- **Drafts** are sent but stay hidden. A post's **Status** decides whether it's on the site.
- **Unsaved edits** aren't included.
- **Nothing is deployed.** Your site's code isn't rebuilt. The site just reads the updated database, and shows your changes within about five minutes.
- Other files you've changed stay out of the commit. The commit message starts with `Publish:`.

**Push** sends those commits to your remote, as a backup. It doesn't change the site, and the Studio never pulls or force-pushes. So: Update site first, then Push. Both buttons say this in the Studio. Updating uses the same credentials as `semi publish` (in `cli/.env`).

## Site settings

The Site tab shows every site setting in sections (General, Homepage, Navigation, Footer, Newsletter, Images and Theme), with one **Save**, and a live preview beside the form: a small mock of the menu, the top of the homepage, a byline and the footer, in your theme. It outlines where the field you're editing appears. Menu and footer links are rows you can reorder. Images are picked from the files in your `assets` folder.

The Theme section has four colour pickers and a heading and body font picked from font files in `assets`, with a live sample of your unsaved choices. It warns when text on your background is hard to read (contrast below 4.5:1) and when no bold font file is chosen. See [Theme](site-settings-and-theme.md#theme).

Saving a setting rewrites only the lines you changed. Before writing, the Studio runs the same checks as publishing and refuses a file that publishing would reject. **Saving never changes the live site; Update site does.** See [Making a theme change live](site-settings-and-theme.md#making-a-theme-change-live).

For how the Studio is built and tested, see [`docs/internal-notes.md`](../../docs/internal-notes.md).
