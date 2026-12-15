import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHTML } from "linkedom";
import { addPromptActions, claudeUrl, htmlWithoutPromptActions, promptTextOf } from "../lib/prompt-actions.ts";

const BLOCK =
  '<blockquote class="prompt-block"><p>Ask Claude for a title</p><p>Suggest three titles.</p><p>In a quiet voice.</p></blockquote>';

function page(html: string) {
  const { document } = parseHTML(`<!doctype html><html><body><div id="c">${html}</div></body></html>`);
  return { document, root: document.getElementById("c")! };
}

test("the prompt is everything after the title line", () => {
  const { root } = page(BLOCK);
  assert.equal(promptTextOf(root.querySelector("blockquote")!), "Suggest three titles.\n\nIn a quiet voice.");
});

test("each prompt block gets a Copy and a Run in Claude button, once", () => {
  const { root } = page(BLOCK + "<p>after</p>" + BLOCK);
  const handlers = { copy: () => {}, open: () => {} };
  addPromptActions(root, handlers);
  addPromptActions(root, handlers);
  const blocks = Array.from(root.querySelectorAll("blockquote"));
  for (const b of blocks) {
    assert.deepEqual(Array.from(b.querySelectorAll("button")).map((x) => x.textContent), ["Copy", "Run in Claude"]);
  }
  // The prompt text doesn't pick up the button labels.
  assert.equal(promptTextOf(blocks[0]), "Suggest three titles.\n\nIn a quiet voice.");
});

test("Copy copies the prompt and says so; Run opens Claude with it", async () => {
  const { root } = page(BLOCK);
  const copied: string[] = [];
  const opened: string[] = [];
  addPromptActions(root, { copy: (t) => void copied.push(t), open: (u) => void opened.push(u) });
  const [copy, run] = Array.from(root.querySelectorAll("button"));
  copy.dispatchEvent(new (root.ownerDocument.defaultView as any).Event("click"));
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(copied, ["Suggest three titles.\n\nIn a quiet voice."]);
  assert.equal(copy.textContent, "Copied!");
  run.dispatchEvent(new (root.ownerDocument.defaultView as any).Event("click"));
  assert.deepEqual(opened, [claudeUrl("Suggest three titles.\n\nIn a quiet voice.")]);
  assert.match(opened[0], /^https:\/\/claude\.ai\/new\?q=Suggest%20three%20titles/);
});

test("a refused copy leaves the label alone", async () => {
  const { root } = page(BLOCK);
  addPromptActions(root, { copy: () => Promise.reject(new Error("no")), open: () => {} });
  const copy = root.querySelector("button")!;
  copy.dispatchEvent(new (root.ownerDocument.defaultView as any).Event("click"));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(copy.textContent, "Copy");
});

test("a block that only gained buttons compares equal to the plain one", () => {
  const { root } = page(BLOCK);
  const plain = htmlWithoutPromptActions(root.querySelector("blockquote")!);
  addPromptActions(root, { copy: () => {}, open: () => {} });
  assert.equal(htmlWithoutPromptActions(root.querySelector("blockquote")!), plain);
});
