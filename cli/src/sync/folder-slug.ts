// A post lives at posts/<folder>/post.md and the folder is named after its
// slug by convention, but the address comes only from the slug in the
// frontmatter, so the two can drift apart. This says so, in plain words, and
// never blocks a publish.

// `sourcePath` is relative to the content folder, as in the database.
export function folderSlugWarning(sourcePath: string, slug: string): string | null {
  const parts = sourcePath.split(/[\\/]/);
  // posts/<folder>/post.md
  if (parts.length !== 3 || parts[0] !== "posts") return null;
  const folder = parts[1];
  if (folder === slug) return null;
  return `the folder is named "${folder}" but the post publishes at /p/${slug}. The address comes from the slug, so nothing is broken; rename the folder to "${slug}" so they match (the Studio's "Rename folder" button does it, and keeps your images and links).`;
}
