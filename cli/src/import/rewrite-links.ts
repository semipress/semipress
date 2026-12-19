// cli/src/import/rewrite-links.ts
// After an archive is imported, a link from one post to another post on the publication's
// own address should point at the same post on the new site: /p/<slug>. Only the link
// address changes; no word, link text, image or code is touched.

export type RewriteResult = {
  markdown: string;
  rewritten: number;
  /** Links to the publication's own posts that weren't imported, left pointing where they were. */
  leftOnSubstack: string[];
};

const stripWww = (host: string) => host.toLowerCase().replace(/^www\./, "");

// A post address on one of the publication's own hosts, or null.
function postAddress(url: string, hosts: Set<string>): { slug: string; suffix: string } | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (!hosts.has(stripWww(u.hostname))) return null;
  const m = u.pathname.match(/^\/p\/([^/]+)\/?$/);
  return m ? { slug: decodeURIComponent(m[1]), suffix: u.hash } : null;
}

// Code is left exactly as it is: fenced blocks and inline code are split off first.
const CODE = /(^```[\s\S]*?^```[^\n]*$|^~~~[\s\S]*?^~~~[^\n]*$|`+[^`\n]*?`+)/m;
// [text](url) and [text](url "title"), but not ![alt](url).
const LINK = /(?<!!)(\[(?:[^\[\]]|\[[^\]]*\])*\])\(<?(https?:\/\/[^\s)>]+)>?((?:\s+"[^"]*")?)\)/g;
const AUTOLINK = /<(https?:\/\/[^\s<>]+)>/g;

export function rewriteInternalLinks(markdown: string, publicationHosts: string[], importedSlugs: Set<string>): RewriteResult {
  const hosts = new Set(publicationHosts.map(stripWww));
  let rewritten = 0;
  const left: string[] = [];
  const fix = (url: string): string | null => {
    const hit = postAddress(url, hosts);
    if (!hit) return null;
    if (!importedSlugs.has(hit.slug)) {
      if (!left.includes(url)) left.push(url);
      return null;
    }
    rewritten++;
    return `/p/${hit.slug}${hit.suffix}`;
  };
  const markdownOut = markdown
    .split(new RegExp(CODE.source, "gm"))
    .map((part, i) => {
      if (i % 2 === 1) return part; // a code piece
      return part
        .replace(LINK, (whole, text: string, url: string, title: string) => {
          const to = fix(url);
          return to ? `${text}(${to}${title})` : whole;
        })
        .replace(AUTOLINK, (whole, url: string) => {
          const to = fix(url);
          return to ? `<${to}>` : whole;
        });
    })
    .join("");
  return { markdown: markdownOut, rewritten, leftOnSubstack: left };
}

import fs from "node:fs/promises";
import path from "node:path";

/** Rewrites links inside the given posts (by slug) of a content folder, and returns the totals. */
export async function rewriteLinksInPosts(
  contentDir: string,
  slugs: string[],
  publicationHosts: string[],
): Promise<{ rewritten: number; leftOnSubstack: { slug: string; url: string }[] }> {
  const known = new Set(slugs);
  for (const name of await fs.readdir(path.join(contentDir, "posts")).catch(() => [] as string[])) known.add(name);
  const out = { rewritten: 0, leftOnSubstack: [] as { slug: string; url: string }[] };
  for (const slug of slugs) {
    const file = path.join(contentDir, "posts", slug, "post.md");
    const before = await fs.readFile(file, "utf8");
    const r = rewriteInternalLinks(before, publicationHosts, known);
    if (r.markdown !== before) await fs.writeFile(file, r.markdown);
    out.rewritten += r.rewritten;
    for (const url of r.leftOnSubstack) out.leftOnSubstack.push({ slug, url });
  }
  return out;
}
