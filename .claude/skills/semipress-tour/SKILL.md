---
name: semipress-tour
description: Use after Semipress is set up, when the writer wants to learn what it can do (and can't do yet): a hands-on walkthrough of the Studio, diagrams, search metadata, copy for the newsletter, the newsletter signup, what's planned, and how updates work. Triggers include "show me what Semipress can do", "give me a tour", "what can I do with this", and the first option offered at the end of setup.
---

# A tour of Semipress

The writer has Semipress running with one of their own posts. Your job is to show them
what it can do by **doing it with them on their own post**, and to be honest about what it
can't do yet. Aim for 20 to 30 minutes. Every part is skippable: ask before each one
("want to see diagrams next?") and move on if they'd rather not.

## How to behave
Same rules as the setup skill (`semipress/.claude/skills/semipress-setup/SKILL.md`):
plain words, one step at a time, explain jargon. Never ask for a secret in chat, never
read `.env` files, never write or rewrite their words. When you make something for them
(a diagram, a description), say what it is and that nothing is saved until they choose to.
Say plainly what each AI feature does and that it uses their own Claude plan.

## Before you start
0. **Know their platform.** The post they imported in setup came from somewhere (Substack, Beehiiv, WordPress, Ghost, another
   site, or the sample post). Use that platform's name wherever this tour says "their platform" or "their newsletter provider".
   If it was the sample post, or the link wasn't from the place their newsletter runs, ask once: "Where do you write and send
   your newsletter today?" Never assume Substack. Substack is the one this tour's examples and the newsletter paste were
   checked against; say so where it matters (parts 5 and 6).
1. Make sure the site and the Studio are running (stage 8 of setup started them). If
   not, start them from the home folder: from `semipress/` (one command at a time; Windows PowerShell
   may not accept `&&`): site with `npm run dev -w @semipress/web` (background), Studio with
   `npm run semi -- studio --content-dir ../content`.
2. Run `npm run semi -- doctor --content-dir ../content`. If something fails, fix that first.
3. Open their imported post in the Studio and use it for everything below.

**Stopping and starting them.** You started them, so you stop them: they're running in the
background of this session. Say what you're stopping. If the writer started them themselves in
a Terminal window, Ctrl+C in that window stops them; otherwise `npm run semi -- stop`
does, on any computer (the site uses port 3000, the Studio 4000). Tell the writer they can always just ask you to
"stop the site and the Studio" or "start them again".

## 1. Why Semipress is built the way it is
Before showing anything, say this in your own plain words (a few sentences, not a lecture).
Use their platform as the reference, since that's what they know (the examples below say Substack; swap in theirs):

- **Your writing is files on your computer.** On Substack (or their platform), your posts live on the platform's servers
  and you reach them through its dashboard. In Semipress your posts are ordinary text files in the
  `content/` folder of the home folder, with their own Git history. That's what "you own your writing"
  means here: nothing can take it away, and you can open it in any editor.
- **The Studio is your dashboard, and it lives on your computer.** It's the equivalent of your platform's
  dashboard (Substack's, Beehiiv's, WordPress's): where you write, edit and publish. You use it in your web browser, but it isn't a website
  on the internet. It runs on your computer and its address (`localhost`) can only be reached from
  this computer, with a private link that changes each time you start it. The Studio is not something you can open from any computer. **Say why, in plain words, and don't apologise for it:** it's a choice, not a gap. Their writing is files on their computer
  with no account in between; publishing uses their secret database key, which no server then has to hold; nothing on the
  internet can reach an editor that can change their files and site; and Claude helps on their own plan. **Don't promise a
  hosted Studio**, and don't describe one as coming. If they want to write from somewhere else, read *Why the Studio runs on your
  computer* in `docs/guide/the-studio.md` with them (a second computer with the same content folder through a private GitHub repository
  is the practical way today). Don't suggest exposing the Studio to the internet without a login. Then ask one short question, once: **"Do you plan to work on your publication with other people in the Studio?"** If no, move on. If
  yes, or they ask how, say it's possible: they can run the Studio on a server they control, with your help, but it isn't a supported
  setup. **Don't list the details unprompted.** Offer to go through the steps and risks, and only if they say yes read *For developers:
  what running it on a server involves* in `docs/guide/the-studio.md` with them.
- **Three separate parts.** (1) The software, in `semipress/`: the site's code and the Studio.
  (2) Your writing, in `content/`. (3) Your own database on Supabase, a published copy of your writing.
  **Update site** copies your writing into the database, and the site reads from the database. So the
  site isn't powered by your files directly, and the files stay the original.
- **Right now the site runs on your computer too.** That's why only you can see it at
  http://localhost:3000. To put it online, you host it yourself (that needs a hosting account such as
  Netlify, Railway or Vercel; a later step, not today). Hosting from Semipress itself is planned but not available.

If they notice the two addresses look different (the site at `localhost:3000`, the Studio at
`127.0.0.1:4000` followed by a long link), explain: `localhost` and `127.0.0.1` are two names for
the same thing, this computer, and the number after the colon says which program you're talking to
(3000 is the site, 4000 is the Studio), like doors on one building. The Studio's long link carries a
private token that changes each time it starts, so only that link can open it.

Check they've followed it ("does that make sense so far?") before moving on.

## 2. The Studio
Show the **Posts** list (drafts first) and open the post they just imported. Don't go through the **Details**
form field by field: title, status, search description and the rest explain themselves. Point at one thing instead:
the **Suggest metadata** button at the top of Details. **Have them click it on this post**: Claude reads the post and
drafts the search description, summary, topics and the other search and AI fields. Show them how to take what it
offers, in whatever way suits them:
- Each field gets a **Suggested** box under it with a **Use** button, so they can take the suggestion for one field and
  skip another.
- **Use all** at the top fills every field at once.
- **Undo** puts everything back as it was.
- **Add instructions** lets them steer Claude first (for example, "keep it under two lines" or "use a plainer tone") before
  they click Suggest metadata, or before running it again.
Using a suggestion only fills the form. Nothing is saved until they choose **Save**, so they can read it, edit it or ignore it.

Once they've tried it, say in a few sentences what the fields are for: the search description and topics help search engines; the summary and the last two fields ("questions this answers" and FAQ) are for AI tools, not readers, and don't appear on the post page. Every post is also available as plain Markdown at `/p/<slug>.md` and the site has `/llms.txt`, so AI tools can read it. (Say it neutrally; it's their choice what to keep.) This is the only place the tour covers it.

Then the **Write** tab, where the post's text goes, with a live preview beside it. The text is written in
**Markdown**, which is easy: plain text with a few simple symbols. Say that in a sentence, show a heading and a bit of
bold in their own post, and tell them that if they ever want help learning Markdown, they can ask you. Say it plainly, without apology: the
Studio edits Markdown with a live preview. Many writers write in Google Docs or Claude and bring
it in: they can ask you to bring a document in, and you only format, never rewrite. **Save** (or Cmd+S) saves the file.

Mention **Pages**, **Series** and **Site** (name, menu, footer, fonts and colours) as tabs they'll use later.

## 3. Diagrams (the showpiece)
Claude Code on their own machine, using their own Claude plan, draws a diagram of a paragraph in
the site's fonts and colours. Walk them through it one step at a time:

1. In the Studio, open their post and the **Write** tab. **Select a paragraph** that describes a
   process, a comparison or a set of parts (drag across it with the mouse).
2. Click **Make diagram**, the button at the top right of the editor, next to **Copy for
   newsletter**. It stays greyed out until some text is selected (hovering explains this).
3. A window opens. Under **Format**, leave **Diagram** selected (boxes, labels and arrows, for ideas and
   comparisons); the other choice, **Entity relationship diagram**, is for tables and how they relate. The
   **Instructions** box is optional: anything that steers the drawing (what to emphasise, how many boxes, which
   way it should read). Click **Generate**.
4. Wait: it says "Claude Code is drawing… this can take a minute or two", and there's a **Cancel**
   button. The diagram then appears in the window.
5. To change it, type what they want in **What to change** ("make it flow top-down", "use three boxes")
   and click **Make this change**. Each attempt becomes a version tab (v1, v2, ...) they can switch between.
   **Preview as published** shows the final picture as readers will see it.
6. When it looks right, check **Folder**, **File name**, **Alt text** (a short description for
   screen readers) and **Caption**, then click **Save diagram**. **Folder** is just a name for a group of
   related diagrams, inside `diagrams/` in their content folder. It's filled in for them (the folder
   their other diagrams use, or one named after the post) and created if it doesn't exist, so they can
   leave it. **File name** and the text boxes are filled in from Claude's answer. That writes the diagram as a file in
   their `content/diagrams/` folder and adds a `::diagram` line after the paragraph. Then they
   **Save** the post as usual (Cmd+S). To see it, they scroll to that paragraph in the **preview** on the
   right of the editor: the diagram now sits inline there, styled as it will be on the site.
   Closing the window before saving throws the versions away (it asks first).

**The watermark.** Say what it is, since they've not met the word: a small logo stamped in the corner of
every diagram picture, so the diagram still carries their name when someone shares or copies it. It
only appears if they've set one (**Site**, **Images**, **Watermark**, a picture file in `content/assets/`);
by default there is none. Claude is told to leave that corner empty so the logo never covers anything.

**Size.** Diagrams are drawn on a canvas 1600 pixels wide, in a 16:9, 4:3 or 1:1 shape (Claude picks what
suits the diagram), with 64 pixels of space around the edge; the saved picture is cropped to its content,
and the site shows it at the width of the text column. To change this for one diagram, they say so in the
**Instructions** box ("make it square") or in **What to change**. To change it for all, edit the `canvas:` part
of `diagram-style.yml` (`width`, `aspect_ratios`, `padding`; the file lists the defaults as comments); you
make the edit when they ask.

**Their diagram style guide.** Diagrams follow a style guide so they all look like the same publication.
Two places control it: the site's **Theme** (Site tab: font, text colour, main accent colour) and
`content/diagram-style.yml`, a short commented file with the diagram-only choices (background colour, an
optional second colour for telling two groups apart, and whether content sits centred or to the left). To
make it their own, they change the Theme in the Studio, and ask you to edit `diagram-style.yml` in
plain words ("make the background white and add a second colour"); you change only that file and show
them the change. Say that it applies to diagrams made or refined from then on; diagrams they've already
made keep their look until refined.

Explain: nothing is changed until they click Save diagram; the diagram is a file in their folder
with its Git history; publishing turns it into a picture. To change one later, put the cursor on its
`::diagram` line: the button becomes **Refine diagram**. If generating fails, check Claude Code is
installed and signed in and that Chromium was installed (setup stage 2). There's also a link at the bottom of the left column to copy the prompt for Claude Design if they prefer to draw it there. The save fields (folder, file name, alt text, caption) are in a row under the preview.

## 4. Update site, then look
Click **Update site**: it shows what will change, asks, then sends it. Open the post at
http://localhost:3000 to see the diagram, image and formatting as readers will. Explain
that "Update site" sends changes to their Supabase and commits them to their folder's Git
history, and that nothing is on the internet for anyone else yet.

## 5. Copy for the newsletter
Open the post's **Copy for newsletter**. **Full post** copies the whole post as clean
formatting to paste into a new post in their newsletter provider's editor (title and subtitle have their
own Copy buttons). The paste has been **checked with Substack's editor**; other editors, such as Beehiiv's, may handle some
formatting differently, so if theirs isn't Substack, have them paste it and look together, and say what changed; **Teaser** is a short blurb with the summary, a diagram and a link. Read
the dialog's warnings to them.

