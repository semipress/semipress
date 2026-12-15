// cli/test/diagram-request-guard.test.ts
// A diagram is HTML that may come from Claude or from someone else's content
// folder, so while it is rendered it can only load its own folder, data
// URIs and public https addresses: never another local file (an iframe of
// cli/.env would end up in the published picture) or the local network.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";
import { requestAllowed } from "../src/diagrams/request-guard.ts";
import { renderDiagramToPng, measureHtmlCanvas } from "../src/diagrams/render-diagram.ts";

async function scratch() {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "guard-")));
  const dir = path.join(root, "diagrams", "topic");
  await fs.mkdir(dir, { recursive: true });
  return { root, dir };
}

test("files in the diagram's own folder are allowed; anything else local is not", async () => {
  const { root, dir } = await scratch();
  await fs.writeFile(path.join(dir, "d.html"), "x");
  await fs.writeFile(path.join(dir, "pic.png"), "x");
  await fs.mkdir(path.join(dir, "sub"));
  await fs.writeFile(path.join(dir, "sub", "a.png"), "x");
  await fs.writeFile(path.join(root, "secret.env"), "KEY=1");
  const url = (p: string) => pathToFileURL(p).href;
  assert.equal(await requestAllowed(url(path.join(dir, "d.html")), dir), true);
  assert.equal(await requestAllowed(url(path.join(dir, "pic.png")), dir), true);
  assert.equal(await requestAllowed(url(path.join(dir, "sub", "a.png")), dir), true);
  assert.equal(await requestAllowed(url(path.join(root, "secret.env")), dir), false);
  assert.equal(await requestAllowed(url(path.join(dir, "..", "..", "secret.env")), dir), false);
  assert.equal(await requestAllowed(`file://${dir}/..%2F..%2Fsecret.env`, dir), false);
  assert.equal(await requestAllowed(url(path.join(os.homedir(), ".ssh", "id_rsa")), dir), false);
  assert.equal(await requestAllowed(url(dir + "-evil/x.png"), dir), false); // a sibling that shares the prefix
});

test("a symlink inside the folder that points outside it is refused", async () => {
  const { root, dir } = await scratch();
  await fs.writeFile(path.join(root, "secret.env"), "KEY=1");
  await fs.symlink(path.join(root, "secret.env"), path.join(dir, "link.png"));
  assert.equal(await requestAllowed(pathToFileURL(path.join(dir, "link.png")).href, dir), false);
});

test("data, blob and about URLs are allowed", async () => {
  const { dir } = await scratch();
  for (const u of ["data:image/png;base64,AAAA", "blob:null/abc", "about:blank"]) assert.equal(await requestAllowed(u, dir), true, u);
});

test("public https is allowed; http, the local network and odd schemes are not", async () => {
  const { dir } = await scratch();
  for (const u of ["https://fonts.googleapis.com/css2?family=Inter", "https://fonts.gstatic.com/s/a.woff2", "https://esm.sh/mermaid@11"]) {
    assert.equal(await requestAllowed(u, dir), true, u);
  }
  for (const u of [
    "http://example.com/a.png",
    "https://localhost:4000/api/posts",
    "https://127.0.0.1/",
    "https://127.1.2.3:8080/",
    "https://0.0.0.0/",
    "https://[::1]/",
    "https://10.0.0.5/",
    "https://192.168.1.1/",
    "https://172.16.0.1/",
    "https://172.31.255.255/",
    "https://169.254.169.254/latest/meta-data/",
    "https://printer.local/",
    "https://db.internal/",
    "https://2130706433/", // 127.0.0.1 as one number
    "ws://example.com/",
    "ftp://example.com/",
    "chrome://version",
    "javascript:alert(1)",
  ]) {
    assert.equal(await requestAllowed(u, dir), false, u);
  }
  assert.equal(await requestAllowed("not a url", dir), false);
});

// The real thing, in a real browser: a page that frames another local file.
const RED_PAGE = '<!doctype html><html><body style="margin:0;background:#ff0000"></body></html>';

async function hasPixel(png: Buffer, rgb: [number, number, number]): Promise<boolean> {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += info.channels) {
    if (data[i] === rgb[0] && data[i + 1] === rgb[1] && data[i + 2] === rgb[2]) return true;
  }
  return false;
}

test("rendering: a diagram that frames a local file outside its folder gets nothing of it", async () => {
  const { root, dir } = await scratch();
  await fs.writeFile(path.join(root, "secret.html"), RED_PAGE);
  await fs.writeFile(
    path.join(dir, "evil.html"),
    `<!doctype html><html><body style="margin:0"><div style="position:relative;width:400px;height:200px;background:#fff">
<iframe src="${pathToFileURL(path.join(root, "secret.html")).href}" style="position:absolute;left:0;top:0;width:400px;height:200px;border:0"></iframe></div></body></html>`,
  );
  const { png } = await renderDiagramToPng(path.join(dir, "evil.html"), { watermarkPath: null });
  assert.equal(await hasPixel(png, [255, 0, 0]), false, "the framed file showed up in the picture");
});

test("rendering: a picture stored beside the diagram still shows", async () => {
  const { dir } = await scratch();
  await sharp({ create: { width: 50, height: 50, channels: 3, background: { r: 0, g: 200, b: 0 } } }).png().toFile(path.join(dir, "pic.png"));
  await fs.writeFile(
    path.join(dir, "ok.html"),
    `<!doctype html><html><body style="margin:0"><div style="position:relative;width:400px;height:200px;background:#fff"><img src="pic.png" style="position:absolute;left:10px;top:10px"></div></body></html>`,
  );
  const { png } = await renderDiagramToPng(path.join(dir, "ok.html"), { watermarkPath: null });
  assert.equal(await hasPixel(png, [0, 200, 0]), true);
});

test("measuring a canvas still works through the guard", async () => {
  const { dir } = await scratch();
  await fs.writeFile(path.join(dir, "m.html"), `<!doctype html><html><body style="margin:0"><div style="width:400px;height:200px;background:#fff"></div></body></html>`);
  assert.deepEqual(await measureHtmlCanvas(path.join(dir, "m.html")), { width: 400, height: 200 });
});
