# The Studio

The Studio is a writing app that runs on your computer. You use it to write posts and pages, organise series, change your site's settings and look, and send your changes to your site. It saves everything as ordinary files in your content folder, so there is nothing to export and nothing it can lock you into.

## Starting it

Ask Claude Code to **"start the Studio"**. It opens in your browser at a private link that changes every time the Studio starts. The Studio runs only on your computer, and only that link can open it. To start it yourself, from your `semipress` folder:

```bash
npm run semi -- studio --content-dir ~/my-publication
```

Use `--port <number>` for a port other than 4000, or `--no-open` to print the link without opening the browser. Stop it with Ctrl+C, or ask Claude to "stop the Studio".

## Why the Studio runs on your computer

The Studio is meant to live on your computer, and it isn't available on the internet. That's a design choice, and it follows from what Semipress is for: your writing and your site belong to you, not to a platform.

- **Your writing stays yours.** The Studio edits ordinary files in a folder on your computer. There's no account to sign into, no company holding your drafts, and nothing to export if you ever stop.
- **Your keys stay with you.** Publishing needs your secret database key. Your site never has it, and because the Studio runs on your own computer, no server ever does either. A Studio on the internet would have to keep that key on a server, which is the kind of risk Semipress is built to avoid.
- **Nothing on the internet can reach it.** An editor that can change your files and your site is a high-value target. Running it only on your computer, behind a private link, removes a whole class of attacks and the need for a sign-in, passwords and accounts.
- **Claude works on your own plan.** The diagram and search-text helpers run Claude Code on your computer, using your own Claude plan, with no separate key and no usage billed to someone else.
- **It stays simple and free to run.** There's no second server to host, pay for or keep updated, and no database for the Studio itself.

Your readers see a live site on the internet. Writing happens on your computer.

**If you need to write from somewhere else.** Your writing is plain files, so you can take it with you without changing any of this:

1. **Keep your content folder in a private GitHub repository** (the site-preparation step offers this as a backup), and set Semipress up on a second computer with the same folder. Write on either one: **Push** on one and `git pull` on the other keep them in step. This works now, but it's by hand and isn't a guided step yet, and two computers editing the same post at once cause a conflict you'd have to resolve.
2. **Leave one computer on and reach it with a remote-desktop app.** Simple, but that computer has to stay on.
3. **Write a draft anywhere** (any editor, on any device) as Markdown, and move it into your content folder later.

**If you want to collaborate with others in the Studio,** you can run it on a server you control, with Claude Code's help. Semipress doesn't ship or support this, so ask Claude Code for the steps: "I'd like several people to use my Semipress Studio from a server. What would that involve, and what are the risks?" Per-post authors and roles are on the roadmap for Semipress itself.

### For developers: what running it on a server involves

- **Put a login in front of it, or a private network.** The Studio has no sign-in of its own, and it can change your files and publish your site. Never leave it open to the internet. A common way is a private network between your team's computers, or a proxy that asks for a login before anything reaches the Studio.
- **Expect a small code change.** The Studio only answers to `localhost` today, as a safety check, so serving it from a server address means changing that check. Claude Code can make the change, but it's yours to maintain and to keep safe when you update Semipress.
- **The server holds your secret key.** Publishing from there needs your secret database key on that server, so only people you'd trust with it should have access.
- **Claude's helpers need their own setup.** The diagram and search-text helpers use Claude Code on a computer signed in to a Claude plan, so on a server that needs a signed-in Claude Code, and the usage counts against that plan.
- **Keep the files in Git.** Everyone's changes land in the same content folder on that server, so keep it in a Git repository and push to GitHub regularly.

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

**Copy body is grayed out until you set a Site address** (Site tab, General). The email's links to your post, pictures and diagrams must point at your real site, so the Studio won't copy a body with nowhere to link. Enter the address you'll use, such as `https://yourname.com`, and Save; the button works straight away. The dialog says so too. The title and subtitle Copy buttons work either way.

- **Full post** (the default) is the whole text, ending with "Read this on <your site title>". The title and subtitle have their own Copy buttons, for the editor's separate boxes.
- **Teaser** is a short blurb for mentioning the post inside another issue: the summary, a diagram you pick (the first by default) and a "Read the full post →" link, with no title or subtitle.

The copy uses only formatting that a newsletter editor keeps: prompts become quotes with a bold title, diagrams become their published picture with a centred, italic caption, links to your own pages become full addresses, and raw HTML and site-only blocks are left out. Tables become bulleted lists, because Substack's editor has no tables: one item per row, with the first cell in bold.

