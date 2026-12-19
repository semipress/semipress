// cli/src/import/command.ts
// `semi import`: flags and output. See docs/specs/2026-12-11-guided-setup-design.md.
import path from "node:path";
import { archiveSection, exportSection, writeReportSection } from "./migration-report.js";
import { importExport, type ExportReport } from "./export-pass.js";
import { UsageError } from "../errors.js";
import { downloadImage, fetchPage, renderPage } from "./fetch-page.js";
import { importPost, type ImportReport } from "./import-post.js";
import { importAll, listSubstackArchive, type ImportAllReport } from "./import-all.js";

export const IMPORT_HELP = `semi import — bring one of your own published posts into your content folder

Usage:
  semi import <url> --content-dir <path> [--slug <slug>] [--draft] [--json]
  semi import --all <your publication's address> --content-dir <path> [--limit <n>] [--draft] [--also-host <address>] [--json]
  semi import --export <path> <your publication's address> --content-dir <path> [--include-drafts] [--also-host <address>] [--json]

Reads a public post from its link (Substack, Beehiiv, Ghost, WordPress, your own
blog: any page anyone can open), and writes it as posts/<slug>/post.md with its
pictures stored beside it. Formatting is converted; your words are never changed.
Buttons, subscribe forms and embeds can't come across; the result lists each one.
Use it for your own writing only.

--all brings over every free post of a Substack publication in one go (paid posts,
podcasts and posts already in your folder are skipped, and each skip is listed). It
works one post at a time with a short pause between them, so a big archive takes a
while. For other platforms, import posts one at a time.

Options:
  --content-dir <path>   Required. Your content folder (the one with site.yml).
  --slug <slug>          Name the post's folder and address yourself (default: the post's own).
  --all                  Treat the link as a publication's address and import all its free posts (Substack).
  --limit <n>            With --all, stop after n posts (handy for a trial run).
  --export <path>        Second pass: read Substack's export (the zip, or the folder you unzipped it into) with the publication's
                         address after it. Fills in exact dates, and brings paid posts over as drafts marked audience: paid.
  --include-drafts       With --export, also bring Substack drafts over (as drafts).
  --also-host <address>  With --all, another address the publication has had (for example an old yourname.substack.com),
                         so links to its posts there are pointed at the new site too. Can be given more than once.
  --draft                Import as a draft instead of a published post.
  --json                 Print a single machine-readable JSON result.
  --help, -h             Show this help.

Examples:
  npm run semi -- import https://yourname.substack.com/p/my-best-post --content-dir ~/my-publication
  npm run semi -- import --all https://yourname.substack.com --content-dir ~/my-publication

Then run \`semi publish --content-dir <path> --dry-run\` to see it on your site.

Exit codes:
  0 success   2 usage error   3 the post can't be imported (paid-only, no article found, already exists)   5 the page couldn't be reached`;

export type ImportFlags = { help: boolean; json: boolean; url?: string; contentDir?: string; slug?: string; draft: boolean; all: boolean; limit?: number; alsoHosts?: string[]; exportPath?: string; includeDrafts: boolean };

