// cli/src/sync/shared.ts
import { createHash } from "node:crypto";
import { ValidationError } from "../errors.js";

export type SyncAction = "unchanged" | "synced" | "would-sync" | "removed" | "would-remove";

export const RESERVED_SLUGS = new Set(["p", "series", "topics", "feed", "api", "go", "ext"]);

const SLUG_RE = /^[a-z0-9-]+$/;

export function sha256(input: string | Buffer): string {
  return createHash("sha256").update(input).digest("hex");
}

export function assertValidSlug(slug: string, filePath: string): void {
  if (!slug || !SLUG_RE.test(slug)) {
    throw new ValidationError(
      `Invalid or missing slug "${slug}" in ${filePath}: slugs must be lowercase letters, digits and hyphens`,
    );
  }
}

// Reserved slugs collide with top-level routes, so this applies to posts and
// pages only, never to series (which live under /series/<slug>).
export function assertNotReserved(slug: string, kind: "post" | "page", filePath: string): void {
  if (RESERVED_SLUGS.has(slug)) {
    throw new ValidationError(`"${slug}" is a reserved slug and cannot be used for a ${kind}, in ${filePath}`);
  }
}

// Blanks left in a template, written [FILL IN: what goes here]. Publishing still
// works; the warning is there so a page isn't published with its blanks showing.
export function findPlaceholders(text: string): string[] {
  const blanks = [...text.matchAll(/\[FILL IN:\s*([^\]]+)\]/g)].map((m) => m[1].trim());
  // The note at the top of a template ("Template: read it ... delete this line").
  if (/^\*\(Template: read it/m.test(text)) blanks.push("the \"Template: read it...\" line at the top (delete it once you've read and reviewed the page)");
  return blanks;
}

/** Bump when how Markdown becomes HTML changes (for example the raw-HTML cleaning), so every post and page is rebuilt on the next publish. */
export const HTML_VERSION = "html-3"; // html-3: captioned images (figure/figcaption) are kept
