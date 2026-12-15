"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/client";
import { pickBlock, stripSourceAttrs } from "@/lib/preview-sync";
import { addPromptActions, htmlWithoutPromptActions } from "@/lib/prompt-actions";

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Post HTML may contain raw HTML, so it renders in a frame sandboxed without
// `allow-scripts`: no script, inline handler or javascript: URL in a post can
// ever run. `allow-same-origin` (safe without scripts) lets the frame's
// diagram images carry the Studio's cookie, and lets the Studio update the
// frame in place, so text shows at once, each diagram appears when it's
// rendered, and typing doesn't reload the frame or lose its scroll position.
const SANDBOX = "allow-same-origin";

// Two nodes show the same thing. The Copy and Run in Claude buttons added under
// a prompt block aren't part of the post, so they're left out too. Source offsets (data-src-*) are left out of
// the comparison: typing in one paragraph moves every later block's offsets,
// and that mustn't make them look changed, or each diagram <img> after it
// would be replaced and reload.
function sameBlock(a: Node, b: Node): boolean {
  if (a.nodeType === 1 && b.nodeType === 1) return stripSourceAttrs(htmlWithoutPromptActions(a as Element)) === stripSourceAttrs(htmlWithoutPromptActions(b as Element));
  return a.isEqualNode(b);
}

// A block that stayed the same may have moved in the Markdown: give it (and
// the marked blocks inside it) the new offsets.
function copySourceAttrs(from: Node, to: Node): void {
  if (from.nodeType !== 1 || to.nodeType !== 1) return;
  const source = [from as Element, ...Array.from((from as Element).querySelectorAll("[data-src-start]"))];
  const target = [to as Element, ...Array.from((to as Element).querySelectorAll("[data-src-start]"))];
  source.forEach((el, i) => {
    const t = target[i];
    if (!t) return;
    for (const name of ["data-src-start", "data-src-end"]) {
      const value = el.getAttribute(name);
      if (value === null) t.removeAttribute(name);
      else t.setAttribute(name, value);
    }
  });
}

// Replaces only the top-level blocks that changed: it keeps the unchanged run
// at the start and at the end and swaps the middle. Editing one paragraph
// leaves every diagram <img> alone, so nothing reloads or shifts.
export function patchChildren(container: Element, html: string): void {
  const template = container.ownerDocument.createElement("template");
  template.innerHTML = html;
  const next = Array.from(template.content.childNodes);
  const prev = Array.from(container.childNodes);
  let start = 0;
  while (start < prev.length && start < next.length && sameBlock(prev[start], next[start])) start++;
  let endPrev = prev.length;
  let endNext = next.length;
  while (endPrev > start && endNext > start && sameBlock(prev[endPrev - 1], next[endNext - 1])) {
    endPrev--;
    endNext--;
  }
  for (let i = 0; i < start; i++) copySourceAttrs(next[i], prev[i]);
  for (let k = 0; endPrev + k < prev.length; k++) copySourceAttrs(next[endNext + k], prev[endPrev + k]);
  const anchor = prev[endPrev] ?? null;
  for (const node of prev.slice(start, endPrev)) node.remove();
  for (const node of next.slice(start, endNext)) container.insertBefore(node, anchor);
}

// Scrolls the frame so the block at `offset` (a position in the Markdown) is in
// view, a third of the way down. A block that is already fully visible is left
// alone, so clicking around on screen doesn't make the preview jump.
function scrollToOffset(doc: Document, offset: number): void {
  const content = doc.getElementById("content");
  const win = doc.defaultView;
  if (!content || !win) return;
  const marked = Array.from(content.querySelectorAll("[data-src-start]"));
  const at = pickBlock(
    marked.map((el) => ({ start: Number(el.getAttribute("data-src-start")), end: Number(el.getAttribute("data-src-end")) })),
    offset,
  );
  const el = marked[at];
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const view = win.innerHeight;
  if (rect.top >= 0 && rect.bottom <= view) return;
  const lead = rect.height >= view ? 16 : (view - rect.height) / 3;
  const behavior = win.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  win.scrollTo({ top: Math.max(0, win.scrollY + rect.top - lead), behavior });
}

