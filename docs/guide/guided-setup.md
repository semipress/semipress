# Guided setup and the skills

Semipress is set up and run by talking to Claude Code. Claude Code follows written instructions, called **skills**, that come with Semipress. Each skill covers one job, explains each step in plain language, and does the technical part for you. This page describes what each one does, so you know what to ask for. To start from nothing, follow [Getting started](../getting-started.md).

A few promises apply to every skill:

- **You type your own keys.** Claude never asks for a password or key in the chat and never reads the files where yours live. You paste them into a file yourself, and Claude checks them with a command that names a setting but never shows its value.
- **Your words stay yours.** Skills change formatting, never your wording.
- **One step at a time, and resumable.** If you stop, open Claude Code in the same folder and say what you were doing, for example "continue setting up Semipress". It works out where you were.
- **If Semipress itself seems broken**, Claude says so and offers to write a short report for you to post on GitHub. It leaves out your keys and your writing, and you post it yourself.

## The skills

| Say something like | What it does |
| --- | --- |
| "Set up Semipress" | **Setup.** Checks your computer has Git and Node.js (22.9 or newer) and installs what's missing. Downloads Semipress into a `semipress` folder inside your own folder. Helps you create your free Supabase database, and has you put its keys in two settings files. Creates the database tables. Asks your publication's name and your author name, then creates your content folder with its own Git history. Brings in one of your published posts, publishes it, and starts the site and the Studio on your computer. Works on a Mac or a Windows PC. |
| "Show me what Semipress can do" | **Tour.** A hands-on walkthrough using your own post: why Semipress is built the way it is, the Studio, making diagrams, suggested search text, copying a post for your newsletter, how the Subscribe button works today, an honest list of what Semipress can't do yet, and how updates work. Recommended first. |
| "Get my site ready" | **Site preparation.** Helps you make the site look like yours (you do this in the Studio), puts in your own privacy policy and terms (from templates you review and edit in the Studio), leaves your About page for you to write in the Studio, brings over your older posts if you want, and backs up your writing to a private GitHub repository. |
| "Move my Substack over" | **Migration.** Brings over your free posts from the public archive and keeps the links between them. Then, if you want, uses Substack's export for paid posts (kept as drafts, never published), exact dates and drafts. Ends with a plain report of what didn't come across. See [Moving from Substack](../moving-from-substack.md). |
| "Put my site online" | **Deploy.** Asks two questions, then helps you pick Netlify, Railway or Vercel and walks you through it. Netlify and Railway send the site from your computer with their own command; Vercel builds from a private copy of the code on your GitHub. The host needs two public settings, then Claude checks the live site. Other hosts are described in [deploy/README.md](../../deploy/README.md) and work by hand. |
| "Use my own domain" | **Domain.** Adds your domain on the host, releases it from Substack, changes the DNS records, sets your site's address and previous-site address, then runs `semi check-site` to confirm your own site is the one answering. |
| "Update Semipress" | **Update.** Checks for a new version, tells you what's in it, asks, then updates safely. Your writing, settings and keys are never touched. |

## What isn't covered

- **Linux.** Setup is written for Mac and Windows. The Windows steps are written and automatically tested, but haven't been run end to end on a real Windows PC yet.
- **Hosts other than Netlify, Railway and Vercel.** Cloudflare and any server that runs Node are described, but have no guided skill.
- **No writer has used these skills end to end yet.** If a screen on a website doesn't match what Claude says, tell it what you see: the skills are written to ask rather than guess.
