import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildReference, writeReference } from "../src/docs/reference.ts";
import { getSchema } from "../src/schema.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const pages = buildReference();

test("the site.yml page lists every site field", () => {
  const page = pages["docs/reference/site-yml.md"];
  for (const f of getSchema().site.fields) assert.ok(page.includes(`\`${f.name}\``), f.name);
});

test("the content page lists every post, page and series field and every directive", () => {
  const page = pages["docs/reference/content-fields.md"];
  const s = getSchema();
  for (const f of [...s.post.frontmatter, ...s.page.frontmatter, ...s.series.fields]) assert.ok(page.includes(`\`${f.name}\``), f.name);
  for (const d of s.post.directives) assert.ok(page.includes(d.syntax), d.syntax);
});

test("table rows stay in their columns: a | in a description is escaped", () => {
  for (const file of ["docs/reference/site-yml.md", "docs/reference/content-fields.md"]) {
    for (const line of pages[file].split("\n").filter((l) => l.startsWith("| `"))) {
      const columns = line.replace(/\\\|/g, "").split("|").length - 2;
      assert.equal(columns, 4, line.slice(0, 80));
    }
  }
});

test("the commands page has a section with help text for every command", () => {
  const page = pages["docs/reference/commands.md"];
  for (const c of ["publish", "migrate", "doctor", "check-site", "extension"]) {
    assert.ok(page.includes(`## semi ${c}\n`), c);
    assert.match(page, new RegExp(`semi ${c} —`));
  }
});

test("the extension API page lists every export with its comment", () => {
  const page = pages["docs/reference/extension-api.md"];
  for (const name of ["defineExtension", "defineCliExtension", "SettingsError", "secretPrefix", "SUPPORTED_APIS", "DirectiveDef", "widgetHtml"]) assert.ok(page.includes(`### \`${name}\``), name);
  assert.match(page, /HELLO_ for "hello"/);
  assert.ok(!page.includes("return id.replace"), "function bodies aren't shown");
});

test("the committed reference pages are current (run `npm run docs:reference` if this fails)", () => {
  const stale = writeReference(true);
  assert.deepEqual(stale, [], `out of date: ${stale.join(", ")}`);
});
