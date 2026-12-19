// cli/src/import/import-all.ts
// `semi import --all <site>`: every free post of a Substack publication, through the
// same importer as a single post. Substack publishes the list of a publication's
// posts at /api/v1/archive. Other platforms import one post at a time for now.
import fs from "node:fs/promises";
import path from "node:path";
import { assertNotReserved, assertValidSlug } from "../sync/shared.js";
import { NetworkError, ValidationError } from "../errors.js";
import { importPost, type ImportDeps, type ImportReport } from "./import-post.js";
import { rewriteInternalLinks } from "./rewrite-links.js";

export type ArchiveEntry = { slug: string; title: string; type: string; audience: string; url: string };

export type ImportAllDeps = ImportDeps & {
  listArchive(site: string): Promise<ArchiveEntry[]>;
  sleep(ms: number): Promise<void>;
};

export type ImportAllOptions = { site: string; contentDir: string; limit?: number; draft?: boolean; /** Other addresses the publication has had (an old yourname.substack.com), whose links to its own posts are also rewritten. */ alsoHosts?: string[] };

export type ImportAllReport = {
  imported: { slug: string; title: string; report: ImportReport }[];
  skipped: { slug: string; title: string; reason: string }[];
  failed: { slug: string; title: string; error: string }[];
  /** Posts the list had, so the writer can tell what "all" covered. */
  total: number;
  /** Links between the imported posts, pointed at the new addresses. */
  links: { rewritten: number; leftOnSubstack: { slug: string; url: string }[] };
};

// Substack returns at most 25 posts a request and pages with a cursor.
const PAGE = 25;
const MAX_PAGES = 400;
const WAIT_MS = 400;

const NOT_SUBSTACK =
  "Importing everything at once works for Substack publications today, and this address didn't give a list of posts. For another platform, bring your posts over one at a time with `semi import <link to a post>`.";

export async function listSubstackArchive(site: string, fetchImpl: typeof fetch = fetch): Promise<ArchiveEntry[]> {
  let origin: string;
  try {
    origin = new URL(site).origin;
  } catch {
    throw new ValidationError(`"${site}" isn't a web address. Use your publication's address, such as https://yourname.substack.com`);
  }
  const out: ArchiveEntry[] = [];
  const seen = new Set<string>();
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page++) {
    let res: Response;
    try {
      res = await fetchImpl(`${origin}/api/v1/archive?limit=${PAGE}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, {
        headers: { accept: "application/json", "user-agent": "Mozilla/5.0 (compatible; SemipressImporter/0.1; +https://github.com/semipress/semipress)" },
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      throw new NetworkError(`Couldn't reach ${origin}: ${(err as Error).message}. Check the address and your internet connection.`);
    }
    if (!res.ok || !/json/i.test(res.headers.get("content-type") ?? "")) throw new ValidationError(NOT_SUBSTACK);
    let body: any;
    try {
      body = await res.json();
    } catch {
      throw new ValidationError(NOT_SUBSTACK);
    }
    const rows: any[] = Array.isArray(body) ? body : Array.isArray(body?.posts) ? body.posts : [];
    cursor = typeof body?.nextCursor === "string" && body.nextCursor ? body.nextCursor : null;
    let added = 0;
    for (const r of rows) {
      if (typeof r?.slug !== "string" || seen.has(r.slug)) continue;
      seen.add(r.slug);
      added++;
      out.push({
        slug: r.slug,
        title: String(r.title ?? r.slug),
        type: String(r.type ?? "newsletter"),
        audience: String(r.audience ?? "everyone"),
        url: sameOriginUrl(r.canonical_url, origin) ?? `${origin}/p/${r.slug}`,
      });
    }
    // The list said there was more but gave nothing new (a changed response, or an API that
    // ignores the cursor): stop rather than loop, and say so rather than look complete.
    if (cursor && added === 0) throw new NetworkError("Substack's list of posts didn't move on to the next page, so the list may be incomplete. Nothing was imported. Try again later, or import posts one at a time with `semi import <link>`.");
    if (!cursor) {
      if (rows.length >= PAGE) {
        throw new NetworkError(`Substack returned a full page of ${PAGE} posts and no way to ask for more, so the list may be incomplete. Nothing was imported. Import posts one at a time with \`semi import <link>\`, or try again later.`);
      }
      break;
    }
  }
  return out;
}

// A post's own address from the list, only if it's on the publication's own address:
// the list is data from the network, and we only fetch the site the writer named.
function sameOriginUrl(value: unknown, origin: string): string | null {
  if (typeof value !== "string" || !value) return null;
  try {
    const u = new URL(value);
    return u.origin === origin ? u.toString() : null;
  } catch {
    return null;
  }
}

const exists = (p: string) => fs.access(p).then(() => true, () => false);

export async function importAll(opts: ImportAllOptions, deps: ImportAllDeps): Promise<ImportAllReport> {
  const contentDir = path.resolve(opts.contentDir);
  const entries = await deps.listArchive(opts.site);
  const report: ImportAllReport = { imported: [], skipped: [], failed: [], total: entries.length, links: { rewritten: 0, leftOnSubstack: [] } };
  let first = true;
  for (const e of entries) {
    if (opts.limit !== undefined && report.imported.length >= opts.limit) break;
    const skip = (reason: string) => report.skipped.push({ slug: e.slug, title: e.title, reason });
    if (e.audience !== "everyone") {
      skip("for paid subscribers");
      continue;
    }
    if (e.type !== "newsletter") {
      skip(e.type === "podcast" ? "a podcast episode" : `a ${e.type} post, not an article`);
      continue;
    }
    try {
      assertValidSlug(e.slug, e.url);
      assertNotReserved(e.slug, "post", e.url);
    } catch (err) {
      skip(`its address "${e.slug}" can't be used here (${(err as Error).message.split(":")[0]})`);
      continue;
    }
    if (await exists(path.join(contentDir, "posts", e.slug))) {
      skip("already in your folder");
      continue;
    }
    if (!first) await deps.sleep(WAIT_MS);
    first = false;
    try {
      const r = await importPost({ url: e.url, contentDir, slug: e.slug, draft: opts.draft }, deps);
      report.imported.push({ slug: r.slug, title: r.title, report: r });
    } catch (err) {
      report.failed.push({ slug: e.slug, title: e.title, error: (err as Error).message });
    }
  }
  await rewriteLinks(report, contentDir, opts);
  return report;
}

// Once every post is in, a link to another of the publication's own posts becomes /p/<slug>.
// Only the address inside the link changes. Runs over the posts imported now; a post that
// was already in the folder is never rewritten.
async function rewriteLinks(report: ImportAllReport, contentDir: string, opts: ImportAllOptions): Promise<void> {
  let hosts: string[];
  try {
    hosts = [new URL(opts.site).hostname, ...(opts.alsoHosts ?? [])];
  } catch {
    return;
  }
  const known = new Set(report.imported.map((i) => i.slug));
  for (const name of await fs.readdir(path.join(contentDir, "posts")).catch(() => [] as string[])) known.add(name);
  for (const i of report.imported) {
    const file = path.join(contentDir, "posts", i.slug, "post.md");
    const before = await fs.readFile(file, "utf8");
    const r = rewriteInternalLinks(before, hosts, known);
    if (r.markdown !== before) await fs.writeFile(file, r.markdown);
    report.links.rewritten += r.rewritten;
    for (const url of r.leftOnSubstack) report.links.leftOnSubstack.push({ slug: i.slug, url });
  }
}
