import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { checkSite, parseCheckArgs, sampleSlugs } from "../src/check-site/check.ts";
import { UsageError } from "../src/errors.ts";

async function content(site: string, posts: Record<string, string>) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "semi-check-"));
  await fs.writeFile(path.join(dir, "site.yml"), site);
  for (const [slug, front] of Object.entries(posts)) {
    await fs.mkdir(path.join(dir, "posts", slug), { recursive: true });
    await fs.writeFile(path.join(dir, "posts", slug, "post.md"), `---\ntitle: ${slug}\nslug: ${slug}\n${front}---\n\nBody\n`);
  }
  return dir;
}

// A site that answers like a Semipress site: posts at /p/<slug> (and .md), the rest goes to the old site.
type Reply = { status: number; location?: string; type?: string };
function fakeSite(host: string, slugs: string[], old = "https://old.substack.com"): typeof fetch {
  return (async (url: string) => {
    const u = new URL(url);
    const reply = ((): Reply => {
      if (u.host !== host) return { status: 200 };
      if (u.pathname === "/") return { status: 200 };
      const m = u.pathname.match(/^\/p\/([^/]+?)(\.md)?$/);
      if (m && slugs.includes(m[1])) return { status: 200, type: m[2] ? "text/markdown; charset=utf-8" : "text/html" };
      if (u.pathname === "/feed") return { status: 200, type: "application/rss+xml" };
      return { status: 307, location: old + u.pathname + u.search };
    })();
    return new Response(reply.status === 200 ? "ok" : null, { status: reply.status, headers: { ...(reply.location ? { location: reply.location } : {}), "content-type": reply.type ?? "text/html" } });
  }) as unknown as typeof fetch;
}

test("a healthy cutover passes: posts load, markdown works, unknown addresses go to the old site", async () => {
  const dir = await content("site_title: T\nsite_url: https://example.com\nprevious_site_url: https://old.substack.com\n", { one: "status: published\n", two: "status: published\n" });
  const r = await checkSite({ address: "https://example.com", contentDir: dir }, fakeSite("example.com", ["one", "two"]));
  assert.deepEqual(r.checks.filter((c) => c.status !== "ok"), []);
  assert.equal(r.failed, 0);
});

test("only published, public posts are checked; drafts and paid posts are not", async () => {
  const dir = await content("site_title: T\n", { a: "status: published\n", b: "status: draft\n", c: "status: published\naudience: paid\n" });
  assert.deepEqual(await sampleSlugs(dir, 10), ["a"]);
});

test("a long archive is sampled evenly, not all fetched", async () => {
  const posts: Record<string, string> = {};
  for (let i = 0; i < 50; i++) posts[`p${String(i).padStart(2, "0")}`] = "status: published\n";
  const dir = await content("site_title: T\n", posts);
  const s = await sampleSlugs(dir, 10);
  assert.equal(s.length, 10);
  assert.equal(s[0], "p00");
  assert.ok(s.includes("p49"));
});

test("a post that doesn't load is a failure that names the address, and says the likely cause", async () => {
  const dir = await content("site_title: T\nprevious_site_url: https://old.substack.com\n", { one: "status: published\n", missing: "status: published\n" });
  const r = await checkSite({ address: "https://example.com", contentDir: dir }, fakeSite("example.com", ["one"]));
  const bad = r.checks.find((c) => c.status === "fail" && /\/p\/missing/.test(c.what));
  assert.ok(bad);
  assert.match(bad!.fix, /Update site|publish/i);
  assert.equal(r.failed, 1);
});

test("an address that doesn't answer says so in plain words (DNS, certificate)", async () => {
  const dir = await content("site_title: T\n", { one: "status: published\n" });
  const down = (async () => {
    throw new TypeError("fetch failed");
  }) as unknown as typeof fetch;
  const r = await checkSite({ address: "https://example.com", contentDir: dir }, down);
  assert.equal(r.checks[0].status, "fail");
  assert.match(r.checks[0].fix, /DNS|certificate|few minutes/i);
});

test("an unknown address that doesn't go to the old site is flagged when previous_site_url is set", async () => {
  const dir = await content("site_title: T\nprevious_site_url: https://old.substack.com\n", { one: "status: published\n" });
  const wrong = (async (url: string) => (new URL(url).pathname.startsWith("/p/one") ? new Response("ok", { status: 200, headers: { "content-type": "text/html" } }) : new Response(null, { status: 404 }))) as unknown as typeof fetch;
  const r = await checkSite({ address: "https://example.com", contentDir: dir }, wrong);
  assert.ok(r.checks.some((c) => c.status === "fail" && /old address|previous/i.test(c.what + c.fix)));
});

test("a site_url that differs from the address is a warning", async () => {
  const dir = await content("site_title: T\nsite_url: https://other.example\n", { one: "status: published\n" });
  const r = await checkSite({ address: "https://example.com", contentDir: dir }, fakeSite("example.com", ["one"]));
  assert.ok(r.checks.some((c) => c.status === "warn" && /site_url|Site address/i.test(c.what)));
});

test("flags: needs an address and a content folder", () => {
  assert.deepEqual(parseCheckArgs(["https://example.com", "--content-dir", "c"]), { help: false, json: false, address: "https://example.com", contentDir: "c" });
  assert.throws(() => parseCheckArgs(["--content-dir", "c"]), UsageError);
  assert.throws(() => parseCheckArgs(["not an address", "--content-dir", "c"]), UsageError);
});