**The Copy body button is grayed out until a Site address is set** (Site tab, General). The email's links (to the post, its
pictures and diagrams) have to point to their real site, so the Studio won't copy a body with nowhere to link. Tell them
this **before** they look for the button, so a grayed-out button doesn't look like a bug. The title and subtitle Copy buttons
work without it. Then:
- If they **already know the domain they'll use** (for example `https://yourname.com`), they can type it into **Site address**
  and Save now; the button comes alive. It's only a setting: it doesn't connect the domain, and they can change it any time.
  Remind them, in a sentence, that it should be the address they'll really use.
- If they **don't have a domain yet**, don't make one up and don't use `localhost`. Show them the dialog as it is, say the
  button comes alive once they set a Site address (usually when the site goes online), and move on.

## 6. The newsletter signup (how it works today)
Semipress doesn't send newsletters or keep a subscriber list yet: the newsletter stays with their provider (Substack, Beehiiv,
Ghost, Mailchimp, another). The site's signup box (on the home page and under every post) takes an email and sends the
reader to the writer's signup page with it filled in, so they finish there. To turn it on, they paste their provider's
signup address into **Site, Newsletter, Subscribe URL** in the Studio; with none set, the box is hidden. Ask for **their** address
(a Substack one looks like `https://yourname.substack.com/subscribe`; others differ), and don't invent one.

