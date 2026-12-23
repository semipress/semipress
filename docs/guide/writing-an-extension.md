# Writing an extension

*Every exported type and function is in the [extension API reference](../reference/extension-api.md).*

**This page is for developers**, or for you to hand to your coding agent: ask it to "build me a Semipress extension that does X, following this page". If you only want to use an extension, see [Using extensions](using-extensions.md).

An extension is a package with a `semipress` field and up to five exports:

```json
{
  "name": "semipress-ext-hello",
  "semipress": { "id": "hello", "api": 1 },
  "exports": {
    ".": "./src/index.ts",
    "./cli": "./src/cli.ts",
    "./web": "./src/web.tsx",
    "./web-client": "./src/web-client.tsx",
    "./studio": "./src/studio.ts"
  },
  "dependencies": { "@semipress/extension-api": "*" }
}
```

Only `.` is required. `api` is the extension API version (this Semipress
supports `1`). `@semipress/extension-api` holds the types, the `define*`
helpers and a few functions; until it is published to npm, depend on it by
Git URL or local path.

**Names.** An id is lowercase words joined by single hyphens (`my-ext`).
Secrets start with the id in capitals and underscores (`HELLO_`, `MY_EXT_`);
tables start with `ext_<id>_` with hyphens as underscores (`ext_hello_note`;
a convention, which the docs and example follow but the core doesn't enforce).
Directive names are global, so they can't repeat across extensions or take a core
one (`prompt`, `diagram`, `subscribe`, `series-list`, `video`). The top-level URL
`/ext` is reserved for extensions.

## `.`: metadata and settings

```ts
export default defineExtension<{ greeting: string }>({
  name: "Hello",
  secrets: [{ name: "HELLO_API_KEY", required: true, description: "Any value." }],
  exampleSettings: "greeting: Hi",
  parseSettings(raw) { /* return the settings, or throw settingsError("greeting", "expected a string") */ },
});
```

`parseSettings` gets the `site.yml` value (`undefined` when omitted, so it can
supply defaults).

## `./cli`: sync and directives

`sync(ctx)` gets `folder`, `files`, the validated `settings`, `sql` (a postgres.js
transaction), `dryRun` and `warn(message, file?)`, and returns items
(`{ slug, action, sources }`, with `action` one of `unchanged`, `synced`,
`would-sync`, `removed`, `would-remove`). The `hello` extension turns each
`<slug>.md` into a row of `ext_hello_note`, skips rows whose content hash hasn't changed, honours `dryRun`, and deletes rows whose file is gone.

`directives` adds Markdown directives. Each has a `kind` (`leaf` or
`container`), `html(node, ctx)` for the site (run at publish time),
`email(node, ctx)` for the newsletter copy and an optional `check(node, ctx)`
that returns a warning. `email` returns Markdown (or `null` to leave the directive out), because the newsletter keeps only plain
semantic HTML. That Markdown may hold directives too; after five nested levels
they are left out. If `html`, `email` or `check` throws, publish stops with an
error naming the extension, the directive and the file.

The `node` (`DirectiveNode`) has `name`, `kind` (`leaf` or `container`),
`attributes` (strings) and `children` (the container's Markdown syntax tree,
empty for a leaf). The `ctx` (`DirectiveContext`) has the validated
`settings`, `siteUrl` (`site_url` from `site.yml`, or `null`) and
`renderChildren()`, which returns a container's children as HTML.

The CLI part is compiled into the Studio's server code too (the Studio
publishes with it). A native or heavy dependency may need adding to
`serverExternalPackages` in `studio/next.config.ts`, as Semipress does for
`sharp` and `playwright`.

A post's saved version includes a fingerprint of the settings of the extensions whose directives it uses, so changing those settings re-renders it on the next publish.

## Directive widgets

Publish-time HTML is the same for every reader. For anything interactive,
return `widgetHtml(id, name, props, fallbackHtml)` from `html`. It writes a
marker element with the props and the fallback inside, shown without
JavaScript and until the widget mounts. The `./web-client` export maps the
name to a React component, and the site mounts it over the marker in posts and
pages:

```tsx
"use client";
function Greet({ props }: WidgetComponentProps) { /* a button that counts waves */ }
export default defineWebClientExtension({ widgets: { greet: Greet } });
```

## `./web`: API routes and pages

```ts
export default defineWebExtension({
  api: { greeting: { GET: (_request, ctx) => Response.json({ greeting: ctx.settings.greeting }) } },
  pages: { notes: { metadata: () => ({ title: "Notes" }), render: async (ctx) => /* JSX */ } },
});
```

