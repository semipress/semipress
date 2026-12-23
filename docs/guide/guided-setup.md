# Guided setup and the skills

For a writer with no technical background, setup is a conversation with Claude
Code. The README's "Start here" has a prompt to paste into Claude Code opened in an
empty folder; it downloads Semipress and follows the repo's
`.claude/skills/semipress-setup/SKILL.md`, one step at a time:

1. Check the tools (Git, Node.js 22.9+), with plain instructions to install them.
2. Download Semipress into `semipress/` in the writer's **home folder** (the folder
   Claude Code is open in, which they make in their macOS home folder and name after their publication) and copy in `setup/home/`: a `.claude/settings.json`
   that blocks reading `.env` files, and a `CLAUDE.md` of notes for the agent. The
   writer restarts Claude Code in that folder so the setting is active.
3. The writer creates their own Supabase project and types its keys into
   `semipress/cli/.env` and `semipress/web/.env.local` themselves: the agent never
   asks for a secret in the chat and never reads the files. `semi doctor` checks
   them without showing a value.
4. `semi migrate` creates the tables.
5. Two questions (publication name, author name), then `semi init` creates
   `content/` beside `semipress/`, with its own Git history.
6. The writer pastes the link to one of their own published posts and
   `semi import` brings it in (a placeholder post if they have none).
7. `semi publish`, then the site (http://localhost:3000) and the Studio start.
8. A last `semi doctor`, then two paths are offered (each is its own skill, and the
   writer can do either, in any order, now or later):
   - **A tour** (`semipress-tour`, recommended first): why Semipress is built this way (the Studio is the writer's dashboard and runs only on their computer, the writing is files they own, the site reads a copy in their own database, and both run locally until they host the site), the Studio, making diagrams,
     Suggest metadata and the AI-readable copies, Copy for the newsletter, how the
     newsletter signup works today (a Substack signup address in `site.yml`; Substack's
     own embed only as pasted HTML), an honest list of what Semipress can't do yet
     and what's planned, and how updates work.
   - **Move the Substack posts over** (`semipress-migrate`): the free posts from the public archive, links between
     them kept, then (optionally) Substack's export for paid posts and drafts, and a plain report of what didn't
     come across.
   - **Use their own address** (`semipress-domain`): add the domain on the host, release it from Substack,
     change the DNS records, set the Site address and Previous site address, then `semi check-site`.
   - **Get the site ready** (`semipress-site-prep`): `semi import --all` for the
     whole Substack archive, the privacy and terms templates (put in
     `drafts/legal/` by `semi init`, filled in and moved to `pages/` after review),
     the About page (the writer's own words), the site's look, and a backup of the
     content folder (Time Machine and a private GitHub repository).
   Updating is a third skill (`semipress-update`) on top of `semi update`. Putting
   the site online is a fourth (`semipress-deploy`): two questions pick between Netlify, Railway and
   Vercel, then a file per host walks through it. Netlify and Railway upload the site from the
   writer's computer with that host's command line (no GitHub needed); Vercel builds from a private
   copy of the code on the writer's GitHub (linked to the original so updates still work). Each
   takes two public variables, then a check of the live site. A custom domain is not offered yet.
   Cloudflare Workers and other hosts that run Node are described in `deploy/README.md`; they work by
   hand and have no guided skill.

Each stage is skipped when it's already done, so a writer can stop and say
"continue setting up Semipress". macOS only for now. Design:
`docs/specs/2026-12-11-guided-setup-design.md`.
