// cli/src/import/migration-report.ts
// The readable account of a migration: drafts/migration-report.md in the content folder
// (drafts/ is never synced). Each kind of run writes its own section, so a second run
// doesn't erase the first.
import fs from "node:fs/promises";
import path from "node:path";
import type { ImportAllReport } from "./import-all.js";
import type { ExportReport } from "./export-pass.js";

const day = (d: Date) => d.toISOString().slice(0, 10);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function archiveSection(r: ImportAllReport, when: Date): string {
  const out: string[] = [`## Public archive import (${day(when)})`, "", `Imported ${r.imported.length} of ${r.total} posts.`, ""];
  if (r.skipped.length) {
    out.push("### Skipped", "", ...r.skipped.map((s) => `- "${s.title}": ${s.reason}`), "");
  }
  if (r.failed.length) {
    out.push("### Couldn't be imported", "", ...r.failed.map((f) => `- "${f.title}": ${f.error}`), "");
  }
  const left = r.imported.filter((i) => i.report.dropped.length);
  if (left.length) {
    out.push("### Left out of a post (these don't come across)", "");
    for (const i of left) out.push(`- "${i.title}": ${i.report.dropped.join("; ")}`);
    out.push("");
  }
  const kept = r.imported.filter((i) => i.report.images.kept.length);
  if (kept.length) {
    out.push("### Pictures that still point at the original site", "");
    for (const i of kept) out.push(`- "${i.title}": ${i.report.images.kept.join(", ")}`);
    out.push("");
  }
  out.push("### Links between your posts", "", `${plural(r.links.rewritten, "link")} between your posts ${r.links.rewritten === 1 ? "was" : "were"} pointed at the new addresses.`);
  if (r.links.leftOnSubstack.length) {
    out.push("", "These links go to a post of yours that wasn't imported, so they still point at the old address:", "");
    for (const l of r.links.leftOnSubstack) out.push(`- in "${r.imported.find((i) => i.slug === l.slug)?.title ?? l.slug}": ${l.url}`);
  }
  out.push("");
  return out.join("\n");
}

export function exportSection(r: ExportReport, when: Date): string {
  const paid = r.created.filter((c) => c.audience === "paid");
  const free = r.created.filter((c) => c.audience !== "paid");
  const out: string[] = [`## Substack export (${day(when)})`, "", `Read ${plural(r.total, "row")} from posts.csv: ${plural(r.created.length, "post")} added, ${plural(r.updated.length, "post")} filled in, ${r.skipped.length} skipped, ${r.failed.length} failed.`, ""];
  if (paid.length) {
    out.push(
      "### Paid posts held as drafts",
      "",
      "Semipress can't restrict a post to paying readers yet, so these came over as drafts marked `audience: paid`. Publishing refuses them until you remove that line on purpose.",
      "",
      ...paid.map((c) => `- "${c.title}" (Substack audience: ${c.originalAudience}) → posts/${c.slug}/post.md`),
      "",
    );
  }
  if (free.length) out.push("### Added", "", ...free.map((c) => `- "${c.title}" as ${c.status === "draft" ? "a draft" : "a published post"} → posts/${c.slug}/post.md`), "");
  if (r.updated.length) {
    out.push("### Filled in on posts you already had", "", "Only what was missing; your text and anything you set stays as it is.", "", ...r.updated.map((u) => `- ${u.slug}: ${u.filled.join(", ")}`), "");
  }
  const draftSkips = r.skipped.filter((x) => x.reason.startsWith("a Substack draft") && x.title.trim() !== x.slug);
  const otherSkips = r.skipped.filter((x) => !x.reason.startsWith("a Substack draft"));
  if (otherSkips.length) out.push("### Skipped", "", ...otherSkips.map((s) => `- "${s.title}": ${s.reason}`), "");
  if (r.failed.length) out.push("### Couldn't be imported", "", ...r.failed.map((f) => `- "${f.title}": ${f.error}`), "");
  const left = r.created.filter((c) => c.report.dropped.length);
  if (left.length) out.push("### Left out of a post (these don't come across)", "", ...left.map((c) => `- "${c.title}": ${c.report.dropped.join("; ")}`), "");
  if (r.draftsAvailable) out.push("### Substack drafts left out", "", `${plural(r.draftsAvailable, "titled Substack draft")} ${r.draftsAvailable === 1 ? "was" : "were"} not brought over. Run the import again with \`--include-drafts\` to bring ${r.draftsAvailable === 1 ? "it" : "them"} over as drafts.`, "", ...draftSkips.map((d) => `- "${d.title}"`), "");
  out.push("### Links between your posts", "", `${plural(r.links.rewritten, "link")} between your posts ${r.links.rewritten === 1 ? "was" : "were"} pointed at the new addresses.`);
  for (const l of r.links.leftOnSubstack) out.push(`- still points at the old address, in ${l.slug}: ${l.url}`);
  out.push("");
  return out.join("\n");
}

const START = (key: string) => `<!-- section:${key} -->`;
const END = (key: string) => `<!-- /section:${key} -->`;

export function upsertSection(text: string, key: string, body: string): string {
  let base = text.trim() ? text : "# Migration report\n\nWhat came across from your old site, and what didn't. Written by Semipress each time you import; this file isn't published.\n";
  const block = `${START(key)}\n${body.trimEnd()}\n${END(key)}\n`;
  const s = base.indexOf(START(key));
  const e = base.indexOf(END(key));
  if (s !== -1 && e > s) return base.slice(0, s) + block + base.slice(e + END(key).length).replace(/^\n/, "");
  return base.trimEnd() + "\n\n" + block;
}

export async function writeReportSection(contentDir: string, key: string, body: string): Promise<string> {
  const file = path.join(contentDir, "drafts", "migration-report.md");
  const existing = await fs.readFile(file, "utf8").catch(() => "");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, upsertSection(existing, key, body));
  return file;
}
