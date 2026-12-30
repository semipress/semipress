// Raw HTML in Markdown is cleaned when the page is built, so a post (a guest's,
// a contributor's) can't run script on the site. Harmless HTML (kbd, sup,
// details, tables, links, images) stays; scripts, iframes, styles, forms,
// event handlers and javascript: addresses go, and what went is reported so
// the author knows. Output from Semipress's own directives is trusted: it is
// swapped for a token before cleaning and put back afterwards.
import { randomBytes } from "node:crypto";
import { unified } from "unified";
import remarkRehype from "remark-rehype";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import type { Root as HastRoot } from "hast";
import type { Root } from "mdast";

// `data-src-*` are the Studio preview's own scroll marks (numbers only).
export const SCHEMA: SanitizeSchema = {
  ...defaultSchema,
  // remark-rehype already prefixes footnote ids; don't prefix them twice.
  clobber: ["name"],
  // A captioned image (see captionedImages in render-html.ts): a figure and its caption, nothing else.
  tagNames: [...(defaultSchema.tagNames ?? []), "figure", "figcaption"],
  attributes: {
    ...defaultSchema.attributes,
    "*": [...(defaultSchema.attributes?.["*"] ?? []), "dataSrcStart", "dataSrcEnd"],
    figure: [["className", "image"]],
  },
};

function signature(tree: any): Map<string, number> {
  const seen = new Map<string, number>();
  const add = (k: string) => seen.set(k, (seen.get(k) ?? 0) + 1);
  const walk = (n: any) => {
    if (n.type === "element") {
      add(`<${n.tagName}>`);
      for (const p of Object.keys(n.properties ?? {})) add(`${p.toLowerCase()} on <${n.tagName}>`);
    }
    for (const c of n.children ?? []) walk(c);
  };
  walk(tree);
  return seen;
}

/** What cleaning took out, for example `<iframe>` or `onclick on <a>`. */
function removed(before: Map<string, number>, after: Map<string, number>): string[] {
  return [...before].filter(([k, n]) => (after.get(k) ?? 0) < n).map(([k]) => k);
}

export type Trusted = { token(html: string): string; restore(html: string): string };

/** Placeholders for HTML we wrote ourselves. The nonce stops a post from forging one. */
export function trustedStore(): Trusted {
  const nonce = randomBytes(8).toString("hex");
  const parts: string[] = [];
  const re = new RegExp(`SEMIPRESS${nonce}X(\\d+)X`, "g");
  return {
    token: (html) => `SEMIPRESS${nonce}X${parts.push(html) - 1}X`,
    restore: (html) => html.replace(re, (_, i) => parts[Number(i)]),
  };
}

/** Markdown tree to cleaned HTML. `before` runs on the HTML tree ahead of cleaning (the Studio's position marks); `after` runs on the cleaned tree (heading ids). */
export function toCleanHtml(
  tree: Root,
  opts: { trusted?: Trusted; warn?: (message: string, fix?: string) => void; before?: (hast: any) => void; after?: (hast: any) => void } = {},
): string {
  const hast = unified().use(remarkRehype, { allowDangerousHtml: true }).runSync(tree) as HastRoot;
  opts.before?.(hast);
  const forReport = opts.warn ? structuredClone(hast) : null;
  const parsed = unified().use(rehypeRaw).use(rehypeSanitize, SCHEMA).runSync(hast as any, undefined as any) as any;
  if (forReport) {
    const raw = unified().use(rehypeRaw).runSync(forReport as any, undefined as any);
    const gone = removed(signature(raw), signature(parsed));
    if (gone.length) opts.warn!(
      `Some raw HTML was removed for safety: ${gone.join(", ")}.`,
      "Write that part in Markdown instead (ask Claude to convert it), or accept that it won't appear on the site.",
    );
  }
  opts.after?.(parsed);
  const html = unified().use(rehypeStringify).stringify(parsed);
  return opts.trusted ? opts.trusted.restore(html) : html;
}
