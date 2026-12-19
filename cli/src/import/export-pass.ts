// cli/src/import/export-pass.ts
// `semi import --export <zip or folder> <address>`: the second pass of a Substack move.
// Substack's export (Settings, Exports) holds what the public archive can't give:
// the exact publish date, paid-subscriber posts and drafts. It is a zip with posts.csv,
// posts/<post_id>.html (the writing only) and a subscriber list, which this never opens.
// The layout isn't documented by Substack; it was read from a real export (see
// docs/specs/2026-12-19-substack-migration-design.md).
import fs from "node:fs/promises";
import path from "node:path";
import { parseDocument } from "yaml";
import { unzipSync } from "fflate";
import { assertNotReserved, assertValidSlug } from "../sync/shared.js";
import { ValidationError } from "../errors.js";
import { extractArticle } from "./extract.js";
import { writeArticle, type ImportDeps, type ImportReport } from "./import-post.js";
import { rewriteLinksInPosts } from "./rewrite-links.js";
import { ImportError } from "./types.js";

export type ExportRow = {
  postId: string;
  slug: string;
  date?: string;
  isPublished: boolean;
  type: string;
  audience: string;
  title: string;
  subtitle: string;
};

const REQUIRED = ["post_id", "post_date", "is_published", "type", "audience", "title", "subtitle"];

// A small CSV reader (quoted fields, commas and line breaks inside them, "" for a quote).
function csvRecords(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") (row.push(field), (field = ""));
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((v) => v !== "")) out.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((v) => v !== "")) out.push(row);
  return out;
}

export function parseExportCsv(text: string): ExportRow[] {
  const [header, ...rows] = csvRecords(text);
  if (!header) throw new ValidationError("posts.csv is empty. Is this Substack's export?");
  const at = (name: string) => header.indexOf(name);
  const missing = REQUIRED.filter((n) => at(n) === -1);
  if (missing.length) {
    throw new ValidationError(`posts.csv doesn't have the column${missing.length === 1 ? "" : "s"} ${missing.join(", ")}, so it may not be a Substack export (or Substack changed its format). Nothing was imported.`);
  }
  return rows.map((r) => {
    const get = (name: string) => (r[at(name)] ?? "").trim();
    const postId = get("post_id");
    return {
      postId,
      slug: postId.includes(".") ? postId.slice(postId.indexOf(".") + 1) : postId,
      date: get("post_date") || undefined,
      isPublished: get("is_published").toLowerCase() === "true",
      type: get("type") || "newsletter",
      audience: get("audience") || "everyone",
      title: r[at("title")] ?? "",
      subtitle: r[at("subtitle")] ?? "",
    };
  });
}

export type ExportSource = { rows: ExportRow[]; readBody(postId: string): Promise<string | null> };

const MAX_ENTRY = 20 * 1024 * 1024;
const MAX_TOTAL = 500 * 1024 * 1024;

/** Reads posts.csv and posts/*.html from a zip or an unzipped folder. Nothing else is opened. */
export async function readExport(exportPath: string): Promise<ExportSource> {
  const stat = await fs.stat(exportPath).catch(() => null);
  if (!stat) throw new ValidationError(`Couldn't find ${exportPath}. Give the path to the zip Substack sent you (or the folder you unzipped it into).`);
  if (stat.isDirectory()) {
    const csv = await fs.readFile(path.join(exportPath, "posts.csv"), "utf8").catch(() => {
      throw new ValidationError(`There's no posts.csv in ${exportPath}. Is this the folder Substack's export unzipped into?`);
    });
    return {
      rows: parseExportCsv(csv),
      readBody: (id) => fs.readFile(path.join(exportPath, "posts", `${id}.html`), "utf8").catch(() => null),
    };
  }
  let total = 0;
  const files = unzipSync(new Uint8Array(await fs.readFile(exportPath)), {
    filter: (f) => {
      if (!/(^|\/)posts\.csv$/.test(f.name) && !/(^|\/)posts\/[^/]+\.html$/.test(f.name)) return false;
      if (f.originalSize > MAX_ENTRY) throw new ValidationError(`${f.name} is unexpectedly large, so this doesn't look like a Substack export.`);
      total += f.originalSize;
      if (total > MAX_TOTAL) throw new ValidationError("This zip is unexpectedly large, so it doesn't look like a Substack export.");
      return true;
    },
  });
  const csvName = Object.keys(files).find((n) => /(^|\/)posts\.csv$/.test(n));
  if (!csvName) throw new ValidationError("There's no posts.csv in that zip. Is it the export from Substack (Settings, Exports)?");
  const bodies = new Map<string, string>();
  for (const [name, bytes] of Object.entries(files)) {
    const m = name.match(/(^|\/)posts\/([^/]+)\.html$/);
    if (m) bodies.set(m[2], new TextDecoder().decode(bytes));
  }
  return { rows: parseExportCsv(new TextDecoder().decode(files[csvName])), readBody: async (id) => bodies.get(id) ?? null };
}

