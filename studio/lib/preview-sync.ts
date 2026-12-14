// Scrolling the preview to the block the cursor is in.
//
// The preview HTML marks its blocks with `data-src-start` / `data-src-end`, the
// offsets of the Markdown they came from (cli renderHtml, `sourcePositions`).
// These helpers are plain functions so they can be tested without a browser;
// Preview.tsx applies them to the frame.

export type SourceBlock = { start: number; end: number };

// Which block the cursor is in: the innermost block containing `offset` (a list
// item over its list), else the nearest block above it (the cursor is on a
// blank line), else the first block (the cursor is above them all). -1 when
// there are no blocks.
export function pickBlock(blocks: SourceBlock[], offset: number): number {
  let best = -1;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.start > offset) continue;
    if (best === -1 || b.start > blocks[best].start || (b.start === blocks[best].start && b.end < blocks[best].end)) best = i;
  }
  if (best !== -1) return best;
  let first = -1;
  for (let i = 0; i < blocks.length; i++) if (first === -1 || blocks[i].start < blocks[first].start) first = i;
  return first;
}

const SOURCE_ATTRS = / data-src-(?:start|end)="\d+"/g;

// The HTML without its source offsets. Typing in one paragraph moves every
// later block's offsets, but not what they show, so blocks are compared
// without them (see patchChildren).
export const stripSourceAttrs = (html: string): string => html.replace(SOURCE_ATTRS, "");
