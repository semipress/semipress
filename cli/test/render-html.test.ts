import { test } from "node:test";
import assert from "node:assert/strict";
import { parseBody } from "../src/content/parse-markdown.ts";
import { renderHtml } from "../src/content/render-html.ts";

test("renders plain markdown to semantic HTML", () => {
  const tree = parseBody("## Heading\n\nA **bold** paragraph.\n");
  const html = renderHtml(tree, new Map());
  assert.match(html, /<h2 id="heading">Heading<\/h2>/);
  assert.match(html, /<strong>bold<\/strong>/);
});

test("gives headings stable slugified ids", () => {
  const tree = parseBody("## Why schema first\n\nSome text.\n");
  const html = renderHtml(tree, new Map());
  assert.match(html, /<h2 id="why-schema-first">Why schema first<\/h2>/);
});

test("renders a prompt directive as a blockquote with its title", () => {
  const tree = parseBody([':::prompt{title="Try this"}', "Do the thing.", ":::", ""].join("\n"));
  const html = renderHtml(tree, new Map());
  assert.match(html, /<blockquote class="prompt-block">/);
  assert.match(html, /Try this/);
  assert.match(html, /Do the thing\./);
});

test("renders a diagram directive as an img using the resolved public URL", () => {
  const tree = parseBody('::diagram{src="diagrams/x.html" alt="X" caption="Caption text"}\n');
  const html = renderHtml(tree, new Map([["diagrams/x.html", "https://example.com/x.png"]]));
  assert.match(html, /<img src="https:\/\/example\.com\/x\.png" alt="X" loading="lazy">/);
  assert.match(html, /Caption text/);
});

test("embeds explicit width and height on a diagram img when dimensions are known", () => {
  const tree = parseBody('::diagram{src="diagrams/x.html" alt="X" caption="Caption text"}\n');
  const html = renderHtml(
    tree,
    new Map([["diagrams/x.html", "https://example.com/x.png"]]),
    new Map([["diagrams/x.html", { width: 800, height: 450 }]]),
  );
  assert.match(
    html,
    /<img src="https:\/\/example\.com\/x\.png" alt="X" width="800" height="450" loading="lazy">/,
  );
});

// The Studio's preview asks for source positions, so it can scroll to the block
// the cursor is in. The published HTML must stay exactly as it was.
const SOURCE = [
  "# Title",
  "",
  "First paragraph.",
  "",
  "- one",
  "- two",
  "",
  ':::prompt{title="Ask"}',
  "Do it.",
  ":::",
  "",
  '::diagram{src="diagrams/demo/box.svg" alt="Box" caption="A box"}',
  "",
  "Last paragraph.",
  "",
].join("\n");

function positions(html: string): { tag: string; start: number; end: number }[] {
  return [...html.matchAll(/<(\w+)[^>]*? data-src-start="(\d+)" data-src-end="(\d+)"/g)].map((m) => ({
    tag: m[1],
    start: Number(m[2]),
    end: Number(m[3]),
  }));
}

test("source positions are off by default", () => {
  const html = renderHtml(parseBody(SOURCE), new Map());
  assert.doesNotMatch(html, /data-src/);
});

test("with source positions, blocks carry the offsets they came from", () => {
  const html = renderHtml(parseBody(SOURCE), new Map(), new Map(), undefined, undefined, { sourcePositions: true });
  const found = positions(html);
  const at = (needle: string) => SOURCE.indexOf(needle);
  const find = (tag: string, start: number) => found.find((p) => p.tag === tag && p.start === start);

  assert.ok(find("h1", 0), "the heading starts at 0");
  const para = find("p", at("First paragraph."));
  assert.ok(para, "a paragraph");
  assert.equal(SOURCE.slice(para!.start, para!.end), "First paragraph.");
  assert.ok(find("ul", at("- one")), "the list");
  assert.ok(find("li", at("- one")), "its first item");
  assert.ok(find("li", at("- two")), "its second item");
  const prompt = found.find((p) => p.tag === "blockquote");
  assert.equal(prompt?.start, at(':::prompt'), "a prompt block (a directive) keeps its position");
  const figure = found.find((p) => p.tag === "figure");
  assert.equal(figure?.start, at("::diagram"), "a diagram keeps its position");
  assert.ok(find("p", at("Last paragraph.")), "the last paragraph");
});

test("source positions don't change anything else in the HTML", () => {
  const tree = parseBody(SOURCE);
  const plain = renderHtml(tree, new Map());
  const marked = renderHtml(tree, new Map(), new Map(), undefined, undefined, { sourcePositions: true });
  assert.equal(marked.replace(/ data-src-(?:start|end)="\d+"/g, ""), plain);
});

