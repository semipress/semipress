# @semipress/extension-api

Types and small helpers for writing [Semipress](https://github.com/semipress/semipress)
extensions: add features to a Semipress site without changing the core.

**Experimental.** This is extension API version 1. It will change, and the
version number will say when. Pin the exact version you build against.

```
npm install @semipress/extension-api
```

An extension is a package with a `semipress` field in its `package.json` and up to
five parts: its metadata, a command-line part, a website part, a browser part and a
Studio part. This package holds the types for each part, a `define…` helper for each
(they return what you pass in, and give you type checking), and a few functions such
as `escapeHtml`. It has no runtime dependencies.

```ts
import { defineCliExtension } from "@semipress/extension-api";

export default defineCliExtension({
  directives: {
    hello: {
      kind: "leaf",
      html: (node) => `<p>Hello, ${node.attributes.name || "reader"}!</p>`,
      email: () => null,
    },
  },
});
```

The types mention `Request` and `Response`, so a project using them needs the `DOM`
library or Node's types, as any Next.js project has.

Everything else is in the guide, under "Writing an extension":
<https://github.com/semipress/semipress/blob/main/documentation.md#writing-an-extension>.
The easiest way to start is to ask your coding agent to build one against that guide.

MIT licence. An open-source project by Astorik Pte Ltd.
