// Fitting a diagram's live preview into the Make diagram dialog.
//
// A diagram is drawn at a fixed size (diagram-style.yml's canvas is 1600 px
// wide), far bigger than the dialog's preview area. The preview frame loads
// the diagram at the size the renderer uses, measures the diagram's own box
// (the same element the renderer crops to) and tells the dialog, which scales
// the frame down so the whole diagram is visible without scrolling.

// The page the renderer lays a diagram out on (renderHtmlFile in
// cli/src/diagrams/render-diagram.ts); widened when the diagram is wider.
export const RENDER_VIEWPORT = { width: 1400, height: 3000 };

export const SIZE_MESSAGE = "semipress-diagram-size";

export type DiagramBox = { x: number; y: number; width: number; height: number; pageWidth: number };

// Never shrink a diagram below this, however small the area.
const MIN_SCALE = 0.1;

// How much to scale a diagram of `box` size to fit `avail`: never above 1 (a
// small diagram isn't enlarged). An unmeasured area or box leaves it at 1.
export function fitScale(box: { width: number; height: number }, avail: { width: number; height: number }): number {
  if (!(box.width > 0 && box.height > 0 && avail.width > 0 && avail.height > 0)) return 1;
  return Math.max(MIN_SCALE, Math.min(1, avail.width / box.width, avail.height / box.height));
}

const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

// The frame's size message, or null for anything else (other windows, other
// messages, a box with no size).
export function parseSizeMessage(data: unknown): DiagramBox | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (d.type !== SIZE_MESSAGE) return null;
  if (!finite(d.x) || !finite(d.y) || !finite(d.width) || !finite(d.height) || !finite(d.pageWidth)) return null;
  if (d.width <= 0 || d.height <= 0) return null;
  return { x: d.x, y: d.y, width: d.width, height: d.height, pageWidth: d.pageWidth };
}

// Runs inside the sandboxed preview frame. Finds the same element the renderer
// crops to (the mermaid svg for an ERD, else the first div under <body>) and
// posts its box to the dialog. It polls for a while because mermaid draws
// after the page loads, and reports again only when the box changes.
const MEASURE = `
(function () {
  var last = "";
  function box() {
    var el = document.getElementById("erd") ? document.querySelector("#erd svg") : document.querySelector("body > div");
    if (!el) return null;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { type: "${SIZE_MESSAGE}", x: r.left + window.scrollX, y: r.top + window.scrollY, width: r.width, height: r.height, pageWidth: document.documentElement.scrollWidth };
  }
  function send() {
    var b = box();
    if (!b) return;
    var key = [b.x, b.y, b.width, b.height, b.pageWidth].map(Math.round).join(",");
    if (key === last) return;
    last = key;
    parent.postMessage(b, "*");
  }
  var tries = 0;
  var timer = setInterval(function () { send(); if (++tries > 100) clearInterval(timer); }, 200);
  window.addEventListener("load", send);
})();
`;

// The page with the measuring script added just before </body>.
export function withMeasure(html: string): string {
  const script = `<script>${MEASURE}</script>`;
  const at = html.toLowerCase().lastIndexOf("</body>");
  return at === -1 ? html + script : html.slice(0, at) + script + html.slice(at);
}
