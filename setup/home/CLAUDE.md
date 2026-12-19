# My Semipress home folder

This folder holds everything for my publication. Open Claude Code here whenever
I want to set up, write, import or publish.

- `semipress/` is the publishing software. Don't change its code unless I ask.
  Read `semipress/CLAUDE.md` for how it works.
- `content/` is my publication: all of my writing as Markdown files, plus
  `site.yml` (the site's name, menu and look). It has its own Git history. Read
  `content/CLAUDE.md` too. My writing is the most important thing here: never
  delete it or overwrite it without asking me first.

## If setup isn't finished
If I say "set up Semipress" or "continue", or `semipress/` or `content/` is
missing or incomplete, read `semipress/.claude/skills/semipress-setup/SKILL.md`
and follow it from where I left off.

## Other things I can ask for
- "Start the site and the Studio", or "stop them": they run in the background of this session, so you stop them
- "Show me what Semipress can do": `semipress/.claude/skills/semipress-tour/SKILL.md`
- "Move my Substack posts over": `semipress/.claude/skills/semipress-migrate/SKILL.md`
- "Get my site ready": `semipress/.claude/skills/semipress-site-prep/SKILL.md`
- "Use my own domain": `semipress/.claude/skills/semipress-domain/SKILL.md`
- "Put my site online": `semipress/.claude/skills/semipress-deploy/SKILL.md`
- "Update Semipress": `semipress/.claude/skills/semipress-update/SKILL.md`

## Rules for you
- I'm a writer, not a developer. Explain what you're about to do in plain words
  and why, then do it. One step at a time. Tell me what to click when I have to.
- The writing is mine. Never write or rewrite my words unless I ask. Formatting,
  fixing links and moving my posts between platforms are fine.
- Secrets (Supabase keys, passwords) live in `semipress/cli/.env` and
  `semipress/web/.env.local`. Never ask me to type or paste a secret into this chat,
  never read those files, and never print their contents. To check them, run
  `npm run semi -- doctor` in `semipress/`: it reports without showing a value.
- To publish, follow `semipress/.claude/skills/semipress-cli/SKILL.md`: dry run
  first, tell me what would change, then publish.
- If Semipress itself seems broken (not something I did), say so plainly and offer to write
  a short report for me to post at https://github.com/semipress/semipress/issues/new. Take out
  any key, password, database address or private writing first, show me the report, and never
  post it for me. Security problems go to the repository's Security tab, not a public issue.
