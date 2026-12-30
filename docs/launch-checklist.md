# Launch checklist

What has to be true before Semipress is announced publicly: the product,
the docs and the project around them. Tick items as they land, and link the
commit or page.

## Setup for writers with no technical background

The biggest barrier to adoption. Today, setup means a database project, a
migration, a hosting account, environment variables and a terminal.

- [x] Guided setup (an agent skill, `.claude/skills/semipress-setup/`): the
      writer pastes a prompt from the README into Claude Code and is walked,
      in plain language and macOS first, from nothing to their own site and
      Studio running locally with one of their own posts imported. Secrets are
      typed into the `.env` files by the writer, never into the chat. Written
      and checked piece by piece. **Still to do: a full run on a clean Mac
      account from the paste-in prompt to a published post** (in progress)
- [x] Follow-on skills, all written and reviewed: a tour
      (`semipress-tour`), getting the site ready (`semipress-site-prep`:
      import everything, privacy and terms, About page, look, backup),
      updating (`semipress-update`), and putting the site online
      (`semipress-deploy`). **Run by the author on real accounts**: setup, the tour, site preparation
      (look, policies, About, GitHub backup), update (both paths) and deploy (Netlify, Railway, Vercel),
      with fixes from each run. **Still to do: a writer other than the author, and a clean new-folder
      run of setup, Windows, the Substack archive and the domain cutover**
- [x] Hosting beyond Vercel. The `SEMIPRESS_OUTPUT=standalone` build setting and the guides in
      `deploy/` (Vercel, Cloudflare Workers, Railway, Netlify and other Node hosts), tested by hand on
      Cloudflare, Railway and Netlify. **Each guided host (Netlify, Railway, Vercel) was run end to end
      through `semipress-deploy` on a real account on 2026-12-29, and the shared live-site check passed on
      all three** (the guides were fixed from the run: a second host on a site already online, and Vercel's
      Create Project then Deploy). `semipress-deploy` asks which host fits and has a file per host;
      Cloudflare stays by hand. Not yet run by a writer other than the author.
- [x] Agents offer to write a bug report when Semipress itself seems broken
      (the writer posts it; no secrets or private writing in it)
- [ ] Windows setup (decided 2026-12-18; Linux after Windows works), in this order:
      (1) DONE: a Windows job in CI (required to pass; the database tests still run only on Linux); (2) DONE: move the Unix shell steps in the
      skills (`cp`, `mv`, `lsof | xargs kill`, `open`) into `semi` commands that behave
      the same everywhere; (3) WRITTEN, NOT YET RUN: a Windows branch in the setup skill (Git for Windows and
      Node through winget, PowerShell, hidden files). **Still to do: a full run on a real
      Windows PC**; the tour, update and deploy skills were reviewed for Windows on 2026-12-22 (fixed: `semi update` and `semi extension add/remove` couldn't start npm on Windows, `&&` and `@{u}` in two skills) but not run on a real Windows PC (site-prep's `mv` now uses `git mv`; setup warns about an npm-installed Claude Code)
- [ ] Fewer accounts and steps (decided 2026-12-18). Keep GitHub. A paid option where
      someone else runs the site for the writer, inside the writer's own host account
      (decided 2026-12-19; the plan is kept privately); it doesn't reduce the accounts. The deploy skill has a step for inviting a helper (written from Netlify's and Vercel's docs, unrun). Step cuts, WRITTEN (2026-12-18), **not yet run against
      real accounts**: `semi supabase create` (first real run 2026-12-24: worked, a few seconds, far quicker than the manual route; the token guide was fixed from it, and the reordered questions still need a re-run) makes the Supabase project through its API
      (the writer gives an access token) and fills both settings files; `semi host-vars`
      sets the host's two public values from the CLI (Netlify, Railway). The "Deploy to Netlify" button is **not offered in 0.1.0** (decided 2026-12-29: it makes a second copy of the software on GitHub that `semi update` doesn't reach; the guided route is the only Netlify route; see `roadmap.md`). Not doing: moving the database onto the host, or reading from
      files instead of a database

## Moving from Substack

- [x] Images inside posts: stored next to the post and uploaded when you publish
      (so a migrated post doesn't keep pointing at Substack's servers)
- [x] `semi import <url>`: one post from any public link (Substack adapter
      first) as Markdown with its images; `semi import --all` for a whole
      Substack archive. The migration skill below builds on it
- [x] Migration skill (`semipress-migrate`, 2026-12-19): free posts from the public archive with
      links between them kept, then Substack's export for exact dates, paid posts (as drafts marked
      `audience: paid`, never published) and opt-in drafts, with a report in
      `drafts/migration-report.md`. The export pass was run on a real export. **Still to do: run the
      skill as a writer would** (it was written, not run end to end), and the domain step below
- [x] Domain and redirects (`semipress-domain`, 2026-12-19): add the domain on the host, release it from
      Substack, change the DNS records, set Site address and Previous site address, then `semi check-site`
      (new, read-only; tried against the real semitechnicals.com, which still serves Substack, and it said so).
      **Still to do: a real cutover on a real domain** (Substack's and the hosts' screens were not all
      readable, so some steps are written from third-party accounts and docs the agent must confirm on screen),
      and the general `redirects` list is built (2026-12-22; edited in `site.yml`, not yet in the Studio)

## Ownership and project files

