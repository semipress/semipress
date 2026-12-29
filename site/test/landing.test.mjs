import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { prompt } from "../src/setup-prompt.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const readme = read("../../README.md");
const layout = read("../src/layouts/Marketing.astro");
const dialog = read("../src/components/SetupDialog.astro");
const pages = {
  "the landing page": read("../src/pages/index.astro"),
  "the How it works page": read("../src/pages/how-it-works.astro"),
};

test("the setup prompt matches the README's", () => {
  const block = readme.split("3. Paste this and press Enter:")[1].split("\n\n")[1];
  const fromReadme = block.split("\n").map((l) => l.replace(/^>\s?/, "")).join(" ").trim();
  assert.equal(prompt, fromReadme);
});

test("the setup guide offers the prompt for both the Claude app and a terminal", () => {
  assert.equal(dialog.split("{prompt}").length - 1, 2);
  assert.match(dialog, /data-view="app"/);
  assert.match(dialog, /data-view="terminal"/);
});

test("the Create section shows how a diagram is made: words selected, Make diagram, then the diagram", () => {
  const landing = pages["the landing page"];
  const steps = read("../src/components/MakeDiagram.astro");
  assert.match(landing, /<MakeDiagram \/>/);
  assert.match(steps, /role="img" aria-label="[^"]+"/);
  const [button, words, diagram] = ["Make diagram</b>", "mark-line", "diagram-box"].map((s) => steps.indexOf(s));
  assert.ok(button > 0 && words > 0 && diagram > Math.max(button, words));
});

test("the pages stay unlisted until launch", () => {
  assert.match(layout, /noindex, nofollow/);
});

for (const [name, page] of Object.entries(pages)) {
  test(`${name} uses the shared layout, which carries the menu, the docs link and the setup guide`, () => {
    assert.match(page, /<Marketing\b/);
    for (const link of ['href="/how-it-works/"', 'href="/#faq"', 'href="/docs/"', "<SetupDialog"]) assert.ok(layout.includes(link), link);
  });

  test(`${name}'s setup buttons still lead somewhere without JavaScript`, () => {
    const buttons = [...page.matchAll(/<a\b[^>]*data-setup[^>]*>/g)].map((m) => m[0]);
    assert.ok(buttons.length >= 2);
    for (const b of buttons) assert.match(b, /href="\/docs\/getting-started\/"/);
  });

  test(`${name} never shows the prompt's text in the page itself`, () => {
    assert.ok(!page.includes("{prompt}") && !page.includes("I'm a writer, not a developer"));
  });

  test(`${name} has nothing left over from the design canvas`, () => {
    for (const s of [".dc.html", "/_blob/", 'href="#docs"', 'href="#github"', 'href="#setup"', 'href="#roadmap"']) assert.ok(!page.includes(s), s);
  });

  test(`${name}'s pictures exist, are described and reserve their space`, () => {
    for (const [tag] of page.matchAll(/<img\b[^>]*>/g)) {
      assert.match(tag, /alt="[^"]+"/);
      assert.match(tag, /width="\d+" height="\d+"/);
      const src = tag.match(/src="([^"]+)"/)[1];
      assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
    }
  });
}
