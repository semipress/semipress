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
