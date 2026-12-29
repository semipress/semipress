# semipress.ink

The landing page (`/`), How it works (`/how-it-works/`) and the documentation (`/docs`), built with [Astro](https://astro.build)
and [Starlight](https://starlight.astro.build). It is **not** one of the repo's npm workspaces, so
a writer's `npm ci` never installs it.

The documentation's source is the Markdown in the repo's `docs/` folder. `scripts/sync-docs.mjs`
copies the pages listed in `scripts/convert.mjs` into `src/content/docs/docs/generated/` (ignored by
Git), adding the frontmatter and fixing links. To add a page: write `docs/<name>.md`, add it to
`PAGES` in `scripts/convert.mjs` and to the sidebar in `astro.config.mjs`.

The landing page and How it works share `src/layouts/Marketing.astro` (menu, footer, setup guide) and
`src/styles/marketing.css`. The setup prompt lives in `src/setup-prompt.mjs` and a test keeps it the
same as the one in the repo's README. The Studio pictures in `public/shots/` show a made-up
publication, never a real one.

```bash
cd site
npm ci
npm run dev      # http://localhost:4321
npm run build    # into dist/
npm test
```

Unlisted until launch: every page says `noindex`. Remove that line in `astro.config.mjs` (and the
one in `src/layouts/Marketing.astro`, which covers the landing page and How it works) when the
site goes public. Deploy on Netlify with the base
directory set to `site` (see `netlify.toml`).