- [x] `LICENSE` copyright names the owning company (Astorik Pte Ltd; IP assignment signed 2026-12-18)
- [x] `SECURITY.md`: how to report a vulnerability, and what to expect
- [x] Code of conduct (reports go through GitHub's private reporting until the
      project has its own address)
- [x] Issue and pull request templates
- [x] GitHub Discussions on, for questions and ideas

## Docs

- [x] README rewritten for writers with no technical background: what
      Semipress is, who it's for, a screenshot of the Studio, a quick start
      (the paste-in prompt), what works and what doesn't yet
- [x] `documentation.md` split into user docs and internal notes
      (`docs/internal-notes.md`: how it's built, migration history, tests)
- [x] Getting started from zero (written as `docs/getting-started.md`, 2026-12-22; not yet reviewed by a writer): a Supabase project, migrations, Vercel, a
      content folder, the first post (the setup and deploy skills hold the
      steps; this is the same for a reader of the docs site, with no agent)
- [x] Moving from Substack (written as `docs/moving-from-substack.md`, 2026-12-22): domain, slugs, redirects, keeping the newsletter
- [ ] Docs site on the Semipress domain: slice 1 built 2026-12-23 in `site/` (Astro Starlight, landing at `/`, docs at `/docs`, Getting started and Moving from Substack, builds in CI, unlisted with `noindex`). Slice 2 (2026-12-23): `documentation.md` split into 13 pages in `docs/guide/` (it is now the map of them), on the site under /docs/guide, with a built-site link check in CI. Slice 3 (2026-12-23): four reference pages in `docs/reference/` generated from the code (site.yml fields, post/page/series fields and directives, every command's `--help`, the extension API), kept current by a test that fails when they drift (`npm run docs:reference` rewrites them). Not deployed. Still to do: deploy on Netlify (base directory `site`) and point semipress.ink at it, search tuning, `llms.txt` and Markdown copies of every page

## Setup friction

- [x] `semi migrate`: applies the core's and installed extensions'
      migrations and records what has run (replaces applying SQL by hand)
- [x] A starter content folder: `semi init` creates it (name and byline in, a
      valid `site.yml`, About page, `CLAUDE.md` and local Git history out)
- [x] `semi doctor`: checks environment variables, the database connection
      and pending migrations, and says how to fix each problem

## Reliability

- [x] Tests run in CI (GitHub Actions) on every push
- [x] Tests no longer depend on one publication's live data: `test-stack/` publishes a
      made-up publication into a throwaway database and the site's database tests and
      browser specs run against it, in CI too
- [x] `npm audit` warnings resolved or explained (two moderate build-time
      findings are explained in `roadmap.md`)
- [x] Security pass on the Studio (2026-12-15: reviewed by the author's session and a fresh reviewer; proven issues fixed with tests; the rest is in `roadmap.md`, Security follow-ups)

## Releases

The real-account tests that gate these are scripted in [`testing/real-account-tests.md`](testing/real-account-tests.md): what to do, what a pass looks like, what to write down.

- [ ] Version 0.1.0 tagged, with release notes and a `CHANGELOG.md` (the 0.1.0 section is drafted in `CHANGELOG.md` and marked "not yet released"; date it and tag on release day)
- [ ] `@semipress/extension-api` published to npm. The package is ready (built to `dist/`, README, MIT licence, `npm publish --dry-run` clean, checked by installing the packed tarball into a clean folder) and the `@semipress` npm organisation exists. Held until the real-account tests are done (a published version stays on npm for good). On the day: `cd packages/extension-api && npm publish` (needs the npm login with two-factor), then change the "until it is published" sentence in `docs/guide/writing-an-extension.md` and the roadmap's Extensions note to say `npm install @semipress/extension-api`.

## Showcase

- [ ] A real publication running on Semipress (the "Before a publication
      goes live" list in `roadmap.md`)
- [ ] The landing page links to Semitechnicals running on Semipress, so visitors
      can see it in action. Required before launch. semitechnicals.com is still
      on Substack (checked 2026-12-30), so the move and domain switch come first.
- [x] Help page (`site/src/pages/help.astro`): form detection and email notifications are on in Netlify, and a test entry arrived on 2026-12-30. No refund terms for now (decided 2026-12-30).
- [x] Screenshots of writing and publishing a post (2026-12-23, in the README, from the real Studio on a throwaway database and the made-up Quiet Desk publication). A short screen recording of the same walk-through exists as a file on Arpit's Mac (`~/Movies/semipress-demo/`), not yet hosted or reviewed

## Domain

- [x] Domain registered (semipress.ink)
- [x] semipress.ink points at the Netlify project, with https (2026-12-30)
- [ ] semipress.org redirects to semipress.ink: the rule is in `site/netlify.toml`; its DNS at Namecheap still has to point at Netlify (it ended on a parking page on 2026-12-30)
- [ ] Landing page: rebuilt 2026-12-29 in `site/` with a second page, Setup (`/setup/`, first called How it works), from the agreed artboards (eight steps become four, your work lives with you, the stack, collapsible questions). "Set it up with Claude" opens the step-by-step guide, whose prompt a test keeps in step with the README. Unlisted with `noindex`; the Semitechnicals "See it live" section and a hosted-help price are left out until decided. Deployed with the docs site on 2026-12-30 at https://semipress.ink (how: `site/README.md`). Still to do: remove `noindex` at launch, and recheck the Substack API line and the hosts' prices just before launch
