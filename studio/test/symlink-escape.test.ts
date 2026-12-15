// A symlink in the content folder (Git keeps them, so a folder from someone else can
// carry one) must not let the Studio read, render or overwrite files elsewhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { renderDiagramPreview } from "../lib/diagrams.ts";
import { readDiagramSource, saveDiagram } from "../lib/make-diagram.ts";
import { panelFor } from "../lib/extensions.ts";
import { StudioError } from "../lib/errors.ts";

async function setup() {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "escape-")));
  const content = path.join(base, "content");
  const outside = path.join(base, "outside");
  await fs.mkdir(path.join(content, "diagrams"), { recursive: true });
  await fs.mkdir(outside);
  await fs.writeFile(path.join(outside, "x.html"), "<html><body><div>OUTSIDE</div></body></html>");
  await fs.writeFile(path.join(content, "site.yml"), "site_title: T\nhero:\n  headline: H\n");
  await fs.symlink(outside, path.join(content, "diagrams", "evil"));
  return { content, outside };
}

const refused = (e: unknown) => e instanceof StudioError && e.status === 400;

test("a diagrams/<topic> folder that is a symlink out of the content folder isn't rendered, read or written", async () => {
  const { content, outside } = await setup();
  await assert.rejects(renderDiagramPreview(content, "diagrams/evil/x.html"), refused);
  await assert.rejects(readDiagramSource(content, "diagrams/evil/x.html"), refused);
  await assert.rejects(saveDiagram(content, { topic: "evil", name: "new", format: "canvas", content: "<html><body><div>x</div></body></html>" }), refused);
  await assert.rejects(
    saveDiagram(content, { topic: "evil", name: "x", format: "canvas", content: "<html><body><div>OVERWRITTEN</div></body></html>", replace: "diagrams/evil/x.html" }),
    refused,
  );
  assert.equal(await fs.readFile(path.join(outside, "x.html"), "utf8"), "<html><body><div>OUTSIDE</div></body></html>");
  assert.deepEqual(await fs.readdir(outside), ["x.html"]);
});

test("a normal diagram folder still works, including the first diagram ever", async () => {
  const { content } = await setup();
  await fs.rm(path.join(content, "diagrams"), { recursive: true });
  const saved = await saveDiagram(content, { topic: "fine", name: "first", format: "canvas", content: "<html><body><div style=\"width:300px;height:100px\">x</div></body></html>" });
  assert.equal(saved.src, "diagrams/fine/first.html");
  assert.equal((await readDiagramSource(content, saved.src)).format, "canvas");
});

test("an extension's folder that is a symlink out of the content folder is refused", async () => {
  const { content, outside } = await setup();
  await fs.writeFile(path.join(content, "site.yml"), "site_title: T\nhero:\n  headline: H\nextensions:\n  hello: {}\n");
  await fs.symlink(outside, path.join(content, "hello"));
  const registry = [{ id: "hello", package: "ext-hello", meta: { name: "hello" }, studio: { panel: { label: "Hello", entry: "dist/panel.html" } } }] as never;
  await assert.rejects(panelFor(content, "hello", registry), refused);
});
