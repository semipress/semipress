import { test } from "node:test";
import assert from "node:assert/strict";
import { formatAllReport, parseImportArgs } from "../src/import/command.ts";
import { UsageError } from "../src/errors.ts";

test("--also-host can be given more than once, and takes a bare address", () => {
  const f = parseImportArgs(["--all", "https://a.example", "--content-dir", "c", "--also-host", "old.substack.com", "--also-host", "https://other.example/"]);
  assert.deepEqual(f.alsoHosts, ["old.substack.com", "other.example"]);
  assert.throws(() => parseImportArgs(["--also-host"]), UsageError);
});

test("the printed summary says how many links were pointed at the new site and where the report is", () => {
  const lines = formatAllReport(
    { total: 1, imported: [{ slug: "a", title: "A", report: { dropped: [], images: { saved: [], kept: [] } } as never }], skipped: [], failed: [], links: { rewritten: 2, leftOnSubstack: [{ slug: "a", url: "https://x.example/p/gone" }] } },
    "/c/drafts/migration-report.md",
  ).join("\n");
  assert.match(lines, /2 links between your posts were pointed at the new addresses/);
  assert.match(lines, /1 link still points at the old address/);
  assert.match(lines, /\/c\/drafts\/migration-report\.md/);
});