export type ExportOptions = {
  exportPath: string;
  /** The publication's address (used for the video note and to find its own links). */
  site: string;
  contentDir: string;
  includeDrafts?: boolean;
  alsoHosts?: string[];
};

export type ExportReport = {
  total: number;
  created: { slug: string; title: string; status: "published" | "draft"; audience?: "paid"; originalAudience?: string; report: ImportReport }[];
  updated: { slug: string; filled: string[] }[];
  skipped: { slug: string; title: string; reason: string }[];
  failed: { slug: string; title: string; error: string }[];
  /** Titled Substack drafts left out because drafts weren't asked for. */
  draftsAvailable: number;
  links: { rewritten: number; leftOnSubstack: { slug: string; url: string }[] };
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const exists = (p: string) => fs.access(p).then(() => true, () => false);
const hasText = (html: string) => html.replace(/<[^>]*>/g, "").replace(/&nbsp;|\s/g, "").length > 0;

// The export gives the writing without a page around it. Wrapping it the way a Substack page
// holds it lets the same cleaning and conversion run on it as on a public post.
function wrap(row: ExportRow, html: string): string {
  return `<html><head><title>${esc(row.title || row.slug)}</title></head><body><div class="available-content"><div class="body markup">${html}</div></div></body></html>`;
}

async function fillMissing(file: string, row: ExportRow): Promise<string[]> {
  const raw = await fs.readFile(file, "utf8");
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/);
  if (!m) return [];
  const doc = parseDocument(m[1]);
  const filled: string[] = [];
  if (row.subtitle.trim() && !doc.has("subtitle")) (doc.set("subtitle", row.subtitle.trim()), filled.push("subtitle"));
  if (row.date && !doc.has("publish_at")) (doc.set("publish_at", row.date), filled.push("publish_at"));
  if (filled.length) await fs.writeFile(file, `---\n${doc.toString({ lineWidth: 0 })}---${m[2]}${raw.slice(m[0].length)}`);
  return filled;
}

export async function importExport(opts: ExportOptions, deps: Pick<ImportDeps, "downloadImage">): Promise<ExportReport> {
  const contentDir = path.resolve(opts.contentDir);
  const origin = new URL(opts.site).origin;
  const source = await readExport(opts.exportPath);
  const report: ExportReport = { total: source.rows.length, created: [], updated: [], skipped: [], failed: [], draftsAvailable: 0, links: { rewritten: 0, leftOnSubstack: [] } };

  for (const row of source.rows) {
    const label = { slug: row.slug, title: row.title || row.slug };
    const skip = (reason: string) => report.skipped.push({ ...label, reason });
    if (row.type !== "newsletter") {
      skip(row.type === "podcast" ? "a podcast episode" : `a ${row.type} post, not an article`);
      continue;
    }
    const html = await source.readBody(row.postId);
    if (!html || !hasText(html)) {
      skip("empty (no writing in it)");
      continue;
    }
    const postFile = path.join(contentDir, "posts", row.slug, "post.md");
    if (await exists(postFile)) {
      const filled = await fillMissing(postFile, row);
      if (filled.length) report.updated.push({ slug: row.slug, filled });
      else skip("already in your folder");
      continue;
    }
    const paid = row.audience !== "everyone";
    if (!row.isPublished && !opts.includeDrafts) {
      skip("a Substack draft (add --include-drafts to bring drafts over)");
      if (row.title.trim()) report.draftsAvailable++;
      continue;
    }
    try {
      assertValidSlug(row.slug, row.postId);
      assertNotReserved(row.slug, "post", row.postId);
    } catch (err) {
      skip(`its address "${row.slug}" can't be used here (${(err as Error).message.split(":")[0]})`);
      continue;
    }
    try {
      const article = extractArticle(wrap(row, html), `${origin}/p/${row.slug}`);
      article.title = row.title.trim() || article.title;
      article.subtitle = row.subtitle.trim() || undefined;
      article.date = row.date;
      const status = paid || !row.isPublished ? "draft" : "published";
      const r = await writeArticle(article, { contentDir, slug: row.slug, status, ...(paid ? { audience: "paid" as const } : {}) }, deps);
      report.created.push({ slug: row.slug, title: r.title, status, ...(paid ? { audience: "paid" as const, originalAudience: row.audience } : {}), report: r });
    } catch (err) {
      if (err instanceof ImportError && err.code === "no-article") skip("too short to be a post (under 200 characters of writing)");
      else report.failed.push({ ...label, error: (err as Error).message });
    }
  }
  report.links = await rewriteLinksInPosts(contentDir, report.created.map((c) => c.slug), [new URL(opts.site).hostname, ...(opts.alsoHosts ?? [])]);
  return report;
}
