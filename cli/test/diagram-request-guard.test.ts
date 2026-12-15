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
import { chromium } from "playwright";
import http from "node:http";
import { guardContext, requestAllowed } from "../src/diagrams/request-guard.ts";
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

test("only the font and library hosts diagrams use are allowed over https; every other address, http and odd scheme is not", async () => {
  const { dir } = await scratch();
  for (const u of [
    "https://fonts.googleapis.com/css2?family=Inter",
    "https://fonts.gstatic.com/s/a.woff2",
    "https://esm.sh/mermaid@11.17.2/dist/mermaid.esm.min.mjs",
    "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js",
    "https://cdnjs.cloudflare.com/ajax/libs/x/1/x.js",
    "https://unpkg.com/x@1/x.js",
  ]) {
    assert.equal(await requestAllowed(u, dir), true, u);
  }
  for (const u of [
    "http://example.com/a.png",
    "https://example.com/a.png",
    "https://evil.example/redirect-me",
    "https://fonts.googleapis.com.evil.example/",
    "https://evil.example/fonts.googleapis.com",
    "https://user@evil.example/",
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

// WebSockets don't go through the request rule, so they are closed outright.
test("a page can't open a WebSocket to a service on this computer", async () => {
  const { dir } = await scratch();
  const server = http.createServer();
  let upgrades = 0;
  server.on("upgrade", (_req, socket) => {
    upgrades++;
    socket.destroy();
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const port = (server.address() as { port: number }).port;
  await fs.writeFile(path.join(dir, "ws.html"), "<!doctype html><html><body></body></html>");
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext();
    await guardContext(context, path.join(dir, "ws.html"));
    const page = await context.newPage();
    await page.goto(pathToFileURL(path.join(dir, "ws.html")).href);
    await page.evaluate(
      (url) =>
        new Promise<void>((resolve) => {
          const ws = new WebSocket(url);
          ws.onclose = () => resolve();
          ws.onerror = () => resolve();
          setTimeout(resolve, 2000);
        }),
      `ws://127.0.0.1:${port}`,
    );
    assert.equal(upgrades, 0, "the page reached the local service");
  } finally {
    await browser.close();
    server.close();
  }
});

test("rendering stops with a clear message when a diagram never finishes", async () => {
  const { dir } = await scratch();
  await fs.writeFile(
    path.join(dir, "hang.html"),
    `<!doctype html><html><body><div style="width:400px;height:200px"></div><script>for(;;){}</script></body></html>`,
  );
  const started = Date.now();
  await assert.rejects(renderDiagramToPng(path.join(dir, "hang.html"), { watermarkPath: null, timeoutMs: 2000 }), /took too long/);
  assert.ok(Date.now() - started < 15000, "gave up in good time");
  await assert.rejects(measureHtmlCanvas(path.join(dir, "hang.html"), { timeoutMs: 2000 }), /took too long/);
});
