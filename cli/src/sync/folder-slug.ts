// A post lives at posts/<folder>/post.md and the folder is named after its
// slug by convention, but the address comes only from the slug in the
// frontmatter, so the two can drift apart. This says so, in plain words, and
// never blocks a publish.

// `sourcePath` is relative to the content folder, as in the database.
export function folderSlugWarning(sourcePath: string, slug: string): { message: string; fix: string } | null {
  const parts = sourcePath.split(/[\\/]/);
  // posts/<folder>/post.md
  if (parts.length !== 3 || parts[0] !== "posts") return null;
  const folder = parts[1];
  if (folder === slug) return null;
  return {
    message: `the folder is named "${folder}" but the post publishes at /p/${slug}. The address comes from the slug, so nothing is broken.`,
    fix: `Rename the folder to "${slug}" so they match: open the post in the Studio and choose "Rename folder" (it keeps your images and links), or ask Claude to rename the folder.`,
  };
}
