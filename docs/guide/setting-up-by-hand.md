# Setting up by hand

This page is for someone comfortable in a terminal. Most writers should use [Getting started](../getting-started.md) instead, where Claude Code does all of this and explains each step. If you'd rather do it yourself, or hand this page to your agent and work through it together, these are the steps.

You need Node.js 22.9 or newer, Git, and a free [Supabase](https://supabase.com)
project. (If a command stops with `bad option: --env-file-if-exists`, your
Node.js is older than 22.9: install a current one from https://nodejs.org.)

**1. Clone and install.**

```bash
git clone https://github.com/semipress/semipress.git
cd semipress
npm ci
npx playwright install chromium   # renders diagrams to PNG
```

**2. Set up the database.** After step 3 below (your credentials), run
`npm run semi -- migrate`. It creates the tables in your Supabase project and
remembers what it applied, so updating later is the same command. If something
doesn't work at any point, run `npm run semi -- doctor`: it checks your setup and
tells you what to fix.

**3. Add your credentials.** Copy `cli/.env.example` to `cli/.env` and
`web/.env.example` to `web/.env.local`, then fill in the values. Each example
file says where to find them. Both real files are gitignored.

**4. Create a content folder.** Keep it outside this repo, for example
`~/my-publication`. The smallest one that publishes is a `site.yml` and one post:

```yaml
# ~/my-publication/site.yml
site_title: My Publication
hero:
  headline: Notes on things I'm learning
  subheadline: A new post every week      # the publication description, under the headline
nav:
  - label: About
    href: /about
creator_bio: I write about what I build.  # optional, Markdown
subscribe_url: https://yourname.substack.com/subscribe   # optional: shows a Subscribe button
```

```text
---
title: Hello, world
slug: hello-world
status: published
---

My first post.
```

Save the post as `~/my-publication/posts/hello-world/post.md`. Run
`npm run semi -- schema` to see every field you can add.

**5. Check, then publish.** From the repo root:

```bash
npm run semi -- publish --content-dir ~/my-publication --dry-run
npm run semi -- publish --content-dir ~/my-publication
```

The dry run validates everything and lists what would change without writing
anything. Expect:

```
site: site (would sync)
post: hello-world (would sync)

Dry run: 2 item(s) would sync, 0 unchanged. Nothing was written.
```

The second command publishes them.

**6. Run the site.**

```bash
cd web
npm run dev
```

Open http://localhost:3000 to see your homepage and post.

**7. Write in the Studio.**

```bash
npm run semi -- studio --content-dir ~/my-publication
```

A local editor for posts: a form for the details, a Markdown body with a live
preview, and an **Update site** button. See
[The Studio](the-studio.md).

`npm run semi -- <command>` is how you run the `semi` CLI from this repo, so
wherever the docs or `--help` say `semi publish`, type
`npm run semi -- publish`. It loads `cli/.env` for you. See
[The `semi` CLI](the-semi-command.md) for what the output means.

## Using Claude Code

Semipress is built to be run with [Claude Code](https://claude.com/claude-code).
Open this repo in Claude Code and ask in plain language, for example "do a dry
run of my content folder at ~/my-publication, then publish it if it looks
right". The repo's
[`semipress-cli` skill](../../.claude/skills/semipress-cli/SKILL.md) tells Claude
the commands, the safe dry-run-first workflow and how to read the results, and
[`CLAUDE.md`](../../CLAUDE.md) gives it the project's rules. The same goes for setup:
Claude can walk you through steps 1 to 7 above and explain anything that fails.

## For developers: using `semi` with agents

The `semi` CLI (in `cli/`) is agent-friendly: every command supports
`--json` for machine-readable output and `--help` for usage, `semi publish`
supports `--dry-run` to preview changes before writing anything, and
failures exit with a distinct code per failure type (bad input, invalid
content, missing config, network error, conflict) instead of a bare `1`.
Run `semi schema --json` to get the content model (required fields,
directives, reserved slugs) without reading any docs.

If you're Claude Code working in this repo, see
[`.claude/skills/semipress-cli/SKILL.md`](../../.claude/skills/semipress-cli/SKILL.md)
for the full command reference, JSON shapes, exit codes, and the
recommended dry-run-then-publish workflow.
