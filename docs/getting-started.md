# Getting started with Semipress

This page takes you from nothing to your own site running on your computer, with one
of your posts on it. It then shows you how to put the site online. You don't need any
technical background: **Claude Code does the technical steps and explains each one in
plain words.** You make a few accounts and decisions, and you type your own keys into
a file yourself.

Semipress is early. Setup is written for Mac and Windows. The Windows steps are written and automatically tested, but haven't been run end to end on a real Windows PC yet, and the guided hosting steps and the automatic Supabase project creation haven't been used by another writer yet. If a screen doesn't match what's written here, tell Claude what you see; it's built to ask rather than guess.

## What you'll have at the end

- **A folder of your writing** on your computer: ordinary files, with their history
  kept in Git. This is the original of everything you publish.
- **Your own database** in a free Supabase account in your name. It holds the
  published copy that your site reads.
- **Your own site**, running on your computer first, and online when you choose.
- **The Studio**, a writing app on your computer where you edit posts and see them as
  readers will.

Nothing goes on the internet until you say so.

## What you need

- A **Mac** or a **Windows 10 or 11 PC**.
- **Claude Code** and a Claude plan that includes it
  ([claude.com/claude-code](https://claude.com/claude-code)). Semipress is set up and run
  with it, and it works on your own plan: no separate key needed.
- A free **Supabase** account ([supabase.com](https://supabase.com)). You'll make it
  during setup.
- Optionally, **the link to one post you've already published**, to bring over as your
  first post. Leave it out and you'll get a sample post instead.

## The quick start

1. **Make an empty folder** named after your publication, for example `The Quiet Desk`,
   in your **home folder** (the one named after you), not in Documents or Desktop.
   Those are often synced to iCloud or OneDrive, which doesn't suit a folder full of
   software. Everything for your publication will live in it.
2. **Open Claude Code in that folder.** The easiest way is the Claude app
   ([claude.com/download](https://claude.com/download)): open it, click **Code**, choose
   **Local**, then **Open folder…** and pick your empty folder. Or, on a Mac, in
   Terminal: `cd ~/"The Quiet Desk"` (your folder's name, in quotes), then `claude`; on
   Windows, in PowerShell: `cd "$HOME\The Quiet Desk"`, then `claude`. In an editor such
   as VS Code, open the folder there instead.
3. **Paste this and press Enter:**

> I'm a writer, not a developer, and I want to set up Semipress, an open-source
> publishing tool, on my computer. This folder is empty and is where everything will
> live. Download Semipress from https://github.com/semipress/semipress.git into a
> folder called `semipress` here (if Git isn't installed, tell me how to install
> it). Then read `semipress/.claude/skills/semipress-setup/SKILL.md` and follow it
> with me, one step at a time, in plain language. Never ask me to type or paste a
> password or key into this chat: I'll put those in a file myself.

If you stop halfway, open Claude Code in the same folder and say **"continue setting up
Semipress"**. It works out where you were and carries on.

## What happens, stage by stage

You don't need to memorise this. It's here so you can see the whole path before you
start, and know what you're being asked to do and why.

**1. Tools.** Claude checks your computer has Git (it keeps the history of your files)
and Node.js (what runs the site). If one is missing it installs it, and your computer
may ask "Do you want to allow this app to make changes?" Say yes: it's installing
software. You'll then be asked to close Claude Code and open it again in the same folder
so it can find the new tool. This is the step people find most confusing; it's normal.

**2. Semipress itself.** Claude downloads Semipress into a `semipress` folder inside
yours and installs what it needs, which takes a few minutes. It also adds a notes file
and a safety setting that stops Claude reading the files where your keys will live.
(Some of these files start with a dot and are hidden by default. On a Mac, press
Cmd+Shift+. in Finder to see them. Nothing is wrong if you can't.)

**3. Your database.** You sign up at Supabase, which stores the published copy of your
site. It's your account and your project; Semipress doesn't host anything for you.
Claude can create the project for you if you make one access token and paste it into a
file yourself. When you make it, Supabase asks what the token may do and starts at
"No access", so Claude tells you what to pick: for the resource access, **Organization**, then select your
organization in the list (not Project, because a Project token has to name a project that already
exists and yours doesn't yet), and the **Full access** preset, with the shortest expiry.
That is broad (the token can do anything on your Supabase account), so it's used once and
**you must delete it as soon as your project exists**; Claude asks you to and waits.
"Read-only" isn't enough, because creating a project needs write access.
It uses the token once and you then delete it. Or you can make the
project by hand in Supabase with Claude telling you what to click.

**4. Your keys, typed by you.** Semipress has two settings files, one for the publisher
and one for the website. Claude opens them and tells you exactly which value goes
where. **You paste the keys in yourself. Claude never asks for them in the chat, never
reads those files, and only checks them with a command that names a setting and never
shows its value.** If you paste a key into the chat by mistake, Claude will tell you
not to, and carry on. Once you've saved the two files (Cmd+S on a Mac, Ctrl+S on Windows)
you can close them: the settings stay saved on your computer, and nothing is lost by
closing.

**5. The database tables.** One command creates Semipress's tables in your project.

**6. Your publication.** Claude asks what your publication is called and what name
should appear as the author, then creates your content folder, with its own Git
history that stays on your computer.

**7. Your first post.** If you gave a link, Claude brings that post over with its
pictures and tells you what it left out (buttons, subscribe forms, embeds, videos
uploaded straight to a platform). Only formatting is converted: **your words are never
changed.** This is for your own writing only.

**8. A look at it.** Claude publishes to your database and starts your site and the
Studio on your computer. You open them in your browser. The site is what readers will
see; the Studio is where you edit.

**9. What next.** Claude recaps what you just learned (working with a coding agent, what
runs on your computer and what's online, how a post gets from a file to your site, keys,
and version history), since the same ideas apply to anything else you build this way. Then
it offers a **tour** of what Semipress can do (and can't yet), and a
**get-the-site-ready** pass, covered below.

## After setup: ask for what you want

Open Claude Code in the same folder at any time and ask for any of these in your own
words:

- **"Show me what Semipress can do."** A hands-on tour using your own post, including
  what it can't do yet.
- **"Get my site ready."** Make the site look like yours (in the Studio), put in your own
  privacy policy and terms (you review and edit them in the Studio), write your About page in the
  Studio, bring over your older posts if you want, and back up your writing to a private GitHub
  repository.
- **"Put my site online."** See the next section.
- **"Start the site and the Studio"** and **"Stop the site and the Studio."** You can
  also do both yourself, see below.
- **"Publish my changes."** Copies what you've written to your database so the site
  shows it. The Studio has an **Update site** button for the same thing.
- **"Update Semipress."** Checks for a new version and updates safely. Your writing,
  settings and keys are never touched.

## Starting and stopping the site and the Studio yourself

The site (what readers see) and the Studio (where you write) run on your computer only while
they're started, so after a restart you start them again. You can ask Claude, or do it
yourself. Each runs in a **terminal**, the text window where you type commands (Terminal on a
Mac, PowerShell on Windows, or the terminal panel in an editor like VS Code). Open one in your
`semipress` folder, which sits inside the folder named after your publication. For example, on a
Mac: `cd ~/"The Quiet Desk"/semipress`; on Windows: `cd "$HOME\The Quiet Desk\semipress"`.

| To | Type | Then open |
| --- | --- | --- |
| Start the site | `npm run dev -w @semipress/web` | http://localhost:3000 |
| Start the Studio | `npm run semi -- studio --content-dir ../content` | http://localhost:4000 (it opens itself) |
| Stop one | Click its window and press **Ctrl+C** (also on a Mac) | |
| Stop both | `npm run semi -- stop` in any window | |

Type the two dashes, a space, then the word: `npm run semi -- stop`, not `npm run semi --stop`. Without that
space, npm says "Unknown cli config" and shows a list of commands instead of stopping anything.

Each one keeps its terminal window busy while it runs, so use **two windows**. Stopping loses
nothing: your writing is saved in files, and the site shows what you last updated.

## Putting the site online

Setup leaves your site on your computer. Putting it online means giving it to a host,
a company that serves your site to readers. Claude helps you choose from three, and
walks you through your pick:

| Host | Good to know |
| --- | --- |
| **Netlify** | Has a free plan, and no GitHub account is needed. Check its current limits and terms. |
| **Railway** | About $5 a month, always on, no allowance that pauses the site. No GitHub needed. |
| **Vercel** | Simple, but its free plan is for non-commercial sites only. Needs a GitHub account. |

Prices and limits change, so Claude sends you to each host's own pricing page rather
than quoting them. Read the host's current terms before relying on a plan for a site
that earns money. The guided hosting steps are new and haven't been used by another
writer yet, so expect to tell Claude what you see on screen.

What goes online is **only the site**. Your writing and the Studio stay on your
computer. The site's code holds no writing and no keys; it needs only two values, both
safe to show: your database's web address and its public key.

Your own domain (for example `yourname.com`) comes after that. If you're moving from
Substack, see [Moving from Substack](moving-from-substack.md). Say **"use my own
domain"** to Claude.

## Without an agent

It's possible to set Semipress up by hand, but it's not the intended way. The
[full guide](guide/setting-up-by-hand.md) has the steps.

## If something goes wrong

- **Say what you see.** Tell Claude what the screen or message says. It's meant to read
  the message, explain it plainly and fix it.
- **`npm run semi -- doctor`** checks your setup and names anything that's wrong, with
  a fix. Claude runs it for you.
- **If Semipress itself seems broken**, Claude will say so and offer to write a short
  report for you to post at
  [github.com/semipress/semipress/issues](https://github.com/semipress/semipress/issues).
  It leaves out your keys and your writing. You read it first and post it yourself.

## Where to go next

- [Moving from Substack](moving-from-substack.md), if you're bringing a publication over.
- [How Semipress works](guide/how-it-works.md) and the rest of the guide, for everything Semipress can do.
- The [roadmap](../roadmap.md), for what's planned and what isn't built yet.
