import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { archiveSection, upsertSection, writeReportSection } from "../src/import/migration-report.ts";
import type { ImportAllReport } from "../src/import/import-all.ts";

const report = (over: Partial<ImportAllReport> = {}): ImportAllReport =>
  ({
    total: 4,
    imported: [
      { slug: "a", title: "Post A", report: { dropped: ["button \"Subscribe now\"", "subscribe form"], images: { saved: ["x"], kept: [] } } as never },
      { slug: "b", title: "Post B", report: { dropped: ["button \"Share\""], images: { saved: [], kept: ["https://x/y.png"] } } as never },
    ],
    skipped: [{ slug: "p", title: "Paid post", reason: "for paid subscribers" }],
    failed: [{ slug: "f", title: "Broken", error: "timed out" }],
    links: { rewritten: 3, leftOnSubstack: [{ slug: "a", url: "https://x.example/p/gone" }] },
    ...over,
  }) as ImportAllReport;

test("the archive section lists counts, skipped, failed, left-out pieces, kept images and links left behind", () => {
  const md = archiveSection(report(), new Date("2026-12-19T10:00:00Z"));
  assert.match(md, /## Public archive import \(2026-12-19\)/);
  assert.match(md, /Imported 2 of 4 posts/);
  assert.match(md, /Paid post.*for paid subscribers/);
  assert.match(md, /Broken.*timed out/);
  assert.match(md, /Post A.*button "Subscribe now"/s);
  assert.match(md, /Post B.*still point at the original site|https:\/\/x\/y\.png/s);
  assert.match(md, /3 links between your posts were pointed at the new addresses/);
  assert.match(md, /Post A.*https:\/\/x\.example\/p\/gone/s);
});

test("a section is replaced on a second run and the others stay", () => {
  let text = upsertSection("", "archive", "## One\nfirst\n");
  text = upsertSection(text, "export", "## Two\nsecond\n");
  text = upsertSection(text, "archive", "## One again\nnew\n");
  assert.match(text, /^# Migration report/);
  assert.ok(text.includes("## One again") && !text.includes("first") && text.includes("## Two"));
});

test("the report is written to drafts/migration-report.md, which sync ignores", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "semi-report-"));
  const file = await writeReportSection(dir, "archive", "## Hello\n");
  assert.equal(file, path.join(dir, "drafts", "migration-report.md"));
  assert.match(await fs.readFile(file, "utf8"), /## Hello/);
});
