# Changelog

All notable changes to Semipress are listed here, newest first. The project follows
[Semantic Versioning](https://semver.org). Until 1.0, anything may still change between
versions; breaking changes are called out.

## 0.1.0 (not yet released)

The first public release. Semipress is early: it works end to end for one author and one
publication, and the parts that haven't been tried on real accounts yet are listed under
"Still being tested" below.

### For writers

- **Set up with Claude.** One pasted message in Claude Code (in the Claude app or a terminal)
  sets up Semipress on a Mac or Windows PC, step by step in plain language, using guided
  skills for setup, a tour, site preparation, updating, importing, hosting and domains.
  Claude never asks for a password or key in the chat and never reads the files that hold them.
- **The Studio**, a writing app on your computer: edit posts, pages and series as Markdown
  with a live preview, change the site's look and settings, and press **Update site** to
  publish. Posts are plain files you own, with their history kept in Git.
- **Help around the writing, never in it.** Make a diagram from text you select, in your own
  colours and fonts; get suggested search descriptions, summaries and topics; copy a post in a
  form that pastes cleanly into a newsletter editor (checked with Substack's). Nothing is
  saved until you choose, and your words are never rewritten.
- **Bring your writing over.** Import one post from any public page, a whole Substack archive
  with its pictures and links, and Substack's export for exact dates, drafts and paid posts
  (paid posts arrive as drafts and cannot be published by accident). Google Docs come in with
  your writing-style rules applied to formatting only.
- **Keep your addresses.** Renamed posts, pages and series keep their old addresses. A redirects
  list in `site.yml` handles any other old address, and addresses the site doesn't have go to
  your previous site. `semi check-site` shows what a visitor will see before you switch a domain.
- **Your own site.** Posts, pages, series and topic pages; a feed, `llms.txt`, a sitemap and
  search descriptions; a Subscribe button that opens the signup page of the newsletter provider you
  already use; fonts and colours set without touching code. Search crawlers are allowed and the main AI
  training crawlers are blocked.
- **Put it online** on Netlify, Railway or Vercel, guided by Claude (more hosts are documented
  for technical writers: Cloudflare and any Node host).

### For developers

- **Extensions.** Features that aren't core ship as extensions you turn on in your site's
  settings: pages, API routes, directives, migrations and settings, against a documented
  interface. `semi extension list`, `add` and `remove` manage them.
  `@semipress/extension-api` provides the types and is published separately.
- **Content pipeline.** Markdown and YAML files sync one way into Supabase with `semi publish`
  (never writing back). Raw HTML in posts is sanitised. Database changes come as migrations
  applied with `semi migrate`; `semi publish` refuses to run against a database that is behind.
- **Commands** for everything above, with a generated reference of every command, setting and
  field in `docs/reference/`.
- **Quality.** Automated tests for the command line, the Studio, the site and the extension API,
  run on Linux and Windows in CI. A security review of the Studio is done; its follow-ups are
  in `roadmap.md`.
- **Documentation** as a set of guide pages plus a docs site that builds from them (`site/`).

### Still being tested

These are written and covered by automated tests, but not yet run end to end on real accounts
by someone new to Semipress:

- Setup on a real Windows PC.
- The guided Netlify, Railway and Vercel hosting steps, and the "Deploy to Netlify" button.
- Creating the Supabase project from the command line (`semi supabase create`).
- The domain cutover from Substack and the migrate skill on a real archive.

### Not built yet

Comments and reader accounts, books (series come first), a rich-text editor, sending newsletters
from your own site, a Studio screen for the redirects list, and setup on Linux. The plan is in
`roadmap.md`.
