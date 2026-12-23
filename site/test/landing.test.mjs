import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const readme = readFileSync(new URL("../../README.md", import.meta.url), "utf8");

test("the landing page's setup prompt matches the README's", () => {
  const block = readme.split("3. Paste this and press Enter:")[1].split("\n\n")[1];
  const fromReadme = block.split("\n").map((l) => l.replace(/^>\s?/, "")).join(" ").trim();
  const m = page.match(/const prompt = `([\s\S]*?)`;/);
  const fromPage = m[1].replaceAll("\\`", "`");
  assert.equal(fromPage, fromReadme);
});

test("the landing page links to the docs and stays unlisted", () => {
  assert.match(page, /href="\/docs\/"/);
  assert.match(page, /noindex, nofollow/);
});
