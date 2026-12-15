import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { getWatermark, realInsideOrNew, renderDiagramToPng } from "@semipress/cli/lib";
import { StudioError } from "./errors";

// Same rule as the sync: exactly diagrams/<topic>/<file>.
const DIAGRAM_SRC_RE = /^diagrams\/[^/]+\/[^/]+$/;
const cache = new Map<string, Buffer>();

export function resolveDiagramPath(contentDir: string, src: string): string {
  if (!DIAGRAM_SRC_RE.test(src) || src.split("/").includes("..")) {
    throw new StudioError(`Invalid diagram path "${src}"`, 400);
  }
  return path.join(contentDir, src);
}

// resolveDiagramPath only reads the text of the path. diagrams/<topic> can be a
// symlink to a folder elsewhere on the computer (Git keeps symlinks), so check
// where the file really is before reading, rendering or writing it.
export async function assertInsideDiagrams(contentDir: string, file: string): Promise<void> {
  const root = path.join(contentDir, "diagrams");
  if (!(await fs.stat(root).then(() => true, () => false))) return; // nothing to follow yet
  if (!(await realInsideOrNew(root, file))) {
    throw new StudioError("That diagram is a link to somewhere outside this folder's diagrams/ folder, so the Studio won't use it.", 400);
  }
}

export async function renderDiagramPreview(
  contentDir: string,
  src: string,
  render: typeof renderDiagramToPng = renderDiagramToPng,
): Promise<Buffer> {
  const file = resolveDiagramPath(contentDir, src);
  await assertInsideDiagrams(contentDir, file);
  const bytes = await fs.readFile(file).catch(() => {
    throw new StudioError(`Diagram not found: ${src}`, 404);
  });
  const watermark = await getWatermark(path.join(contentDir, "site.yml")).catch(() => null);
  const key = createHash("sha256").update(src).update(bytes).update(watermark?.bytes ?? "").digest("hex");
  const cached = cache.get(key);
  if (cached) return cached;
  const { png } = await render(file, { watermarkPath: watermark?.absPath ?? null });
  cache.set(key, png);
  return png;
}
