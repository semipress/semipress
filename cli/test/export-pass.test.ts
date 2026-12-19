import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { strToU8, zipSync } from "fflate";
import { importExport, parseExportCsv, readExport } from "../src/import/export-pass.ts";
import { ValidationError } from "../src/errors.ts";

const tmp = () => fs.mkdtemp(path.join(os.tmpdir(), "semi-export-"));
const PNG = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
const HEADER = "post_id,post_date,is_published,email_sent_at,inbox_sent_at,type,audience,title,subtitle,podcast_url";
const csvRow = (r: Record<string, string>) =>
  [r.post_id, r.post_date ?? "", r.is_published ?? "true", "", "", r.type ?? "newsletter", r.audience ?? "everyone", r.title ?? "", r.subtitle ?? "", r.podcast_url ?? ""].map((v) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(",");
const LONG = "<p>" + "A sentence that is long enough to count as a real post body. ".repeat(12) + "</p>";
const body = (extra = "") => `<p>First paragraph with a <a href="https://semitechnicals.com/p/other">link</a>.</p>${extra}${LONG}`;

type Entry = { row: Record<string, string>; html?: string };
function makeFolder(entries: Entry[]) {
  const csv = [HEADER, ...entries.map((e) => csvRow(e.row))].join("\n") + "\n";
  const files: Record<string, string> = { "posts.csv": csv };
  for (const e of entries) if (e.html !== undefined) files[`posts/${e.row.post_id}.html`] = e.html;
  return files;
}
async function writeFolder(files: Record<string, string>) {
  const dir = await tmp();
  for (const [name, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(dir, name)), { recursive: true });
    await fs.writeFile(path.join(dir, name), text);
  }
  return dir;
}
const deps = { downloadImage: async () => ({ bytes: PNG, contentType: "image/png" }) };
const opts = (dir: string, exportPath: string, more = {}) => ({ exportPath, site: "https://quiet.example", contentDir: dir, ...more });

test("the CSV is read by column name, with quoted commas and line breaks", () => {
  const rows = parseExportCsv([HEADER, csvRow({ post_id: "1.a-b", title: 'A, "quoted"\ntitle', post_date: "2026-10-07T09:54:44.746Z" })].join("\n"));
  assert.equal(rows[0].slug, "a-b");
  assert.equal(rows[0].title, 'A, "quoted"\ntitle');
  assert.equal(rows[0].date, "2026-10-07T09:54:44.746Z");
  assert.equal(rows[0].isPublished, true);
});

test("a CSV missing a column says which one", () => {
  assert.throws(() => parseExportCsv("post_id,title\n1.a,T\n"), (e: Error) => e instanceof ValidationError && /is_published/.test(e.message));
});

test("a zip is read for posts.csv and posts/*.html only: the subscriber list is never opened", async () => {
  const files = makeFolder([{ row: { post_id: "1.a-post", title: "A post" }, html: body() }]);
  const zip = zipSync({
    "posts.csv": strToU8(files["posts.csv"]),
    "posts/1.a-post.html": strToU8(files["posts/1.a-post.html"]),
    "email_list.example.csv": new Uint8Array([1, 2, 3, 4]), // not a valid compressed entry: opening it would throw
  });
  const dir = await tmp();
  const file = path.join(dir, "substack-export.zip");
  await fs.writeFile(file, zip);
  const ex = await readExport(file);
  assert.equal(ex.rows.length, 1);
  assert.match((await ex.readBody("1.a-post"))!, /First paragraph/);
});

test("a zip wrapped in one extra folder is still found", async () => {
  const files = makeFolder([{ row: { post_id: "1.a-post", title: "A post" }, html: body() }]);
  const zip = zipSync({ "export/posts.csv": strToU8(files["posts.csv"]), "export/posts/1.a-post.html": strToU8(files["posts/1.a-post.html"]) });
  const dir = await tmp();
  const file = path.join(dir, "e.zip");
  await fs.writeFile(file, zip);
  assert.equal((await readExport(file)).rows.length, 1);
});

test("a published free post is created with the CSV's title, subtitle and exact date, the slug after the first dot, and its words unchanged", async () => {
  const content = await tmp();
  const exp = await writeFolder(makeFolder([{ row: { post_id: "186701203.thinking-mode", title: "Thinking Mode", subtitle: "A luxury you can afford", post_date: "2026-02-04T16:35:51.875Z" }, html: body() }]));
  const r = await importExport(opts(content, exp), deps);
  assert.deepEqual(r.created.map((c) => [c.slug, c.status]), [["thinking-mode", "published"]]);
  const md = await fs.readFile(path.join(content, "posts", "thinking-mode", "post.md"), "utf8");
  assert.match(md, /^title: Thinking Mode$/m);
  assert.match(md, /^subtitle: A luxury you can afford$/m);
  assert.match(md, /^publish_at: .?2026-02-04T16:35:51\.875Z/m);
  assert.match(md, /^status: published$/m);
  assert.ok(!/^audience:/m.test(md));
  assert.match(md, /A sentence that is long enough to count as a real post body\./);
});

