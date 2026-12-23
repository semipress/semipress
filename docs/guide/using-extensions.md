# Using extensions

An extension adds a feature to your site without changing Semipress itself. A feature that isn't in the core ships as an extension: comments, testimonials and sponsorships are planned that way. An extension can add its own content to sync (a folder in your content folder), special blocks you can write in posts, pages and routes on your site, and a panel in the Studio. The example used below is the one in `packages/example-extension` (id `hello`).

You don't have to write extensions yourself: ask Claude Code to install one, or to build one for you (see [Writing an extension](writing-an-extension.md)). Every extension is meant to come with its own plain-language guide.

**The extension API is experimental.** It is version 1 (`"api": 1` in an extension's `package.json`) and will change, notably to let an extension add a whole new kind of content, such as books (see [`docs/content-types-brainstorm.md`](../content-types-brainstorm.md)). A change that breaks existing extensions ships as a new API version, and `semi extension add` refuses an extension built for a version it doesn't support. Expect to update your extensions when that happens.

**Extensions are fully trusted.** An installed extension runs on your computer when you publish, on your web host, and inside the Studio, with your database and secrets within reach. **Install only extensions you trust.**

## Installing

```bash
npm run semi -- extension add semipress-ext-hello --content-dir ~/my-publication
```

The package can be anything `npm install` accepts: a name, a Git URL or a
local path (`./packages/example-extension`). The command records it in
`extensions.json` at the repo root, regenerates the registries
(`cli/src/extensions.generated.ts`, `web/extensions.generated.ts`,
`web/extensions.client.generated.ts`, `studio/extensions.generated.ts`), adds
an entry to `site.yml`, and prints what is left to do:

1. Run `npm run semi -- migrate`: it applies the extension's migrations, after
   Semipress's own.
2. Set its secrets on your web host, and in `web/.env.local` to run the site
   locally. Secret names start with the extension id in capitals (`HELLO_API_KEY`).
3. Commit the repo (`extensions.json`, `package.json` and the generated
   files) and redeploy. On Vercel, keep "Include files outside the root
   directory" on so the build sees `extensions.json`.

`semi extension list` shows what is installed; `semi extension list --check`
exits non-zero if `extensions.json`, `package.json` and the generated files
disagree, so run it in CI and after touching any of them. Never edit the
generated files by hand; `semi extension regenerate` rewrites them.

## Turning it on in `site.yml`

```yaml
extensions:
  hello:
    folder: hello/      # optional; default <id>/
    settings:
      greeting: Hi
```

An installed extension does nothing until `site.yml` has an entry for it
(`add` writes one with its example settings commented out). Each extension
checks its own `settings` and an error names the field. **Settings are public:** they are synced to the
database and the site can read them, so never put a secret there. The folder
must be inside the content folder, and can't be `posts`, `pages`, `series`,
`diagrams`, `assets` or `drafts` (in any letter case), nor overlap another extension's folder. An
entry for an extension that isn't installed stops `semi publish` and tells you
to run `semi extension add`.

## What publishing does with extensions

After series and `site.yml`, and before posts and pages, publish saves each
enabled extension's settings (table `extension_setting`) and runs its `sync`
over its folder. Each item shows in the report as `extension: hello/first (would sync)` and in `--json`. A sync runs in its own database transaction,
which is rolled back on an error and in `--dry-run`. Warnings (a skipped file, a directive used wrongly, a directive from an extension with no `site.yml` entry) never stop the publish; a bad `settings` value or a sync that throws does. Publish touches `extension_setting` only when an extension is installed or enabled, so
publishing works before the `extension_setting` table exists.

## Removing

```bash
npm run semi -- extension remove hello --content-dir ~/my-publication
```

This checks `site.yml` can be edited (a broken one stops the command before
anything changes), takes the extension out of `extensions.json`, regenerates
the registries, uninstalls the package, then deletes the `site.yml` entry (Git
keeps the old settings). If that last edit fails, the extension is still
removed and the command says to take `extensions.<id>` out of `site.yml`
yourself. It leaves the content folder and the extension's tables alone, and
prints where they are. Both `add` and `remove` edit `site.yml` as text, so your
comments and spacing stay as they were.
