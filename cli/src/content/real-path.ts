// cli/src/content/real-path.ts
// Where a path really ends up. A file inside the content folder can be a
// symlink to any file on the computer (Git keeps symlinks, so a content folder
// from someone else can carry one), and reading or uploading it would hand that
// file over. Compare real paths, never the text of the path.
import fs from "node:fs/promises";
import path from "node:path";

export type RealInside = { kind: "ok"; real: string } | { kind: "outside" } | { kind: "missing" };

const within = (realRoot: string, real: string) => real === realRoot || real.startsWith(realRoot + path.sep);

/** The real path of `file` if it exists and lies inside `root`. */
export async function realInside(root: string, file: string): Promise<RealInside> {
  let realRoot: string;
  try {
    realRoot = await fs.realpath(root);
  } catch {
    return { kind: "missing" };
  }
  let real: string;
  try {
    real = await fs.realpath(file);
  } catch (err) {
    // A dangling symlink can't be told from a missing file here, and neither can be read.
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return { kind: "missing" };
    throw err;
  }
  return within(realRoot, real) ? { kind: "ok", real } : { kind: "outside" };
}

/** For a file about to be created: is the nearest existing folder above it inside `root`? */
export async function realInsideOrNew(root: string, file: string): Promise<boolean> {
  const realRoot = await fs.realpath(root);
  let probe = path.resolve(file);
  for (;;) {
    try {
      return within(realRoot, await fs.realpath(probe));
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      const parent = path.dirname(probe);
      if (parent === probe) return false;
      probe = parent;
    }
  }
}