test("Substack drafts are skipped unless drafts are asked for, then they come in as drafts", async () => {
  const exp = await writeFolder(makeFolder([{ row: { post_id: "2.a-draft", title: "A draft", is_published: "false", post_date: "2026-03-01T00:00:00.000Z" }, html: body() }]));
  const off = await importExport(opts(await tmp(), exp), deps);
  assert.deepEqual(off.created, []);
  assert.match(off.skipped[0].reason, /draft/);
  assert.equal(off.draftsAvailable, 1);
  const content = await tmp();
  const on = await importExport(opts(content, exp, { includeDrafts: true }), deps);
  assert.deepEqual(on.created.map((c) => [c.slug, c.status]), [["a-draft", "draft"]]);
});

test("a paid post comes in as a draft marked audience: paid, even if Substack had published it", async () => {
  const content = await tmp();
  const exp = await writeFolder(makeFolder([{ row: { post_id: "3.members-only", title: "Members only", audience: "only_paid", is_published: "true", post_date: "2026-04-01T00:00:00.000Z" }, html: body() }]));
  const r = await importExport(opts(content, exp), deps);
  assert.deepEqual(r.created.map((c) => [c.slug, c.status, c.audience, c.originalAudience]), [["members-only", "draft", "paid", "only_paid"]]);
  const md = await fs.readFile(path.join(content, "posts", "members-only", "post.md"), "utf8");
  assert.match(md, /^status: draft$/m);
  assert.match(md, /^audience: paid$/m);
});

test("empty drafts, podcasts and videos are skipped with a reason", async () => {
  const exp = await writeFolder(makeFolder([
    { row: { post_id: "4.empty", title: "", is_published: "false" }, html: "<p></p>" },
    { row: { post_id: "5.a-pod", title: "Pod", type: "podcast", post_date: "2026-01-01T00:00:00.000Z" }, html: body() },
    { row: { post_id: "6.a-vid", title: "Vid", type: "video", post_date: "2026-01-01T00:00:00.000Z" }, html: body() },
  ]));
  const r = await importExport(opts(await tmp(), exp, { includeDrafts: true }), deps);
  assert.deepEqual(r.created, []);
  assert.deepEqual(r.skipped.map((s) => s.slug), ["empty", "a-pod", "a-vid"]);
});

test("a post already in the folder only gets a missing date or subtitle; its body and anything the writer set stay", async () => {
  const content = await tmp();
  await fs.mkdir(path.join(content, "posts", "thinking-mode"), { recursive: true });
  const original = "---\ntitle: My own title\nslug: thinking-mode\nstatus: published\n---\n\nThe writer's own words.\n";
  await fs.writeFile(path.join(content, "posts", "thinking-mode", "post.md"), original);
  const exp = await writeFolder(makeFolder([{ row: { post_id: "7.thinking-mode", title: "Thinking Mode", subtitle: "A subtitle", post_date: "2026-02-04T16:35:51.875Z" }, html: body() }]));
  const r = await importExport(opts(content, exp), deps);
  assert.deepEqual(r.updated.map((u) => [u.slug, u.filled]), [["thinking-mode", ["subtitle", "publish_at"]]]);
  const md = await fs.readFile(path.join(content, "posts", "thinking-mode", "post.md"), "utf8");
  assert.match(md, /^title: My own title$/m);
  assert.match(md, /^subtitle: A subtitle$/m);
  assert.match(md, /The writer's own words\.\n$/);
  assert.ok(!md.includes("A sentence that is long enough"));
  // a second run changes nothing
  const again = await importExport(opts(content, exp), deps);
  assert.deepEqual(again.updated, []);
});

test("links between the posts that came across are pointed at the new site", async () => {
  const content = await tmp();
  const exp = await writeFolder(makeFolder([
    { row: { post_id: "8.one", title: "One", post_date: "2026-01-01T00:00:00.000Z" }, html: body() }, // links to semitechnicals.com/p/other
    { row: { post_id: "9.other", title: "Other", post_date: "2026-01-02T00:00:00.000Z" }, html: body() },
  ]));
  const r = await importExport(opts(content, exp, { alsoHosts: ["semitechnicals.com"] }), deps);
  assert.ok(r.links.rewritten >= 1);
  assert.match(await fs.readFile(path.join(content, "posts", "one", "post.md"), "utf8"), /\(\/p\/other\)/);
});
