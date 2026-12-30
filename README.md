<p align="center"><img src="docs/images/logo.svg" alt="Semipress" width="88" height="88"></p>

<h1 align="center">Semipress</h1>

<p align="center"><strong>Semipress is a free, open-source publishing toolkit every writer deserves.</strong></p>

Semipress is a publishing toolkit for writers. You write in an editor that runs on your
computer, Claude helps around the writing (diagrams from your own words, search
descriptions), and Semipress turns your files into a fast website with your own design,
backed by a database that belongs to you. It's built for writers who want their own web
home instead of a page on a platform such as Substack, WordPress or Beehiiv, and who may
want to keep sending their newsletter from the provider they already use. A Subscribe
button on your site sends readers to that provider's signup page, and posts you bring over
can keep their addresses.

Free and open source. **Ready to try it?** [Set it up with Claude](#start-here-set-it-up-with-claude).

![The Semipress Studio: a sample post in Markdown on the left, the page as readers will see it on the right](docs/images/studio.png)

*The Studio, a writing app that runs on your computer: write on the left, see the page
as readers will on the right.*

### From a first line to a published post

Writing a post, then sending it to your site, in the Studio (the sample publication here is
made up):

![Writing a post: Markdown on the left, the page as readers will see it on the right](docs/images/studio-write.png)

*Write in plain Markdown on the left. The right side is the page as readers will see it.*

![The Update site dialog listing the one new post it will send](docs/images/studio-update-site.png)

*Update site shows exactly what will change before anything is sent.*

![The Site updated confirmation, with the post now live](docs/images/studio-updated.png)

*Done. The post is live, and your files stay the original.*

## Why it's built this way

- **You own your writing.** Every post is a file on your computer, with its history
  kept in Git. The website only shows a published copy, and the copy only ever flows
  one way, from your files to the site.
- **You own your site.** Your own database (a free [Supabase](https://supabase.com)
  account), your own design, your own addresses. No platform decides what happens to it.
- **Keep your newsletter where it is.** Your newsletter provider (Substack, Beehiiv or
  another) can keep sending the emails. Semipress gives you a better home for the writing
  around them.
- **Your site keeps AI training crawlers out.** Search engines are let in; GPTBot,
  ClaudeBot, Google-Extended and CCBot are asked to stay away. Reputable crawlers follow
  the request, and it can't stop one that ignores it.
- **Make it yours.** Semipress is open source, and Claude can build features you describe
  as extensions. The extension system is new and may still change.
- **Claude helps around the writing, never in it.** It sets Semipress up with you, makes
  diagrams from text you select, suggests search descriptions and prepares a post for
  pasting into your newsletter. It runs on your own Claude plan, does nothing until you
  say so, and never writes or rewrites your words.

## What you can do today

- Write and edit posts, pages and series in the Studio, with a live preview.
- Bring your existing posts over with their pictures: from Substack (one post or the
  whole archive) or from any public web page, such as a WordPress or Beehiiv post.
  Substack has the most polished support; other pages are read in a generic way and may
  need tidying.
- Make diagrams from a selection of text, in your own colours and fonts.
- Get suggested descriptions, summaries and topics for search and AI tools. Nothing is
  saved until you choose.
- Copy a post in a form that pastes cleanly into your newsletter editor (checked with
  Substack's; other editors may differ).
- Change the site's look (fonts, colours, menu, footer) without touching code.
- See which posts get read, with a cookieless analytics tool of your choice (Plausible,
  Umami, Fathom, Simple Analytics or Cloudflare). Semipress doesn't count visits itself.
- Rename a post or page and the old address keeps working.
- Put the site online on Netlify, Railway or Vercel, guided by Claude.

## What it can't do yet

Semipress is early. Not built yet: comments and reader accounts, a rich-text editor
(posts are Markdown today), sending newsletters from your own site, and Linux setup. A guided custom
domain cutover exists but is still being tested. Windows setup is written and its automated tests pass, but it hasn't been run end to end on a real Windows PC yet, so expect rough edges. The plan is in
[`roadmap.md`](roadmap.md).

## Start here: set it up with Claude

You don't need a technical background. You need a Mac or a Windows PC, a free
[Supabase](https://supabase.com) account (it holds your site's published copy,
and it's yours) and [Claude Code](https://claude.com/claude-code), which needs a Claude
plan that includes it (check Anthropic's current plans).

**What it costs:** Semipress is free. You pay for your own services. Supabase, Netlify and
GitHub have free plans with limits, and each has its own terms: for example Vercel's free
plan is for non-commercial sites, and Railway's free trial ends. Read the current terms of
whatever you choose, especially if your site will earn money.

1. Make an empty folder named after your publication, for example `The Quiet Desk`,
   in your **home folder** (the one named after you in Finder's sidebar), not in
   Documents or Desktop: those are often synced to iCloud, which doesn't suit a
   folder full of software. Everything for your publication will live in it.
2. Open Claude Code in that folder. The easiest way is the Claude app: open it, click
   **Code**, choose **Local**, then **Open folder…** and pick your empty folder.
   Or, in Terminal (Cmd+Space, type "Terminal"), type `cd ~/"The Quiet Desk"` (with
   your folder's name, in quotes), press Enter, then type `claude` and press Enter.
   If you use Claude Code inside an editor such as VS Code, open the folder there
   instead (File, then Open Folder).
3. Paste this and press Enter:

> I'm a writer, not a developer, and I want to set up Semipress, an open-source
> publishing tool, on my computer. This folder is empty and is where everything will
> live. Download Semipress from https://github.com/semipress/semipress.git into a
> folder called `semipress` here (if Git isn't installed, tell me how to install
> it). Then read `semipress/.claude/skills/semipress-setup/SKILL.md` and follow it
> with me, one step at a time, in plain language. Never ask me to type or paste a
> password or key into this chat: I'll put those in a file myself.

Claude walks you through it: it installs what's needed, you create your Supabase
project and paste its keys into a file yourself (Claude never sees them), and it
brings over one of your published posts so you can see it on your own site, with
the Studio to edit it. Nothing goes on the internet yet. (Some files Claude adds have
names starting with a dot, which Finder hides; press Cmd+Shift+. in a Finder window to
see them.) If you stop halfway, open Claude Code in the same folder and say "continue
setting up Semipress".

## After setup

Open Claude Code in the same folder and ask for any of these:

- **"Show me what Semipress can do"**: a hands-on tour using your own post, including
  what it can't do yet.
- **"Get my site ready"**: bring over all your posts, put in your own privacy policy and
  terms, write your About page, set the look, and back up your writing.
- **"Put my site online"**: Claude helps you pick between Netlify, Railway and Vercel and walks
  you through it (you'll need an account with the one you choose; read its current terms for
  businesses and paid publications first). Other hosts (Cloudflare, any server that runs Node) are
  described in [deploy/](deploy/README.md).
- **"Update Semipress"**: check for a new version and update safely. Your writing,
  settings and keys are never touched.

If something in Semipress itself seems broken, Claude will offer to write a short report
for you to post at [github.com/semipress/semipress/issues](https://github.com/semipress/semipress/issues).
It leaves out your keys and your writing, and you post it yourself.

**Prefer to read the whole path first?** See [Getting started](docs/getting-started.md)
and, if you're moving a publication over, [Moving from Substack](docs/moving-from-substack.md).

## How the pieces fit

Your files (the content folder on your computer) are the original. The **Studio** edits
them. The **`semi` command** copies them, one way, into your **Supabase** database and
image storage. The **website** reads that copy. Extensions can add features, such as a
shop, without growing the core. The full guide to using Semipress is
[`documentation.md`](documentation.md).

## For developers and contributors

- [`documentation.md`](documentation.md) is the map of the full guide (the pages are in `docs/guide/`), including
  [setting up by hand](docs/guide/setting-up-by-hand.md) without Claude.
- [`CLAUDE.md`](CLAUDE.md) holds the rules every publication shares (non-negotiables,
  stack, the content folder).
- [`docs/internal-notes.md`](docs/internal-notes.md) explains how the parts are built
  and how to run the tests; design specs are in [`docs/specs/`](docs/specs/).
- [`roadmap.md`](roadmap.md) lists deferred work and
  [`docs/launch-checklist.md`](docs/launch-checklist.md) what's left before a public launch.
- The code: `cli/` (the `semi` command), `web/` (the public site), `studio/` (the local
  editor), `supabase/migrations/` (the database), `packages/` (shared packages).

## License

[MIT](LICENSE). The license covers this repository's code. Content in a
publication's own content folder (posts, diagrams, images) belongs to its
author. The "Semipress" and "Semitechnicals" names and logos are not licensed for reuse: a fork or a
product built on this code needs its own name and logo.

Contributions are accepted under the same license, with a DCO sign-off on each
commit. See [CONTRIBUTING.md](CONTRIBUTING.md), the
[Code of Conduct](CODE_OF_CONDUCT.md) and the [security policy](SECURITY.md).
