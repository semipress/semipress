// cli/test/real-path.test.ts
// A path that looks like it is inside the content folder can be a symlink
// (Git stores them) to a file anywhere on the computer. These checks are about
// where a path really ends up.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { realInside, realInsideOrNew } from "../src/content/real-path.ts";
import { resolveSiteImages, parseSiteYml } from "../src/sync/sync-site.ts";
import { ValidationError } from "../src/errors.ts";

async function setup() {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "realpath-")));
  const root = path.join(base, "content");
  await fs.mkdir(path.join(root, "assets"), { recursive: true });
  await fs.writeFile(path.join(base, "secret.env"), "SECRET=1");
  await fs.writeFile(path.join(root, "assets", "ok.png"), "png");
  return { base, root };
}

test("realInside: inside, outside, missing", async () => {
  const { base, root } = await setup();
  assert.equal((await realInside(root, path.join(root, "assets", "ok.png"))).kind, "ok");
  assert.equal((await realInside(root, path.join(root, "assets", "nope.png"))).kind, "missing");
  assert.equal((await realInside(root, path.join(base, "secret.env"))).kind, "outside");
  await fs.symlink(path.join(base, "secret.env"), path.join(root, "assets", "leak.png"));
  assert.equal((await realInside(root, path.join(root, "assets", "leak.png"))).kind, "outside");
  await fs.symlink(base, path.join(root, "linked-dir"));
  assert.equal((await realInside(root, path.join(root, "linked-dir", "secret.env"))).kind, "outside");
  // A symlink that stays inside is fine.
  await fs.symlink(path.join(root, "assets", "ok.png"), path.join(root, "assets", "alias.png"));
  assert.equal((await realInside(root, path.join(root, "assets", "alias.png"))).kind, "ok");
});

test("realInsideOrNew: a file that doesn't exist yet is judged by the folder it would go in", async () => {
  const { base, root } = await setup();
  await fs.mkdir(path.join(root, "diagrams"));
  assert.equal(await realInsideOrNew(root, path.join(root, "diagrams", "t", "new.html")), true);
  await fs.symlink(base, path.join(root, "diagrams", "evil"));
  assert.equal(await realInsideOrNew(root, path.join(root, "diagrams", "evil", "new.html")), false);
});

test("a site image that is a symlink to a file outside the content folder is refused", async () => {
  const { base, root } = await setup();
  await fs.symlink(path.join(base, "secret.env"), path.join(root, "assets", "logo.png"));
  const siteFile = path.join(root, "site.yml");
  await fs.writeFile(siteFile, "site_title: T\nhero:\n  headline: H\nimages:\n  logo: assets/logo.png\n");
  const data = parseSiteYml(await fs.readFile(siteFile, "utf8"), siteFile);
  await assert.rejects(resolveSiteImages(data, siteFile), (e: Error) => e instanceof ValidationError && /inside the content folder/.test(e.message));
});