export function parseImportArgs(args: string[]): ImportFlags {
  const flags: ImportFlags = { help: false, json: false, draft: false, all: false, includeDrafts: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--draft") flags.draft = true;
    else if (a === "--all") flags.all = true;
    else if (a === "--limit") {
      const v = Number(args[++i]);
      if (!Number.isInteger(v) || v < 1) throw new UsageError("--limit needs a whole number of posts, such as --limit 3");
      flags.limit = v;
    }
    else if (a === "--include-drafts") flags.includeDrafts = true;
    else if (a === "--export") {
      const v = args[++i];
      if (!v || v.startsWith("--")) throw new UsageError("--export needs the path to Substack's export, such as --export ~/Downloads/substack-export.zip");
      flags.exportPath = v;
    }
    else if (a === "--also-host") {
      const v = args[++i];
      if (!v || v.startsWith("--")) throw new UsageError("--also-host needs an address, such as --also-host yourname.substack.com");
      (flags.alsoHosts ??= []).push(v.replace(/^https?:\/\//i, "").replace(/\/.*$/, ""));
    }
    else if (a === "--content-dir" || a === "--slug") {
      const v = args[++i];
      if (!v || v.startsWith("--")) throw new UsageError(`${a} needs a value, such as ${a === "--slug" ? "--slug my-post" : "--content-dir ~/my-publication"}`);
      if (a === "--slug") flags.slug = v;
      else flags.contentDir = v;
    } else if (a.startsWith("-")) throw new UsageError(`Unknown option for semi import: ${a}. Run \`semi import --help\`.`);
    else if (flags.url) throw new UsageError(`semi import takes one link, but got a second: ${a}`);
    else flags.url = a;
  }
  return flags;
}

export function formatReport(r: ImportReport): string[] {
  const lines = [`Imported "${r.title}" as ${r.status === "draft" ? "a draft" : "a published post"}: ${r.file}`];
  lines.push(`  ${r.words} words${r.date ? `, dated ${r.date.slice(0, 10)}` : ""}${r.platform === "substack" ? ", read as a Substack post" : ""}.`);
  if (r.images.saved.length) lines.push(`  ${r.images.saved.length} ${r.images.saved.length === 1 ? "image" : "images"} saved next to the post.`);
  for (const k of r.images.kept) lines.push(`  ! An image ${k.reason}; it still points at ${k.source}`);
  if (r.dropped.length) {
    lines.push("  Left out (they don't come across):");
    for (const d of r.dropped) lines.push(`    - ${d}`);
  }
  lines.push("", `Next: run \`semi publish --content-dir <your folder> --dry-run\` to see what would go on your site, and read the post once to check it.`);
  return lines;
}

export function formatAllReport(r: ImportAllReport, reportFile?: string): string[] {
  const lines = [`Imported ${r.imported.length} of ${r.total} posts.`];
  for (const i of r.imported) lines.push(`  ✓ ${i.title}${i.report.images.saved.length ? ` (${i.report.images.saved.length} image${i.report.images.saved.length === 1 ? "" : "s"})` : ""}`);
  for (const s of r.skipped) lines.push(`  - Skipped "${s.title}": ${s.reason}`);
  for (const f of r.failed) lines.push(`  ! Couldn't import "${f.title}": ${f.error}`);
  const dropped = new Map<string, number>();
  for (const i of r.imported) for (const d of i.report.dropped) {
    const kind = d.replace(/ \(.*$/, "").replace(/ ".*$/, "");
    dropped.set(kind, (dropped.get(kind) ?? 0) + 1);
  }
  if (dropped.size) lines.push("  Left out of the posts (they don't come across): " + [...dropped].map(([k, n]) => `${k} (${n})`).join(", "));
  const kept = r.imported.reduce((n, i) => n + i.report.images.kept.length, 0);
  if (kept) lines.push(`  ! ${kept} image${kept === 1 ? "" : "s"} couldn't be saved and still point${kept === 1 ? "s" : ""} at the original site.`);
  if (r.links.rewritten) lines.push(`  ${r.links.rewritten} link${r.links.rewritten === 1 ? "" : "s"} between your posts ${r.links.rewritten === 1 ? "was" : "were"} pointed at the new addresses.`);
  if (r.links.leftOnSubstack.length) lines.push(`  ! ${r.links.leftOnSubstack.length} link${r.links.leftOnSubstack.length === 1 ? "" : "s"} still point${r.links.leftOnSubstack.length === 1 ? "s" : ""} at the old address (a post that wasn't imported). The report lists them.`);
  if (reportFile) lines.push(`  The full account of what came across is in ${reportFile}.`);
  lines.push("", "Next: run `semi publish --content-dir <your folder> --dry-run` to see what would go on your site, and read a few posts to check them.");
  return lines;
}

const isDraftSkip = (reason: string) => reason.startsWith("a Substack draft");

export function formatExportReport(r: ExportReport, reportFile?: string): string[] {
  const paid = r.created.filter((c) => c.audience === "paid");
  const lines = [`Read ${r.total} posts from the export: ${r.created.length} added, ${r.updated.length} filled in, ${r.skipped.length} skipped${r.failed.length ? `, ${r.failed.length} failed` : ""}.`];
  for (const c of r.created) lines.push(`  ✓ ${c.title}${c.audience === "paid" ? " (paid, kept as a draft)" : c.status === "draft" ? " (draft)" : ""}`);
  for (const u of r.updated) lines.push(`  ✓ ${u.slug}: filled in ${u.filled.join(" and ")}`);
  // Left-out drafts are one count below. Where many posts share a reason, one line says so (the report names each).
  const byReason = new Map<string, typeof r.skipped>();
  for (const x of r.skipped.filter((x) => !isDraftSkip(x.reason))) byReason.set(x.reason, [...(byReason.get(x.reason) ?? []), x]);
  for (const [reason, group] of byReason) {
    if (group.length > 3) lines.push(`  - Skipped ${group.length} posts: ${reason}`);
    else for (const x of group) lines.push(`  - Skipped "${x.title}": ${reason}`);
  }
  for (const f of r.failed) lines.push(`  ! Couldn't import "${f.title}": ${f.error}`);
  if (paid.length) lines.push(`  ${paid.length} paid-subscriber post${paid.length === 1 ? "" : "s"} came over as a draft and is marked audience: paid. ${paid.length === 1 ? "It is" : "They are"} never published: Semipress can't restrict a post to paying readers yet.`);
  if (r.draftsAvailable) lines.push(`  ${r.draftsAvailable} Substack draft${r.draftsAvailable === 1 ? " was" : "s were"} left out. Add --include-drafts to bring ${r.draftsAvailable === 1 ? "it" : "them"} over as drafts.`);
  if (r.links.rewritten) lines.push(`  ${r.links.rewritten} link${r.links.rewritten === 1 ? "" : "s"} between your posts ${r.links.rewritten === 1 ? "was" : "were"} pointed at the new addresses.`);
  if (reportFile) lines.push(`  The full account is in ${reportFile}.`);
  lines.push("", "Next: run `semi publish --content-dir <your folder> --dry-run` to see what would go on your site.");
  return lines;
}

export async function runImportCommand(args: string[]): Promise<void> {
  const flags = parseImportArgs(args);
  if (flags.help) {
    console.log(IMPORT_HELP);
    return;
  }
  if (flags.exportPath) {
    if (!flags.url) throw new UsageError("semi import --export needs your publication's address after the path, such as: semi import --export ~/Downloads/export.zip https://yourname.substack.com --content-dir ~/my-publication");
    if (!flags.contentDir) throw new UsageError("semi import needs --content-dir, such as --content-dir ~/my-publication");
    const report = await importExport(
      { exportPath: flags.exportPath, site: flags.url, contentDir: flags.contentDir, includeDrafts: flags.includeDrafts, alsoHosts: flags.alsoHosts },
      { downloadImage: (u) => downloadImage(u) },
    );
    const reportFile = await writeReportSection(path.resolve(flags.contentDir), "export", exportSection(report, new Date()));
    if (flags.json) console.log(JSON.stringify({ ok: true, command: "import", export: true, reportFile, ...report }));
    else for (const line of formatExportReport(report, reportFile)) console.log(line);
    return;
  }
  if (flags.all) {
    if (!flags.url) throw new UsageError("semi import --all needs your publication's address, such as: semi import --all https://yourname.substack.com --content-dir ~/my-publication");
    if (!flags.contentDir) throw new UsageError("semi import needs --content-dir, such as --content-dir ~/my-publication");
    const report = await importAll(
      { site: flags.url, contentDir: flags.contentDir, limit: flags.limit, draft: flags.draft, alsoHosts: flags.alsoHosts },
      {
        listArchive: (s) => listSubstackArchive(s),
        fetchPage: (u) => fetchPage(u),
        downloadImage: (u) => downloadImage(u),
        renderPage,
        sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      },
    );
    const reportFile = await writeReportSection(path.resolve(flags.contentDir), "archive", archiveSection(report, new Date()));
    if (flags.json) console.log(JSON.stringify({ ok: true, command: "import", all: true, reportFile, ...report }));
    else for (const line of formatAllReport(report, reportFile)) console.log(line);
    return;
  }
  if (!flags.url) throw new UsageError("semi import needs the link to a post, such as: semi import https://yourname.substack.com/p/my-post --content-dir ~/my-publication");
  if (!flags.contentDir) throw new UsageError("semi import needs --content-dir, such as --content-dir ~/my-publication");

  const report = await importPost(
    { url: flags.url, contentDir: flags.contentDir, slug: flags.slug, draft: flags.draft },
    { fetchPage: (u) => fetchPage(u), downloadImage: (u) => downloadImage(u), renderPage },
  );
  if (flags.json) console.log(JSON.stringify({ ok: true, command: "import", ...report }));
  else for (const line of formatReport(report)) console.log(line);
}
