# semipress.ink

The landing page (`/`), Setup (`/setup/`), Help (`/help/`) and the documentation (`/docs`), built with [Astro](https://astro.build)
and [Starlight](https://starlight.astro.build). It is **not** one of the repo's npm workspaces, so
a writer's `npm ci` never installs it.

The documentation's source is the Markdown in the repo's `docs/` folder. `scripts/sync-docs.mjs`
copies the pages listed in `scripts/convert.mjs` into `src/content/docs/docs/generated/` (ignored by
Git), adding the frontmatter and fixing links. To add a page: write `docs/<name>.md`, add it to
`PAGES` in `scripts/convert.mjs` and to the sidebar in `astro.config.mjs`.

The landing page, Setup and Help share `src/layouts/Marketing.astro` (menu, footer, setup guide) and
`src/styles/marketing.css`. The setup prompt lives in `src/setup-prompt.mjs` and a test keeps it the
same as the one in the repo's README. The logo mark is `public/favicon.svg`, used in
the menu, the docs and the browser tab. The Studio pictures in `public/shots/` show a made-up
publication, never a real one. The paid call is booked and paid for on Cal.com,
where its lengths and prices are set; the link is at the top of `src/pages/help.astro`. The form on that page is collected
by Netlify Forms (form detection is on for the project; new entries are listed under Forms there).
It can only be tested on the deployed site.

```bash
cd site
npm ci
npm run dev      # http://localhost:4321
npm run build    # into dist/
npm test
```

Unlisted until launch: every page says `noindex`. Remove that line in `astro.config.mjs` (and the
one in `src/layouts/Marketing.astro`, which covers the landing page, Setup and Help) when the
site goes public.

## Putting it online

The site is the Netlify project `semipress` (https://semipress.ink, also https://semipress.netlify.app). It is uploaded from a
computer, not connected to GitHub, so pushing to `main` does not update it. That is on purpose: on
Netlify's free plan each live deploy uses 15 of the 300 monthly credits, and the site pauses when they
run out. From this folder:

```bash
npx netlify-cli login                    # once per computer
npx netlify-cli link --name semipress    # once per copy of the repo
npm test
npx netlify-cli deploy                   # a draft at its own address, no credits
npx netlify-cli deploy --prod            # the live site
```
