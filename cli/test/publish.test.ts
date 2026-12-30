import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { publishContent, summarize, type PublishItem } from "../src/publish.ts";
import { closeSql } from "../src/db.ts";
import { ValidationError } from "../src/errors.ts";

const RUN_DB_TESTS = Boolean(process.env.SUPABASE_DB_URL);

test("summarize counts each action", () => {
  const items: PublishItem[] = [
    { slug: "a", action: "synced", sources: [] },
    { slug: "b", action: "unchanged", sources: [] },
    { slug: "c", action: "would-sync", sources: [] },
    { slug: "d", action: "would-sync", sources: [] },
    { slug: "e", action: "would-remove", sources: [] },
    { slug: "f", action: "removed", sources: [] },
  ];
  assert.deepEqual(summarize(items), { synced: 1, unchanged: 1, wouldSync: 2, removed: 1, wouldRemove: 1 });
});

async function makeContentDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "semi-publish-"));
  const slug = `studio-test-${Date.now()}`;
  await fs.mkdir(path.join(dir, "posts", slug), { recursive: true });
  await fs.mkdir(path.join(dir, "diagrams", "demo"), { recursive: true });
  await fs.writeFile(
    path.join(dir, "site.yml"),
    "site_title: Test\nhero:\n  headline: H\n  subheadline: S\nnav:\n  - label: About\n    href: /about\nbio: Bio.\n",
  );
  await fs.writeFile(
    path.join(dir, "posts", slug, "post.md"),
    `---\ntitle: Test\nslug: ${slug}\nstatus: draft\n---\n\n::diagram{src="diagrams/demo/box.svg" alt="Box" caption="Box"}\n`,
  );
  await fs.writeFile(
    path.join(dir, "diagrams", "demo", "box.svg"),
    '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="50"><rect width="100" height="50" fill="#2f6e57"/></svg>',
  );
  return dir;
}

// Dry run only: reads the database to compare, writes nothing.
test("dry run reports each item with its source files", { skip: !RUN_DB_TESTS }, async () => {
  const dir = await makeContentDir();
  const seen: string[] = [];
  try {
    const result = await publishContent(dir, { dryRun: true, onItem: (kind, item) => seen.push(`${kind}:${item.slug}`) });
    const post = result.posts[0];
    assert.equal(post.action, "would-sync");
    assert.deepEqual(post.sources, [path.join("posts", post.slug, "post.md"), "diagrams/demo/box.svg"]);
    assert.deepEqual(result.site[0].sources, ["site.yml"]);
    assert.equal(result.summary.wouldSync, result.site.length + result.posts.length);
    // Any other posts already in the database show as would-remove after it.
    assert.deepEqual(seen.slice(0, 2), [`site:site`, `post:${post.slug}`]);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
    await closeSql();
  }
});

test("a reserved slug error names the content-folder file, relative to the folder", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "semi-publish-reserved-"));
  await fs.mkdir(path.join(dir, "posts", "hello"), { recursive: true });
  await fs.writeFile(path.join(dir, "posts", "hello", "post.md"), "---\ntitle: Bad\nslug: api\nstatus: draft\n---\n\nBody.\n");
  // Content validation must come first, with or without a database configured.
  const configured = process.env.SUPABASE_DB_URL;
  delete process.env.SUPABASE_DB_URL;
  try {
    await assert.rejects(
      () => publishContent(dir, { dryRun: true }),
      (err: Error) => {
        assert.equal(err.name, "Error");
        assert.ok(err instanceof ValidationError);
        assert.match(err.message, /reserved slug/);
        assert.ok(err.message.includes(path.join("posts", "hello", "post.md")));
        assert.ok(!err.message.includes(dir));
        return true;
      },
    );
  } finally {
    if (configured !== undefined) process.env.SUPABASE_DB_URL = configured;
    await closeSql();
  }
});

test("a post whose folder differs from its slug gets a warning, and one that matches doesn't", { skip: !RUN_DB_TESTS }, async () => {
  const dir = await makeContentDir();
  try {
    const clean = await publishContent(dir, { dryRun: true });
    assert.equal(clean.warnings.filter((w) => /folder is named/.test(w.message)).length, 0);

    const slug = clean.posts[0].slug;
    await fs.rename(path.join(dir, "posts", slug), path.join(dir, "posts", "some-other-name"));
    const result = await publishContent(dir, { dryRun: true });
    const warning = result.warnings.find((w) => /folder is named/.test(w.message));
    assert.ok(warning, "expected a folder/slug warning");
    assert.equal(warning.source, path.join("posts", "some-other-name", "post.md"));
    assert.match(warning.message, new RegExp(`/p/${slug}`));
    assert.match(warning.fix ?? "", /Rename the folder/);
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
    await closeSql();
  }
});