// Raw HTML in a post is the author's own, but a contributor's post must not be
// able to run script on the site, so it is cleaned when the page is built.
const render = (md: string, warn?: (m: string) => void) =>
  renderHtml(parseBody(md), new Map(), new Map(), undefined, undefined, { warn });

test("raw HTML that is harmless passes through", () => {
  const html = render("Some <kbd>Ctrl</kbd> and <sup>2</sup>.\n\n<details><summary>More</summary>\n\nInside.\n\n</details>\n");
  assert.match(html, /<kbd>Ctrl<\/kbd>/);
  assert.match(html, /<sup>2<\/sup>/);
  assert.match(html, /<details><summary>More<\/summary>/);
});

test("script, iframe and style tags are removed", () => {
  const html = render('<script>alert(1)</script>\n\n<iframe src="https://evil.example"></iframe>\n\n<style>body{display:none}</style>\n\nText.\n');
  assert.doesNotMatch(html, /<script|<iframe|<style|alert\(1\)/);
  assert.match(html, /Text\./);
});

test("event handlers and javascript: links are removed", () => {
  const html = render('<img src="https://example.com/a.png" onerror="alert(1)" alt="a">\n\n<a href="javascript:alert(1)">click</a>\n');
  assert.doesNotMatch(html, /onerror|javascript:/);
  assert.match(html, /<img src="https:\/\/example\.com\/a\.png"/);
  assert.match(html, />click</);
});

test("raw HTML inside an inline position is cleaned too", () => {
  const html = render('Hello <span onclick="x()">there</span> <script>bad()</script>friend.\n');
  assert.doesNotMatch(html, /onclick|<script|bad\(\)/);
  assert.match(html, /there/);
});

test("removed pieces are reported so the author knows", () => {
  const seen: string[] = [];
  render('<iframe src="https://evil.example"></iframe>\n\n<a href="https://example.com" onclick="x()">ok</a>\n', (m) => seen.push(m));
  assert.equal(seen.length, 1);
  assert.match(seen[0], /<iframe>/);
  assert.match(seen[0], /onclick/);
});

test("clean posts report nothing", () => {
  const seen: string[] = [];
  render("# Title\n\nPlain **text** and a [link](https://example.com).\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\nNote[^1].\n\n[^1]: A footnote.\n", (m) => seen.push(m));
  assert.deepEqual(seen, []);
});

test("directive output and footnotes keep working after cleaning", () => {
  const html = render(':::prompt{title="Try"}\nDo it.\n:::\n\n::diagram{src="d.html" alt="A" caption="C"}\n\nNote[^1].\n\n[^1]: Foot.\n');
  assert.match(html, /<blockquote class="prompt-block">/);
  assert.match(html, /<figure class="diagram"><img src="d\.html" alt="A" loading="lazy">/);
  assert.match(html, /href="#user-content-fn-1"/);
  assert.match(html, /id="user-content-fn-1"/);
});

test("a typed token can't pose as trusted output", () => {
  const html = render("SEMIPRESSTRUSTED0X0X\n");
  assert.match(html, /SEMIPRESSTRUSTED0X0X/);
});

test("raw HTML inside an extension directive's body is cleaned too", async () => {
  const { buildDirectiveRuntime } = await import("../src/extensions/directives.ts");
  const runtime = buildDirectiveRuntime(
    [{ id: "demo", settings: {} } as any],
    [{ id: "demo", cli: { directives: { box: { html: (_n: any, ctx: any) => `<div class="box">${ctx.renderChildren()}</div>` } } } } as any],
    null,
  );
  const html = renderHtml(parseBody(":::box\nHi <script>bad()</script> there\n:::\n"), new Map(), new Map(), runtime);
  assert.match(html, /<div class="box">/);
  assert.doesNotMatch(html, /<script|bad\(\)/);
});

test("an image on its own line with a title becomes a figure with a caption", () => {
  const tree = parseBody('![My desk](https://cdn.example/desk.jpg "My desk, in its corner.")\n');
  const html = renderHtml(tree, new Map());
  assert.match(html, /<figure class="image"><img src="https:\/\/cdn\.example\/desk\.jpg" alt="My desk"[^>]*><figcaption>My desk, in its corner\.<\/figcaption><\/figure>/);
  assert.doesNotMatch(html, /<p><img/);
});

test("an image without a title, or inside a sentence, stays a plain image", () => {
  const plain = renderHtml(parseBody("![A desk](https://cdn.example/desk.jpg)\n"), new Map());
  assert.doesNotMatch(plain, /<figure|<figcaption/);
  const inline = renderHtml(parseBody('See ![icon](https://cdn.example/i.png "Icon") here.\n'), new Map());
  assert.doesNotMatch(inline, /<figure|<figcaption/);
});