The box works with any provider whose signup page accepts the reader's email in the address (`?email=...`). That's **tested with
Substack**. For another provider, test it together: add `?email=test@example.com` to their signup address in a browser and see
whether the email appears filled in. If it does, great. If it doesn't, the box still sends readers to the right page; they'll just
type their email again there. Say that plainly.

Offer the alternative in one sentence: instead, they can paste their provider's own embed code into a page or post (if it gives
one), but that form can't be styled to match the site. Don't push either; ask which they prefer and help set it.

## 7. What it can't do yet, and what's coming
Say this plainly, as a list: no comments, no paid subscriptions or memberships, no
sending newsletters from Semipress, one author, and the site only runs on their computer
until they put it online (that needs a hosting account such as Netlify; a later step, not today). In
development as add-ons ("extensions"): comments, testimonials, sponsorships, paid video,
payments with Stripe, and newsletters sent from Semipress. Nothing is promised for a date.
They can also ask you to build features of their own. Tell them: build it as an extension in
a separate repository of their own (installed with `semi extension add`) and leave the downloaded
`semipress/` folder as it is; if they need to change Semipress's own code, make a fork of it on
GitHub and work there, taking updates by merging from the original, because edits made straight in
the downloaded folder will make `semi update` stop.

## 8. Updates
Semipress keeps getting updates, and they choose when to take them. To hear about them:
on https://github.com/semipress/semipress click **Watch**, then **Custom**, tick
**Releases** (needs a free GitHub account), or follow
`github.com/semipress/semipress/releases.atom` in any feed reader. To update, they say
"update Semipress" and you follow `semipress/.claude/skills/semipress-update/SKILL.md`.
Updates never touch their writing, settings or keys. The one thing that can get in the way is
changes made to Semipress's own code, which is why custom features belong in extensions.

## Finish
Ask what they thought and what was unclear. Then offer the other path: "Want to get your
site ready next (bring over all your posts, your privacy policy and terms, your About page and the look)?"
If yes, follow `semipress/.claude/skills/semipress-site-prep/SKILL.md`.
