import { unified } from "unified";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeSlug from "rehype-slug";
import type { Root } from "mdast";
import { visit } from "unist-util-visit";
import { extensionHtml, EMPTY_RUNTIME, type DirectiveRuntime } from "../extensions/directives.js";

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// Rewrite core and extension directives into plain HTML nodes (type: "html")
// before handing the tree to remark-rehype, which doesn't know about directives.
function inlineDirectives(
  tree: Root,
  diagramUrls: Map<string, string>,
  diagramDims: Map<string, { width: number; height: number }>,
  directives: DirectiveRuntime,
  source?: string,
) {
  visit(tree, (node: any, index, parent) => {
    if (node.type === "containerDirective" && node.name === "prompt" && parent && index !== undefined) {
      const title = node.attributes?.title ?? "";
      const innerTree: Root = { type: "root", children: node.children };
      const innerHast = unified().use(remarkRehype).runSync(innerTree);
      const innerHtml = unified().use(rehypeStringify).stringify(innerHast as any);
      (parent.children as any[])[index] = {
        type: "html",
        position: node.position,
        value: `<blockquote class="prompt-block"><p><strong>${escapeHtml(title)}</strong></p>${innerHtml}</blockquote>`,
      };
    }
    if (node.type === "leafDirective" && node.name === "diagram" && parent && index !== undefined) {
      const src = node.attributes?.src ?? "";
      const alt = node.attributes?.alt ?? "";
      const caption = node.attributes?.caption ?? "";
      const url = diagramUrls.get(src) ?? src;
      const dims = diagramDims.get(src);
      const dimAttrs = dims ? ` width="${dims.width}" height="${dims.height}"` : "";
      (parent.children as any[])[index] = {
        type: "html",
        position: node.position,
        value: `<figure class="diagram"><img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"${dimAttrs} loading="lazy"><figcaption>${escapeHtml(caption)}</figcaption></figure>`,
      };
    }
    if ((node.type === "leafDirective" || node.type === "containerDirective") && node.name !== "prompt" && node.name !== "diagram" && parent && index !== undefined) {
      const html = extensionHtml(node, directives, source);
      if (html !== null) (parent.children as any[])[index] = { type: "html", value: html, position: node.position };
    }
  });
}

// Block-level elements that get their source offsets when asked (see
// `sourcePositions`): what the cursor can be "in".
const BLOCK_TAGS = new Set(["p", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "pre", "blockquote", "table", "hr"]);

// Marks blocks with `data-src-start` / `data-src-end`, the offsets of the
// Markdown they came from, so the Studio can scroll its preview to the block
// the cursor is in. Top-level blocks that came from a directive or raw HTML
// are marked through their first tag.
function markSourcePositions(hast: any): void {
  const mark = (node: any, topLevel: boolean) => {
    const start = node.position?.start?.offset;
    const end = node.position?.end?.offset;
    if (typeof start !== "number" || typeof end !== "number") return;
    if (node.type === "element" && BLOCK_TAGS.has(node.tagName)) {
      node.properties = { ...node.properties, dataSrcStart: start, dataSrcEnd: end };
    } else if (topLevel && node.type === "raw") {
      node.value = node.value.replace(/^(\s*<[a-zA-Z][\w:-]*)/, `$1 data-src-start="${start}" data-src-end="${end}"`);
    }
  };
  const walk = (node: any, topLevel: boolean) => {
    mark(node, topLevel);
    for (const child of node.children ?? []) walk(child, false);
  };
  for (const child of hast.children ?? []) walk(child, true);
}

export function renderHtml(
  tree: Root,
  diagramUrls: Map<string, string>,
  diagramDims: Map<string, { width: number; height: number }> = new Map(),
  directives: DirectiveRuntime = EMPTY_RUNTIME,
  /** The file being rendered, named in an extension's errors. */
  source?: string,
  /** `sourcePositions`: mark blocks with the offsets of their Markdown (the Studio's preview). Off for published HTML. */
  options: { sourcePositions?: boolean } = {},
): string {
  const clone: Root = structuredClone(tree);
  inlineDirectives(clone, diagramUrls, diagramDims, directives, source);
  const hast = unified().use(remarkRehype, { allowDangerousHtml: true }).use(rehypeSlug).runSync(clone);
  if (options.sourcePositions) markSourcePositions(hast);
  return unified().use(rehypeStringify, { allowDangerousHtml: true }).stringify(hast as any);
}