The dialog warns you if the post isn't published, a diagram's picture isn't online yet, you have unsaved edits, or there's no summary. It needs your **Site address** set on the Site tab before it can copy.

## Suggest metadata

On the Details tab, **Suggest metadata** drafts the search description, summary, the questions the post answers, a short FAQ and topics. It runs Claude Code on your computer, on your own Claude plan: it needs Claude Code installed and signed in, and each click is a separate run that uses a little of your plan. Each field gets a **Suggested** box with a **Use** button, so you can take the suggestion for one field and skip another. **Use all** fills every field at once, **Undo** puts everything back, and **Add instructions** lets you steer Claude first ("keep it under two lines", "use a plainer tone"). Using a suggestion only fills in the form. Nothing is written until you Save.

**For AI tools.** The "questions it answers" and FAQ fields sit in a collapsed section, because readers never see them. They appear only in the post's Markdown version (`/p/<address>.md`), which AI tools read. When you change a post's Status to **Published**, the Studio fills whichever of the two is empty with one suggestion run, opens the section with a note saying what happened, and writes nothing until you Save. It never overwrites what you wrote. Without Claude Code, the note says so and the fields stay empty. A post whose file already says `status: published` isn't filled automatically: run Suggest metadata yourself.

## Make diagram

Select text in **Write** and choose **Make diagram**, or **Refine diagram** on an existing diagram line. See [Diagrams](diagrams.md).

**View site** in the top right opens your live site in a new tab. It uses the **Site address** from the Site tab; until that's set, the button takes you there. It shows your last Update site, which can take about five minutes to appear.

A published post also has **View on site** in its editor bar, which opens that post (`/p/<slug>`) in a new tab. It appears once the post's saved Status is Published and your Site address is set; a new post shows there after Update site.

In the **Posts** and **Pages** lists, hover a row (or tab to it) and **View on site ↗** appears on the right, for published posts and for every page. A page has no draft status, so its link works once you've done Update site. A page's editor bar has the same link.

## Update site and Push

**Update site** sends every saved change in your content folder (posts, pages, series and site settings), not only the item open in the editor. It first shows what will change, sends it after you confirm, then commits those files to your content folder's history. Details:

- **A "Worth a look" box** appears in the dialog when publishing has something to point out without stopping the update, for example a post whose folder name differs from its address, or a page still holding a `[FILL IN: ...]` blank or its "Template: read it..." line. Each one says **How to fix** it. **Dismiss** hides one in this Studio (it stays hidden until its text changes), and "Show dismissed warnings" brings it back. `semi publish` prints the same warnings, with the same "How to fix" line, in a terminal, and dismissing never changes that.
- **Drafts** are sent but stay hidden. A post's **Status** decides whether it's on the site.
- **Unsaved edits** aren't included.
- **Nothing is deployed.** Your site's code isn't rebuilt. The site just reads the updated database, and shows your changes within about five minutes.
- Other files you've changed stay out of the commit. The commit message starts with `Publish:`.

**Push** sends those commits to your remote, as a backup. It doesn't change the site, and the Studio never pulls or force-pushes. So: Update site first, then Push. Both buttons say this in the Studio. Updating uses the same credentials as `semi publish` (in `cli/.env`).

## Site settings

The Site tab shows every site setting in sections (General, Homepage, Navigation, Footer, Newsletter, Images and Theme), with one **Save**, and a live preview beside the form: a small mock of the menu, the top of the homepage, a byline and the footer, in your theme. It outlines where the field you're editing appears. Menu and footer links are rows you can reorder. Images are picked from the files in your `assets` folder. In Navigation and Footer, each link is a label and an address: choose one of your pages from the list, or add a link to another site (shown with ↗, and opened in a new tab on your site). Every editor warns before you click away to another part of the Studio with unsaved edits.

The Theme section has four colour pickers and a heading and body font picked from font files in `assets`, with a live sample of your unsaved choices. It warns when text on your background is hard to read (contrast below 4.5:1) and when no bold font file is chosen. See [Theme](site-settings-and-theme.md#theme).

Saving a setting rewrites only the lines you changed. Before writing, the Studio runs the same checks as publishing and refuses a file that publishing would reject. **Saving never changes the live site; Update site does.** See [Making a theme change live](site-settings-and-theme.md#making-a-theme-change-live).

For how the Studio is built and tested, see [`docs/internal-notes.md`](../../docs/internal-notes.md).
