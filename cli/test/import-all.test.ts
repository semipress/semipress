// cli/test/import-all.test.ts
// `semi import --all`: every free post of a Substack publication. Network is faked.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import fsp from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { importAll, listSubstackArchive, type ArchiveEntry, type ImportAllDeps } from "../src/import/import-all.js";
import { NetworkError } from "../src/errors.js";

const fixtures = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "import");
const page = (n: string) => fs.readFileSync(path.join(fixtures, n), "utf8");
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const tmp = () => fsp.mkdtemp(path.join(os.tmpdir(), "semi-import-all-"));

const entry = (slug: string, over: Partial<ArchiveEntry> = {}): ArchiveEntry => ({
  slug,
  title: slug,
  type: "newsletter",
  audience: "everyone",
  url: `https://quiet.example/p/${slug}`,
  ...over,
});

function deps(archive: ArchiveEntry[], over: Partial<ImportAllDeps> = {}): ImportAllDeps {
  return {
    listArchive: async () => archive,
    fetchPage: async (url) => ({ html: page("substack-post.html"), url }),
    downloadImage: async () => ({ bytes: PNG, contentType: "image/png" }),
    sleep: async () => {},
    ...over,
  };
}

test("imports every free post, skips paid posts and podcasts, and says why", async () => {
  const dir = await tmp();
  const report = await importAll(
    { site: "https://quiet.example", contentDir: dir },
    deps([entry("one"), entry("two"), entry("paid", { audience: "only_paid" }), entry("pod", { type: "podcast" })]),
  );
  assert.deepEqual(report.imported.map((i) => i.slug), ["one", "two"]);
  assert.deepEqual(report.skipped.map((s) => [s.slug, s.reason]), [
    ["paid", "for paid subscribers"],
    ["pod", "a podcast episode"],
  ]);
  assert.deepEqual(report.failed, []);
  await fsp.access(path.join(dir, "posts", "one", "post.md"));
  await fsp.access(path.join(dir, "posts", "two", "post.md"));
});

test("a post already in the folder is skipped, not overwritten", async () => {
  const dir = await tmp();
  await fsp.mkdir(path.join(dir, "posts", "one"), { recursive: true });
  await fsp.writeFile(path.join(dir, "posts", "one", "post.md"), "mine");
  const report = await importAll({ site: "https://quiet.example", contentDir: dir }, deps([entry("one"), entry("two")]));
  assert.deepEqual(report.imported.map((i) => i.slug), ["two"]);
  assert.equal(report.skipped[0].reason, "already in your folder");
  assert.equal(await fsp.readFile(path.join(dir, "posts", "one", "post.md"), "utf8"), "mine");
});

test("one post failing doesn't stop the rest", async () => {
  const dir = await tmp();
  const report = await importAll(
    { site: "https://quiet.example", contentDir: dir },
    deps([entry("bad"), entry("good")], {
      fetchPage: async (url) => {
        if (url.endsWith("/bad")) throw new NetworkError("The site said no");
        return { html: page("substack-post.html"), url };
      },
    }),
  );
  assert.deepEqual(report.imported.map((i) => i.slug), ["good"]);
  assert.equal(report.failed.length, 1);
  assert.match(report.failed[0].error, /The site said no/);
  await assert.rejects(fsp.access(path.join(dir, "posts", "bad")));
});

test("--limit stops after that many imports, and waits between posts", async () => {
  const dir = await tmp();
  let sleeps = 0;
  const report = await importAll(
    { site: "https://quiet.example", contentDir: dir, limit: 2 },
    deps([entry("a"), entry("b"), entry("c")], { sleep: async () => void sleeps++ }),
  );
  assert.deepEqual(report.imported.map((i) => i.slug), ["a", "b"]);
  assert.ok(sleeps >= 1);
});

