import { test } from "node:test";
import assert from "node:assert/strict";
import { rewriteInternalLinks } from "../src/import/rewrite-links.ts";

const HOSTS = ["semitechnicals.com", "arpitc.substack.com"];
const SLUGS = new Set(["thinking-mode", "first-party-data-series"]);
const run = (md: string) => rewriteInternalLinks(md, HOSTS, SLUGS);

test("a link to an imported post on the publication's own address becomes /p/<slug>", () => {
  const r = run("Read [Thinking Mode](https://semitechnicals.com/p/thinking-mode) first.");
  assert.equal(r.markdown, "Read [Thinking Mode](/p/thinking-mode) first.");
  assert.equal(r.rewritten, 1);
});

test("the old subdomain, www, a trailing slash, a query string and a #section all work and are kept sensibly", () => {
  assert.equal(run("[a](https://arpitc.substack.com/p/thinking-mode)").markdown, "[a](/p/thinking-mode)");
  assert.equal(run("[a](https://www.semitechnicals.com/p/thinking-mode/)").markdown, "[a](/p/thinking-mode)");
  assert.equal(run("[a](https://semitechnicals.com/p/thinking-mode?utm_source=x&r=1)").markdown, "[a](/p/thinking-mode)");
  assert.equal(run("[a](https://semitechnicals.com/p/thinking-mode#comments)").markdown, "[a](/p/thinking-mode#comments)");
  assert.equal(run('[a](https://semitechnicals.com/p/thinking-mode "A title")').markdown, '[a](/p/thinking-mode "A title")');
});

test("autolinks <https://...> are rewritten too", () => {
  assert.equal(run("See <https://semitechnicals.com/p/first-party-data-series>.").markdown, "See </p/first-party-data-series>.");
});

test("a link to a post that wasn't imported, another site, or a non-post page is left exactly as it was and listed", () => {
  const md = "[x](https://semitechnicals.com/p/not-imported) [y](https://example.com/p/thinking-mode) [z](https://semitechnicals.com/archive) [w](https://notsemitechnicals.com/p/thinking-mode)";
  const r = run(md);
  assert.equal(r.markdown, md);
  assert.equal(r.rewritten, 0);
  assert.deepEqual(r.leftOnSubstack, ["https://semitechnicals.com/p/not-imported"]);
});

test("only the link address changes: the words around and inside links are untouched", () => {
  const md = "## Heading\n\nA [**bold link**](https://semitechnicals.com/p/thinking-mode), plain text with semitechnicals.com/p/thinking-mode in it, and `https://semitechnicals.com/p/thinking-mode` in code.\n";
  const r = run(md);
  assert.equal(r.markdown, "## Heading\n\nA [**bold link**](/p/thinking-mode), plain text with semitechnicals.com/p/thinking-mode in it, and `https://semitechnicals.com/p/thinking-mode` in code.\n");
});

test("an image whose address looks like a post link is left alone", () => {
  const md = "![alt](https://semitechnicals.com/p/thinking-mode)";
  assert.equal(run(md).markdown, md);
});