// The Studio page's stylesheets, and the classes on its <html> that define the
// built-in font variables (--font-inter, --font-source-serif), for copying
// into a preview frame.
export function pageStyles(): { styles: string; htmlClass: string } {
  return {
    styles: Array.from(document.querySelectorAll("link[rel=stylesheet], style"))
      .map((node) => node.outerHTML)
      .join("\n"),
    htmlClass: document.documentElement.className.replace(/"/g, ""),
  };
}

function shell({ styles, htmlClass }: { styles: string; htmlClass: string }, themeCss: string): string {
  return (
    // target="_blank": a clicked link would open a popup, which the sandbox
    // blocks, instead of navigating the preview away.
    `<!doctype html><html class="${htmlClass}"><head><meta charset="utf-8"><base href="${window.location.origin}/" target="_blank">${styles}` +
    `<style>${themeCss.replace(/</g, "\\3c ")}</style></head>` +
    `<body class="bg-paper p-6"><article class="mx-auto max-w-[720px]">` +
    `<h1 id="title" class="font-serif text-4xl font-semibold leading-tight"></h1>` +
    `<p id="subtitle" class="mt-3 text-xl text-muted"></p>` +
    `<div id="content" class="prose prose-lg mt-8 max-w-none prose-headings:font-serif prose-a:text-accent prose-a:no-underline hover:prose-a:underline prose-code:before:content-none prose-code:after:content-none"></div>` +
    `</article></body></html>`
  );
}

// `refresh` re-renders even when the body is unchanged (a diagram file was
// just saved).
export function Preview({
  title,
  subtitle,
  body,
  themeCss,
  refresh = 0,
  folder,
  focus = null,
}: {
  title: string;
  subtitle: string;
  body: string;
  themeCss: string | null;
  refresh?: number;
  /** The post's folder, so images stored next to it show before publishing. */
  folder?: string;
  /** Scroll to the block at this offset in `body`; a new `seq` asks again for the same offset. */
  focus?: { offset: number; seq: number } | null;
}) {
  const [html, setHtml] = useState("");
  // The body the shown HTML was rendered from, to tell when it is out of date.
  const [renderedBody, setRenderedBody] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const mine = ++seq.current;
      try {
        const r = await api<{ html: string }>("/api/preview", { method: "POST", body: JSON.stringify({ body, folder }) });
        if (mine !== seq.current) return;
        setHtml(r.html);
        setRenderedBody(body);
        setError(null);
      } catch (err) {
        if (mine !== seq.current) return;
        setError((err as Error).message);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [body, refresh, folder]);

  // The frame's document is built once the theme is known, with the site's
  // CSS and the theme from site.yml copied in.
  const [srcDoc, setSrcDoc] = useState<string | null>(null);
  useEffect(() => {
    if (themeCss !== null) setSrcDoc(shell(pageStyles(), themeCss));
  }, [themeCss]);

  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);

  const fill = useCallback(() => {
    const doc = frame.current?.contentDocument;
    const content = doc?.getElementById("content");
    if (!doc || !content) return;
    doc.getElementById("title")!.textContent = title || "Untitled";
    const sub = doc.getElementById("subtitle")!;
    sub.textContent = subtitle;
    sub.hidden = !subtitle;
    patchChildren(content, html);
    // The frame runs no script, so the buttons are added (and handled) from here.
    // Copying goes through the frame's own clipboard: it is the one the reader just clicked in.
    const win = doc.defaultView;
    addPromptActions(content, {
      copy: (text) => (win?.navigator.clipboard ?? navigator.clipboard).writeText(text),
      open: (url) => {
        window.open(url, "_blank", "noopener,noreferrer");
      },
    });
  }, [title, subtitle, html]);

  useEffect(() => {
    if (ready) fill();
  }, [ready, fill]);

  // Follow the cursor: scroll to the block it is in. The offsets belong to the
  // rendered HTML, so wait if the text has changed since it was rendered; this
  // runs again when the new render lands. Each request is handled once.
  const handled = useRef(0);
  useEffect(() => {
    if (!focus || !ready || focus.seq === handled.current || renderedBody !== body) return;
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    handled.current = focus.seq;
    scrollToOffset(doc, focus.offset);
  }, [focus, ready, renderedBody, body, html]);

  return (
    <div className="flex h-full min-h-[24rem] flex-col">
      {error && (
        <p role="alert" className="mb-2 text-sm text-red-700">
          Preview failed: {error}
        </p>
      )}
      {srcDoc !== null && (
        <iframe
          ref={frame}
          title="Preview"
          aria-label="Preview"
          sandbox={SANDBOX}
          srcDoc={srcDoc}
          onLoad={() => setReady(true)}
          className="w-full flex-1 border-0"
        />
      )}
    </div>
  );
}
