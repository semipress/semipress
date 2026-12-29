---
name: semipress-update
description: Use when the writer wants to update Semipress to the latest version, or asks what's new. Checks for updates, explains what's in them, asks, then updates safely. Triggers include "update Semipress", "is there a new version", "what's new in Semipress".
---

# Updating Semipress

Updates bring new features and fixes. The writer decides when. **Never update without asking.**
An update changes Semipress's own files only: never their writing (`content/`), their settings
or their keys.

## Steps
1. From `semipress/`: first note the version they're on, `git log -1 --format='%h, %cd' --date=short` (a short code and the date of the latest change), then `npm run semi -- update --check`. If it says "up to date", say so, **name that version** ("you're on the latest: <date>, <code>") and stop.
2. If an update is available, tell them in plain words what's in it (the list is the change
   titles; summarise, don't just paste) and the latest release name if there is one. The titles
   don't reliably say whether the database changes, so also look (read-only):
   `git diff --stat 'HEAD..@{u}' -- supabase/migrations extensions.json` (from `semipress/`; keep the quotes, Windows PowerShell reads a bare `@{u}` as something else). New
   files under `supabase/migrations` mean the database will be changed too; say so and say what
   it means (their tables get a new addition; their writing is never touched). If you can't tell,
   say that plainly. Also check for the writer's own changes to Semipress's files (read-only): `git status --short --untracked-files=no` from `semipress/`. If it lists any, say so **now**, before asking: an update stops when Semipress's own files have been changed, so see "If something is in the way" below before offering it. Ask: "Want me to update now?"
3. On yes, **stop the site and the Studio first** (the update reinstalls packages, which they
   can break while running). Then `npm run semi -- update`. It updates the files, installs new
   packages if needed, and brings the database up to date. Read the result to them.
   How to stop them: you started them, so you stop them: they're running in the background of this session. Say what you're stopping. If the writer started them themselves in a Terminal window, Ctrl+C in that window stops them; otherwise `npm run semi -- stop` does, on any computer (the site uses port 3000, the Studio 4000). Tell the writer they can always just ask you to "stop the site and the Studio" or "start them again".
4. Start the site and the Studio again (as in setup stage 8).
5. `npm run semi -- doctor --content-dir ../content` and report. Everything green is done. **Say which version they're on now, and from which**: run the same `git log -1 --format='%h, %cd' --date=short` again and tell them "updated from <old date, code> to <new date, code>", plus the release name if there is one. They can quote it if they ever report a problem.
6. **Refresh the home folder's notes.** Setup copied two files from `semipress/setup/home/` into the home
   folder (`CLAUDE.md` and `.claude/settings.json`) and never overwrites them, so an update can leave them
   out of date (a new skill missing from the list, a stronger safety rule). From the home folder, compare:
   `diff semipress/setup/home/CLAUDE.md CLAUDE.md` and
   `diff semipress/setup/home/.claude/settings.json .claude/settings.json`. If they differ, explain in plain
   words what's new, and **ask before changing anything**: the writer may have added notes of their own, so
   add what's new rather than replacing the file, and never remove a safety rule. If the safety settings
   changed, tell them to restart Claude Code in this folder so the new rules apply.

7. **If the site is online** (they followed the deploy skill), the update only reaches the live site
   once it's redeployed, and how depends on the host: on **Vercel** (`git remote -v` shows an `upstream`
   remote for the original and an `origin` that is their own GitHub copy) push with `git push origin main`
   from `semipress/` and Vercel rebuilds by itself (a minute or two); on **Netlify** or **Railway** run the
   deploy command again from `semipress/`. The exact steps are under "Updating later" in
   `semipress/.claude/skills/semipress-deploy/hosts/<host>.md`. Ask before pushing or deploying. If the
   release notes mention a "contract" migration, run `semi migrate --contract` only after the new site is live.

## If something is in the way
- **"You've changed Semipress's own files" or "your own changes":** nothing was changed. Ask
  what they changed and why. Explain that custom features belong in an extension in a separate
  repository of their own (installed with `semi extension add`), or, for changes to Semipress's own
  code, in a fork of it on GitHub updated by merging from the original; updates never touch the
  content folder or extensions. Don't discard or overwrite their changes. To keep
  both, help them (with their agreement) commit their changes on a separate branch and combine them, one
  step at a time, explaining each; if it gets complicated, stop and tell them it's fine to stay
  on their current version until they're ready.
- **Database couldn't be updated:** the files are updated. Run `npm run semi -- doctor`, fix
  what it names (usually a key in `cli/.env`, typed by them, never read by you), then
  `npm run semi -- migrate`.
- **Couldn't reach GitHub:** check their internet and try again.
- **Held-back "contract" migrations:** `semi migrate` holds these back until the site that
  doesn't need the old thing is running. Never use `--contract` unless the release notes say to.

## Keeping up
They can watch https://github.com/semipress/semipress (Watch, Custom, Releases) or follow
`github.com/semipress/semipress/releases.atom` in a feed reader to hear about releases.

If an update itself misbehaves in a way that looks like Semipress's fault, offer to write a bug report as in the setup skill's "If Semipress itself seems broken" (they post it; you don't).