`api.greeting` answers `/api/ext/hello/greeting/...`; `pages.notes` renders at
`/ext/hello/notes/...` inside the site layout. The context has `settings`, the
path segments after the key (`params`), `searchParams`, the site's title and
address, a read-only Supabase client, and `sendMail` with `mailConfigured` (see [Sending email](#sending-email)). Extension pages are always dynamic (not cached). Next's `notFound()` and `redirect()` work inside a page's `render`. A missing secret answers `503`, an unknown or disabled extension `404`, and an error `500` with no details. Extension routes only exist for extensions that have a
`site.yml` entry.

## Sending email

`ctx.sendMail({ to, subject, html, text?, replyTo?, reason? })` is on the
context of web API routes and pages. It sends one email in the publication's
layout (see [Email](email.md)) and returns `{ id }`. `html` is the body only; `text` is
derived from it when absent; `reason` becomes the footer line ("You joined the
waitlist on example.com."); `replyTo` overrides `site.yml`'s `reply_to` for
this message. `to` is exactly one address: one recipient per call, by design,
which keeps this transactional. Check `ctx.mailConfigured` before promising an
email: it is false when `email.from` is missing, or in production when
`RESEND_API_KEY` is missing. In development without a key it is true and
emails are printed instead of sent (see [Email](email.md)).

Escape anything a reader typed before putting it in `html`, with `escapeHtml`
from `@semipress/extension-api`. The body is otherwise trusted and passes
through as written.

`sendMail` throws a `MailError`. Catch it with `isMailError(err)` and read
`err.code`: `not-configured` (a missing piece, named in the message),
`invalid` (`to` isn't exactly one address, `replyTo` isn't one address, the
subject is empty or has a line break, or the body is empty), `rejected`
(Resend refused it; for example an unverified domain or a bad key; `err.status`
has Resend's status) or `failed` (the request didn't finish, or took more than
10 seconds). Decide what the reader sees, and log what you want to keep: an
error you catch isn't logged for you, and an uncaught one is logged on the
server with the extension id and answers a generic `500`. There are no
retries (retry yourself if you want one), and no limit on how often a route
can send, so rate-limit your own forms.

## `./studio`: the panel

```ts
export default defineStudioExtension({ panel: { label: "Notes", entry: "panel/index.html" } });
```

The panel is a page in your package. The Studio adds a nav item with the label and
loads the page in a sandboxed frame (`allow-scripts` only, no
`allow-same-origin`), so it can't read the Studio's cookies or call its API.
Files are served from `/ext-assets/<id>/` and can be read without the Studio cookie, because the sandboxed frame sends none. They carry a
`Content-Security-Policy: sandbox allow-scripts` header (plus `allow-downloads`
or `allow-popups` when the panel's `allow` lists them), so opening a panel file
directly in a tab runs it in the same sandbox, never as the Studio. The
panel talks to the Studio with `postMessage`: send `{ id, op, args }` and get back `{ id, ok, result }` or `{ id, ok: false, error }`. The operations:

- `list({ dir? })`: files and folders in the extension's content folder.
- `read({ path, encoding? })`: `utf8` (default) or `base64`.
- `write({ path, content, encoding? })`: creates folders; up to 10 MB.
- `remove({ path })`.
- `context()`: the extension's settings and the site's theme.

Paths are relative to the extension's folder. Absolute paths, any `..`, NUL bytes and anything that
resolves (through symlinks) outside the folder are refused, and so is a
symlink that points nowhere. Writes are plain file changes, so they show in the Studio's
Git status like any edit. `panel/panel.js` in the example is a complete client.

## Migrations and testing

Put SQL in the package's `migrations/` folder and name the files
`NNNN_description.sql` (`0001_note.sql`: four digits, then lowercase letters,
digits and underscores). `semi migrate` applies them after Semipress's own, in
the order of `extensions.json`, and records them under the extension's id.
Each file runs in its own transaction, so don't use `create index
concurrently` or your own `begin`/`commit`. Never edit a file once it has been
applied anywhere; add a new one. A change that removes something your
extension's deployed code still reads is a contract migration (first line
`-- semipress: contract`), held back until `semi migrate --contract`. Tables
the site reads need row-level security and a public read policy.

Test the pure parts with `node:test`: call `parseSettings`, a directive's `html`, `email` and
`check` with a hand-made node and context, and check the output. See
`packages/example-extension/test/hello.test.ts`. Run `semi publish --dry-run` against a throwaway database for the sync.
