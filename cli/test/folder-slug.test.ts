import { test } from "node:test";
import assert from "node:assert/strict";
import { folderSlugWarning } from "../src/sync/folder-slug.ts";

test("no warning when the folder is named after the slug", () => {
  assert.equal(folderSlugWarning("posts/hello-world/post.md", "hello-world"), null);
});

test("a folder that differs from the slug gets a plain warning naming both", () => {
  const w = folderSlugWarning("posts/old-name/post.md", "new-name");
  assert.match(w ?? "", /folder is named "old-name"/);
  assert.match(w ?? "", /publishes at \/p\/new-name/);
  assert.match(w ?? "", /nothing is broken/);
});

test("works with Windows-style separators, and ignores paths that aren't posts/<folder>/post.md", () => {
  assert.match(folderSlugWarning("posts\\old\\post.md", "new") ?? "", /"old"/);
  assert.equal(folderSlugWarning("pages/about.md", "other"), null);
  assert.equal(folderSlugWarning("posts/a/b/post.md", "x"), null);
});