test("the Substack archive list is read page by page, following its cursor", async () => {
  const calls: string[] = [];
  const fakeFetch = (async (url: string) => {
    calls.push(url);
    const cursor = new URL(url).searchParams.get("cursor");
    const body = !cursor
      ? { posts: Array.from({ length: 25 }, (_, i) => ({ slug: `p${i}`, title: `P${i}`, type: "newsletter", audience: "everyone", canonical_url: `https://quiet.example/p/p${i}` })), nextCursor: "abc==" }
      : { posts: [{ slug: "last", title: "Last", type: "newsletter", audience: "only_paid" }], nextCursor: null };
    return new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  const list = await listSubstackArchive("https://quiet.example/", fakeFetch);
  assert.equal(list.length, 26);
  assert.equal(list[25].url, "https://quiet.example/p/last");
  assert.equal(list[25].audience, "only_paid");
  assert.equal(calls.length, 2);
  assert.equal(calls[0], "https://quiet.example/api/v1/archive?limit=25");
  assert.equal(calls[1], "https://quiet.example/api/v1/archive?limit=25&cursor=abc%3D%3D");
});

test("a site without Substack's post list gets a plain message", async () => {
  const notJson = (async () => new Response("<html>nope</html>", { headers: { "content-type": "text/html" } })) as unknown as typeof fetch;
  await assert.rejects(listSubstackArchive("https://blog.example", notJson), /works for Substack publications.*one at a time/s);
  const missing = (async () => new Response("", { status: 404 })) as unknown as typeof fetch;
  await assert.rejects(listSubstackArchive("https://blog.example", missing), /works for Substack publications/);
});

test("a post's address from the list is used only if it's on the publication's own address", async () => {
  const fakeFetch = (async () =>
    new Response(JSON.stringify({ posts: [
      { slug: "a", title: "A", type: "newsletter", audience: "everyone", canonical_url: "https://quiet.example/p/a-renamed" },
      { slug: "b", title: "B", type: "newsletter", audience: "everyone", canonical_url: "http://169.254.169.254/latest" },
      { slug: "c", title: "C", type: "newsletter", audience: "everyone", canonical_url: "https://other.example/p/c" },
    ], nextCursor: null }), { headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
  const list = await listSubstackArchive("https://quiet.example", fakeFetch);
  assert.deepEqual(list.map((e) => e.url), ["https://quiet.example/p/a-renamed", "https://quiet.example/p/b", "https://quiet.example/p/c"]);
});

test("a list that says there is more but gives nothing new stops with a plain message", async () => {
  const stuck = (async () =>
    new Response(JSON.stringify({ posts: [{ slug: "a", title: "A", type: "newsletter", audience: "everyone" }], nextCursor: "same" }), { headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
  await assert.rejects(listSubstackArchive("https://quiet.example", stuck), /may be incomplete/);
});

test("a full first page with no way to ask for more is an error, not a quiet half-import", async () => {
  const rows = Array.from({ length: 25 }, (_, i) => ({ slug: `p${i}`, title: `P${i}`, type: "newsletter", audience: "everyone" }));
  const full = (async () => new Response(JSON.stringify(rows), { headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
  await assert.rejects(listSubstackArchive("https://quiet.example", full), /may be incomplete/);
  const short = (async () => new Response(JSON.stringify(rows.slice(0, 3)), { headers: { "content-type": "application/json" } })) as unknown as typeof fetch;
  assert.equal((await listSubstackArchive("https://quiet.example", short)).length, 3);
});

test("links between the imported posts are rewritten, with the count in the report; other links stay", async () => {
  const dir = await tmp();
  const withLinks = (url: string) =>
    page("substack-post.html").replace(
      'class="body markup">',
      `class="body markup"><p>See <a href="https://quiet.example/p/two">two</a>, <a href="https://old.substack.com/p/one?r=1">one</a>, <a href="https://quiet.example/p/gone">gone</a> and <a href="https://elsewhere.example/p/two">elsewhere</a>.</p>`,
    ).replace("</html>", `<!-- ${url} --></html>`);
  const report = await importAll(
    { site: "https://quiet.example", contentDir: dir, alsoHosts: ["old.substack.com"] },
    deps([entry("one"), entry("two")], { fetchPage: async (url) => ({ html: withLinks(url), url }) }),
  );
  const md = await fsp.readFile(path.join(dir, "posts", "one", "post.md"), "utf8");
  assert.match(md, /\[two\]\(\/p\/two\)/);
  assert.match(md, /\[one\]\(\/p\/one\)/);
  assert.match(md, /\(https:\/\/quiet\.example\/p\/gone\)/);
  assert.match(md, /\(https:\/\/elsewhere\.example\/p\/two\)/);
  assert.equal(report.links.rewritten, 4); // two links in each of the two posts
  // The fixture page already links to another-post, which isn't imported, so it is listed too.
  assert.deepEqual(report.links.leftOnSubstack.map((l) => [l.slug, l.url.split("/p/")[1]]), [["one", "gone"], ["one", "another-post"], ["two", "gone"], ["two", "another-post"]]);
});
