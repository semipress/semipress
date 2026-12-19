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

import { formatExportReport } from "../src/import/command.ts";
import { exportSection } from "../src/import/migration-report.ts";
import type { ExportReport } from "../src/import/export-pass.ts";

const exportReport = (): ExportReport => ({
  total: 5,
  created: [
    { slug: "a", title: "Free post", status: "published", report: { dropped: ['Button "Share"'], images: { saved: [], kept: [] } } as never },
    { slug: "m", title: "Members only", status: "draft", audience: "paid", originalAudience: "only_paid", report: { dropped: [], images: { saved: [], kept: [] } } as never },
  ],
  updated: [{ slug: "old", filled: ["publish_at"] }],
  skipped: [{ slug: "p", title: "Pod", reason: "a podcast episode" }],
  failed: [],
  draftsAvailable: 117,
  links: { rewritten: 2, leftOnSubstack: [] },
});

test("--export and --include-drafts are flags", () => {
  const f = parseImportArgs(["--export", "x.zip", "https://a.example", "--content-dir", "c", "--include-drafts"]);
  assert.equal(f.exportPath, "x.zip");
  assert.equal(f.url, "https://a.example");
  assert.equal(f.includeDrafts, true);
  assert.throws(() => parseImportArgs(["--export"]), UsageError);
});

test("the export summary says paid posts are drafts that won't be published, and offers the drafts", () => {
  const text = formatExportReport(exportReport(), "/c/drafts/migration-report.md").join("\n");
  assert.match(text, /Members only/);
  assert.match(text, /1 paid-subscriber post came over as a draft and is marked audience: paid/);
  assert.match(text, /never published/);
  assert.match(text, /117 Substack drafts were left out.*--include-drafts/);
  assert.match(text, /migration-report\.md/);
});

test("the report's export section has a paid section, what was filled in, and the skipped", () => {
  const md = exportSection(exportReport(), new Date("2026-12-19T10:00:00Z"));
  assert.match(md, /## Substack export \(2026-12-19\)/);
  assert.match(md, /### Paid posts held as drafts[\s\S]*Members only.*only_paid/);
  assert.match(md, /### Filled in on posts you already had[\s\S]*old.*publish_at/);
  assert.match(md, /Pod.*a podcast episode/);
  assert.match(md, /117 titled Substack drafts/);
});
