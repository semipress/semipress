import { test } from "node:test";
import assert from "node:assert/strict";
import { convertDoc, PAGES } from "../scripts/convert.mjs";

const page = { src: "docs/getting-started.md", slug: "getting-started", title: "Getting started", description: "From nothing to a site." };

test("the page gets the title and description as frontmatter, and loses its own heading", () => {
  const out = convertDoc("# Getting started with Semipress\n\nIntro.\n\n## Step\n\nText.\n", page);
  assert.match(out, /^---\ntitle: "Getting started"\ndescription: "From nothing to a site\."\nslug: docs\/getting-started\n---\n/);
  assert.doesNotMatch(out, /^# /m);
  assert.match(out, /\n## Step\n/);
});

test("a link to another page of the site points at that page", () => {
  const out = convertDoc("See [Moving](moving-from-substack.md) and [part](moving-from-substack.md#step-5-switch-your-own-domain).\n", page);
  assert.match(out, /\]\(\/docs\/moving-from-substack\/\)/);
  assert.match(out, /\]\(\/docs\/moving-from-substack\/#step-5-switch-your-own-domain\)/);
});

test("a link to this page's own section stays a section link", () => {
  const out = convertDoc("[Other platforms](#other-platforms)\n", page);
  assert.match(out, /\]\(#other-platforms\)/);
});

test("a link to a page of the site written with its repo path still works", () => {
  const out = convertDoc("[Getting started](getting-started.md#putting-the-site-online)\n", { ...page, src: "docs/moving-from-substack.md", slug: "moving-from-substack" });
  assert.match(out, /\]\(\/docs\/getting-started\/#putting-the-site-online\)/);
});

test("a link to a file that isn't on the site goes to GitHub", () => {
  const out = convertDoc("[full guide](../documentation.md#setting-up-by-hand) and [roadmap](../roadmap.md)\n", page);
  assert.match(out, /\]\(https:\/\/github\.com\/semipress\/semipress\/blob\/main\/documentation\.md#setting-up-by-hand\)/);
  assert.match(out, /\]\(https:\/\/github\.com\/semipress\/semipress\/blob\/main\/roadmap\.md\)/);
});

test("web addresses and mail links are left alone", () => {
  const src = "[a](https://example.com/x.md) [b](mailto:a@b.c)\n";
  assert.equal(convertDoc(src, page).split("---\n")[2].trimStart(), src);
});

test("links inside code are left alone", () => {
  const src = "Use `[x](docs/a.md)` here.\n\n```\n[y](../roadmap.md)\n```\n";
  const out = convertDoc(src, page);
  assert.ok(out.includes("`[x](docs/a.md)`"));
  assert.ok(out.includes("[y](../roadmap.md)"));
});

test("quotes in a title or description are escaped", () => {
  const out = convertDoc("# T\n", { ...page, title: 'Say "hi"', description: 'It\'s "fine"' });
  assert.match(out, /title: "Say \\"hi\\""/);
});

test("every page on the site has a source file name, a slug and a title", () => {
  for (const p of PAGES) assert.ok(p.src && p.slug && p.title && p.description, JSON.stringify(p));
  assert.equal(new Set(PAGES.map((p) => p.slug)).size, PAGES.length);
});
