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
  "the Setup page": read("../src/pages/setup.astro"),
  "the Help page": existsSync(new URL("../src/pages/help.astro", import.meta.url)) ? read("../src/pages/help.astro") : "",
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

test("the Help page prices only the setup: the call's prices live on its booking page", () => {
  const page = pages["the Help page"];
  assert.deepEqual([...new Set(page.match(/\$\d+/g))], ["$500"]);
  assert.match(page, /const booking = "https:\/\/cal\.com\/[^"]+"/);
  assert.match(page, /href=\{booking\}/);
});

test("the enquiry form reaches Netlify, asks for a way to reply, and ends on a page that exists", () => {
  const form = pages["the Help page"].match(/<form\b[\s\S]*<\/form>/)?.[0];
  assert.ok(form, "a form on the Help page");
  for (const bit of ['method="POST"', 'data-netlify="true"', 'data-netlify-honeypot="website"', 'name="form-name" value="help"', 'type="email"']) assert.ok(form.includes(bit), bit);
  assert.match(form, /action="\/help\/thanks\/"/);
  assert.ok(existsSync(new URL("../src/pages/help/thanks.astro", import.meta.url)));
  for (const [, id] of form.matchAll(/<label for="([^"]+)"/g)) assert.ok(form.includes(`id="${id}"`), id);
  assert.ok(!/free (15-minute )?call/i.test(pages["the Help page"]));
});

test("the Help page offers two things, and the opening buttons lead to them on the page", () => {
  const page = pages["the Help page"];
  const hero = page.match(/<section class="hero[\s\S]*?<\/section>/)[0];
  const links = [...hero.matchAll(/<a class="btn[^"]*" href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(links, ["#setup-together", "#call"]);
  for (const l of links) assert.ok(page.includes(`<section id="${l.slice(1)}"`), l);
  assert.ok(!page.includes("data-setup"));
  assert.ok(!/custom feature|feature built/i.test(page + pages["the landing page"]), "custom work isn't offered for now");
});

test("writers can message on LinkedIn instead of using the form", () => {
  const ask = pages["the Help page"].split('id="tell-me"')[1];
  assert.match(ask, /href=\{linkedin\}/);
  assert.match(pages["the Help page"], /const linkedin = "https:\/\/(www\.)?linkedin\.com\/in\/[^"]+"/);
  assert.ok(ask.indexOf("{linkedin}") < ask.indexOf("<form"), "beside the form, not buried under it");
});

test("the landing page points to the Help page after the stack", () => {
  const landing = pages["the landing page"];
  const [stack, band, faq] = ['id="stack"', 'href="/help/"', 'id="faq"'].map((x) => landing.indexOf(x));
  assert.ok(stack > 0 && stack < band && band < faq);
});

test("the homepage and the Help page link to Semitechnicals, the publication that runs on Semipress", () => {
  for (const name of ["the landing page", "the Help page"]) {
    assert.match(pages[name], /<a href="https:\/\/semitechnicals\.com">Semitechnicals<\/a>/, name);
  }
});

test("the decorative cards in the hero never block the link below them", () => {
  assert.match(read("../src/styles/marketing.css"), /\.ghosts \{[^}]*pointer-events: none/);
});

test("the logo is in the menu and the same mark is the browser tab icon, in the pages and the docs", () => {
  assert.ok(existsSync(new URL("../public/favicon.svg", import.meta.url)));
  assert.match(layout, /<a class="brand" href="\/"><img src="\/favicon.svg" alt="" width="\d+" height="\d+" \/>Semipress<\/a>/);
  assert.match(layout, /<link rel="icon" href="\/favicon.svg"/);
  assert.match(read("../astro.config.mjs"), /logo: \{ src: "\.\/public\/favicon\.svg"/);
});

test("the docs load the heading font their styles ask for", () => {
  assert.match(read("../src/styles/theme.css"), /h1, h2, h3[^{]*\{ font-family: "Source Serif 4"/);
  assert.match(read("../astro.config.mjs"), /fonts\.googleapis\.com\/css2\?family=Source\+Serif\+4/);
});

test("the style guide's colours match the code", () => {
  const guide = read("../../docs/style-guide.md");
  const rows = (css, names) => names.map((n) => [n, css.match(new RegExp(`--${n}: (#[0-9a-f]{6})`))[1]]);
  const site = rows(read("../src/styles/marketing.css"), ["teal", "gold", "ink", "aqua", "paper"]);
  for (const [name, hex] of site) assert.match(guide, new RegExp(`\\(\`--${name}\`\\) \\| \`${hex}\``), name);
  const studio = rows(read("../../web/app/globals.css"), ["color-paper", "color-ink", "color-muted", "color-accent"]);
  for (const [name, hex] of studio) assert.match(guide, new RegExp(`\\(\`${name.slice(6)}\`\\) \\| \`${hex}\``), name);
});

test("search engines may list every page except the form's thank-you page", () => {
  assert.match(layout, /\{unlisted && <meta name="robots" content="noindex" \/>\}/);
  assert.match(read("../src/pages/help/thanks.astro"), /<Marketing\b[^>]*\bunlisted\b/);
  for (const [name, page] of Object.entries(pages)) assert.doesNotMatch(page.match(/<Marketing\b[^>]*>/)[0], /unlisted/, name);
  assert.doesNotMatch(read("../astro.config.mjs"), /noindex/);
});

test("each page names its address on semipress.ink, so copies elsewhere aren't listed instead", () => {
  assert.match(layout, /<link rel="canonical" href=\{new URL\(Astro\.url\.pathname, Astro\.site\)\} \/>/);
});

for (const [name, page] of Object.entries(pages)) {
  test(`${name} uses the shared layout, which carries the menu, the docs link and the setup guide`, () => {
    assert.match(page, /<Marketing\b/);
    for (const link of ['href="/setup/"', 'href="/help/"', 'href="/docs/"', "<SetupDialog"]) assert.ok(layout.includes(link), link);
  });

  test(`${name}'s setup buttons still lead somewhere without JavaScript`, () => {
    const buttons = [...page.matchAll(/<a\b[^>]*data-setup[^>]*>/g)].map((m) => m[0]);
    assert.ok(name === "the Help page" || buttons.length >= 2);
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
