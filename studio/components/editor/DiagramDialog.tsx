"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { api } from "@/lib/client";
import { Modal } from "@/components/Modal";
import { INPUT } from "@/lib/ui";
import { RENDER_VIEWPORT, fitScale, parseSizeMessage, withMeasure, type DiagramBox } from "@/lib/diagram-fit";
import {
  defaultTopic,
  fallbackTopic,
  diagramLineAt,
  erdPage,
  formatDiagramLine,
  insertDiagramLine,
  replaceLine,
  type DiagramFormat,
} from "@/lib/diagram-text";

type Version = { name: string; alt: string; caption: string; content: string; label: string };

export type DiagramTarget =
  | { kind: "new"; selection: string; at: number }
  | { kind: "refine"; src: string; alt: string; caption: string; start: number; end: number };

const FORMATS: { value: DiagramFormat; label: string; hint: string }[] = [
  { value: "canvas", label: "Diagram", hint: "Boxes, labels and arrows on a fixed canvas, for concepts and comparisons." },
  { value: "erd", label: "Entity relationship diagram", hint: "Tables, their attributes and how they relate (mermaid)." },
];

// The live preview frame: canvas HTML as is, an ERD in the same page the file
// will hold (colours approximate until "Preview as published").
const PREVIEW_THEME = { font: "Inter", text: "#1a1a1a", accent: "#00576c", accentTint: "#bfd5da", background: "#ffffff" };

export function DiagramDialog({
  target,
  title,
  body,
  onApply,
  onClose,
}: {
  target: DiagramTarget;
  title: string;
  body: string;
  onApply: (nextBody: string) => void;
  onClose: () => void;
}) {
  const refining = target.kind === "refine";
  const [format, setFormat] = useState<DiagramFormat>("canvas");
  const [topics, setTopics] = useState<string[]>([]);
  const [available, setAvailable] = useState<boolean | null>(null);
  const [topic, setTopic] = useState(defaultTopic(body) ?? "");
  const [instructions, setInstructions] = useState("");
  const [change, setChange] = useState("");
  const [versions, setVersions] = useState<Version[]>([]);
  const [current, setCurrent] = useState(-1);
  const [name, setName] = useState("");
  const [alt, setAlt] = useState(refining ? target.alt : "");
  const [caption, setCaption] = useState(refining ? target.caption : "");
  const [busy, setBusy] = useState<null | "generating" | "rendering" | "saving">(null);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const abort = useRef<AbortController | null>(null);
  // Fitting the preview into the dialog: the diagram's box as the frame
  // measured it, and the room the preview area has (lib/diagram-fit.ts).
  const [box, setBox] = useState<DiagramBox | null>(null);
  const [fitFailed, setFitFailed] = useState(false);
  const [avail, setAvail] = useState({ width: 0, height: 0 });
  const frameRef = useRef<HTMLIFrameElement>(null);
  const observer = useRef<ResizeObserver | null>(null);
  // A callback ref, because the Modal renders its content a moment after this
  // component mounts, so a ref read in an effect would still be empty.
  const areaRef = useCallback((node: HTMLDivElement | null) => {
    observer.current?.disconnect();
    if (!node) return;
    const measure = () => setAvail({ width: node.clientWidth, height: node.clientHeight });
    observer.current = new ResizeObserver(measure);
    observer.current.observe(node);
    measure();
  }, []);

  useEffect(() => {
    api<{ topics: string[]; available: boolean }>("/api/diagrams/topics")
      .then((r) => {
        setTopics(r.topics);
        setAvailable(r.available);
        setTopic((t) => t || fallbackTopic(r.topics, title));
      })
      .catch((err) => setError(err.message));
    if (target.kind === "refine") {
      api<{ format: DiagramFormat; content: string }>(`/api/diagrams/source?src=${encodeURIComponent(target.src)}`)
        .then((r) => {
          const file = target.src.split("/").pop()!.replace(/\.html$/, "");
          setFormat(r.format);
          setTopic(target.src.split("/")[1]);
          setName(file);
          setVersions([{ name: file, alt: target.alt, caption: target.caption, content: r.content, label: "saved" }]);
          setCurrent(0);
        })
        .catch((err) => setError(err.message));
    }
    return () => abort.current?.abort();
  }, [target]);

  const shown = versions[current];
  const selection = target.kind === "new" ? target.selection : "";
  const request = (extra: Record<string, unknown>) => ({ format, selection, title, body, instructions, ...extra });

  async function generate(previous?: Version) {
    setBusy("generating");
    setError(null);
    setPublished(null);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const r = await api<Omit<Version, "label">>("/api/diagrams/generate", {
        method: "POST",
        body: JSON.stringify(request(previous ? { previous: previous.content, change } : {})),
        signal: controller.signal,
      });
      const next = [...versions, { ...r, label: `v${versions.filter((v) => v.label !== "saved").length + 1}` }];
      setVersions(next);
      setCurrent(next.length - 1);
      if (!refining || !name) setName(r.name);
      if (!refining || !alt) setAlt(r.alt);
      if (!refining || !caption) setCaption(r.caption);
      setChange("");
    } catch (err) {
      if (!controller.signal.aborted) setError((err as Error).message);
    } finally {
      abort.current = null;
      setBusy(null);
    }
  }

  function cancel() {
    abort.current?.abort();
  }

  async function previewPublished() {
    if (!shown) return;
    setBusy("rendering");
    setError(null);
    try {
      const res = await fetch("/api/diagrams/render", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ format, content: shown.content }),
      });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error?.message ?? "Couldn't render the diagram");
      setPublished(URL.createObjectURL(await res.blob()));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    if (!shown) return;
    setBusy("saving");
    setError(null);
    try {
      const { src } = await api<{ src: string }>("/api/diagrams/save", {
        method: "POST",
        body: JSON.stringify({ topic, name, format, content: shown.content, replace: refining ? target.src : undefined }),
      });
      const line = formatDiagramLine({ src, alt, caption });
      if (target.kind === "refine") {
        // The line may have moved if the body changed; find it again by src.
        const at = diagramLineAt(body, target.start);
        const pos = at && at.src === target.src ? at : null;
        onApply(pos ? replaceLine(body, pos.start, pos.end, line) : body);
      } else {
        onApply(insertDiagramLine(body, target.at, line).body);
      }
    } catch (err) {
      setError((err as Error).message);
      setBusy(null);
    }
  }

  async function copyForClaudeDesign() {
    try {
      const { prompt } = await api<{ prompt: string }>("/api/diagrams/prompt", {
        method: "POST",
        body: JSON.stringify(request(shown && refining ? { previous: shown.content, change } : {})),
      });
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  function close() {
    const unsaved = versions.some((v) => v.label !== "saved");
    if (unsaved && !window.confirm("Close without saving? The versions you generated will be lost.")) return;
    cancel();
    onClose();
  }

  const frame = shown ? (format === "canvas" ? shown.content : erdPage(shown.content, PREVIEW_THEME)) : null;
  const frameHtml = frame ? withMeasure(frame) : null;

  // A new frame is measured afresh. If it never reports (offline, so an ERD's
  // mermaid can't load), fall back to a plain, scrollable preview.
  useEffect(() => {
    setBox(null);
    setFitFailed(false);
    if (!frameHtml) return;
    const timer = setTimeout(() => setFitFailed(true), 15000);
    return () => clearTimeout(timer);
  }, [frameHtml]);

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (e.source !== frameRef.current?.contentWindow) return;
      const next = parseSizeMessage(e.data);
      if (next) setBox(next);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // The frame lays the diagram out at the renderer's page size, then is shown
  // scaled down and cropped to the diagram's own box, centred in the area.
  const scale = box ? fitScale(box, avail) : 1;
  const shownWidth = box ? Math.floor(box.width * scale) : 0;
  const shownHeight = box ? Math.floor(box.height * scale) : 0;
  const frameWrap: CSSProperties = box
    ? { position: "relative", overflow: "hidden", width: shownWidth, height: shownHeight, margin: `${Math.max(0, Math.floor((avail.height - shownHeight) / 2))}px auto 0` }
    : fitFailed
      ? { width: "100%", height: 460 }
      : { position: "absolute", inset: 0, overflow: "hidden", opacity: 0, pointerEvents: "none" };
  const frameStyle: CSSProperties =
    box || !fitFailed
      ? {
          position: "absolute",
          left: 0,
          top: 0,
          width: box ? Math.max(RENDER_VIEWPORT.width, box.pageWidth) : RENDER_VIEWPORT.width,
          height: RENDER_VIEWPORT.height,
          border: 0,
          transformOrigin: "0 0",
          transform: box ? `scale(${scale}) translate(${-box.x}px, ${-box.y}px)` : undefined,
        }
      : { width: "100%", height: "100%", border: 0 };
  const input = INPUT;
  const errorMessage = error && (
    <p role="alert" className="text-sm text-red-700">
      {error}
    </p>
  );
  // Field labels read like the Details form; HEADING marks the dialog's parts.
  const LABEL = "text-sm font-medium";
  const HEADING = "text-xs font-semibold uppercase tracking-wider text-muted";
  const QUIET = "rounded-md px-2 py-1 text-sm text-ink/75 hover:bg-ink/[0.06] hover:text-ink disabled:opacity-40";

  return (
    <Modal label={refining ? "Refine diagram" : "Make diagram"} onClose={close} width={shown ? "max-w-[min(96vw,1600px)]" : "max-w-5xl"}>
      {/* Once there is a diagram the dialog takes the window, so the preview has room. */}
      <div className={`flex flex-col ${shown ? "h-[calc(100vh-7rem)]" : "max-h-[85vh]"}`}>
        <div className="flex items-center justify-between border-b px-6 py-3">
          <h2 className="text-lg font-semibold tracking-tight">{refining ? "Refine diagram" : "Make diagram"}</h2>
          <button onClick={close} className="text-sm text-muted hover:text-ink">
            Close
          </button>
        </div>
        <div className={`grid min-h-0 flex-1 grid-cols-[320px_1fr] gap-6 px-6 py-4 ${shown ? "grid-rows-[minmax(0,1fr)] overflow-hidden" : "overflow-y-auto"}`}>
          <div className={shown ? "flex min-h-0 flex-col" : ""}>
            <div className={`text-sm ${shown ? "min-h-0 flex-1 space-y-3 overflow-y-auto pr-2" : "space-y-4"}`}>
              {available === false && (
                <p role="alert" className="text-red-700">
                  Claude Code isn&apos;t installed: no <code>claude</code> command was found. Install it to make diagrams, or use Open in Claude
                  Design.
                </p>
              )}
              {!refining && (
                <>
                  <div>
                    <p className={HEADING}>Selected text</p>
                    <p className={`mt-2 ${shown ? "line-clamp-1" : "line-clamp-4"} whitespace-pre-wrap border-l-2 border-accent/40 pl-3 text-muted`}>{selection.trim()}</p>
                  </div>
                  {shown ? (
                    // The format is fixed once there is a version, so one line is enough and keeps the column short.
                    <p className="text-sm text-muted">
                      <span className={HEADING}>Format</span> <span className="ml-1 text-ink">{FORMATS.find((f) => f.value === format)?.label}</span>
                    </p>
                  ) : (
                  <fieldset className="space-y-2">
                    <legend className={`${HEADING} mb-2`}>Format</legend>
                    {FORMATS.map((f) => (
                      // Each choice is a card; the chosen one is outlined in the accent colour.
                      <label
                        key={f.value}
                        className="flex cursor-pointer gap-2.5 rounded-lg border p-3 transition-colors hover:bg-ink/[0.02] has-[:checked]:border-accent/60 has-[:checked]:bg-accent/[0.04] has-[:disabled]:cursor-default"
                      >
                        <input type="radio" name="format" checked={format === f.value} disabled={versions.length > 0} onChange={() => setFormat(f.value)} className="mt-0.5 accent-[var(--color-accent)]" />
                        <span>
                          {f.label}
                          <span className="block text-xs text-muted">{f.hint}</span>
                        </span>
                      </label>
                    ))}
                  </fieldset>
                  )}
                  <label className="block">
                    <span className={LABEL}>
                      Instructions <span className="font-normal text-muted">(optional)</span>
                    </span>
                    <textarea value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={shown ? 2 : 3} className={`${input} mt-1`} placeholder="For example: show this as three steps, left to right" />
                  </label>
                </>
              )}
              {versions.length === 0 && !refining ? (
                <button
                  onClick={() => generate()}
                  disabled={busy !== null || available === false}
                  className="w-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-accent/90 disabled:opacity-40"
                >
                  Generate
                </button>
              ) : (
                <label className="block">
                  <span className={LABEL}>What to change</span>
                  <textarea value={change} onChange={(e) => setChange(e.target.value)} rows={2} className={`${input} mt-1`} placeholder="For example: make it flow top-down" />
                  <button
                    onClick={() => generate(shown)}
                    disabled={busy !== null || !shown || !change.trim() || available === false}
                    className="mt-2 w-full rounded-md border px-4 py-2 text-sm font-medium hover:bg-ink/[0.04] disabled:opacity-40"
                  >
                    Make this change
                  </button>
                </label>
              )}
              {busy === "generating" && (
                <div role="status" className="flex items-center gap-2 text-muted">
                  <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-muted border-t-transparent" aria-hidden="true" />
                  Claude Code is drawing… this can take a minute or two.
                  <button onClick={cancel} className={`ml-auto ${QUIET}`}>
                    Cancel
                  </button>
                </div>
              )}
              {!shown && errorMessage}
              {shown && (
                <details className="group border-t pt-3">
                  {/* Closed by default: the four fields below would make this column taller than a laptop window, and Claude fills them in already. */}
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1">
                    <span className="min-w-0">
                      <span className={HEADING}>Save</span>
                      <span className="mt-0.5 block truncate text-xs text-muted">
                        {refining ? target.src : `diagrams/${topic || "<folder>"}/${name || "<name>"}.html`}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-accent group-open:hidden">Edit details</span>
                    <span className="hidden shrink-0 text-xs text-accent group-open:inline">Hide</span>
                  </summary>
                  <div className="mt-3 space-y-3">
                  <label className="block">
                    <span className={LABEL}>Folder</span>
                    <input list="diagram-topics" value={topic} onChange={(e) => setTopic(e.target.value)} disabled={refining} className={`${input} mt-1`} />
                    {!refining && <span className="mt-1 block text-xs text-muted">Groups related diagrams inside diagrams/. Pick one or type a new name; it's created if it doesn&apos;t exist.</span>}
                    <datalist id="diagram-topics">
                      {topics.map((t) => (
                        <option key={t} value={t} />
                      ))}
                    </datalist>
                  </label>
                  <label className="block">
                    <span className={LABEL}>File name</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} disabled={refining} className={`${input} mt-1`} />
                  </label>
                  <label className="block">
                    <span className={LABEL}>Alt text</span>
                    <input value={alt} onChange={(e) => setAlt(e.target.value)} className={`${input} mt-1`} />
                  </label>
                  <label className="block">
                    <span className={LABEL}>Caption</span>
                    <input value={caption} onChange={(e) => setCaption(e.target.value)} className={`${input} mt-1`} />
                  </label>
                  <p className="text-xs text-muted">
                    {refining
                      ? `Saving overwrites ${target.src} and updates its alt text and caption in the post.`
                      : `Saving writes diagrams/${topic || "<folder>"}/${name || "<name>"}.html and adds a ::diagram line after the selected paragraph. Save the post afterwards as usual.`}
                  </p>
                  <button onClick={copyForClaudeDesign} className="rounded-md py-1 text-left text-xs text-muted hover:bg-ink/[0.05] hover:text-ink">
                {copied ? "Copied the prompt" : "Open in Claude Design (copy the prompt and style brief)"}
              </button>
                  </div>
                </details>
              )}
              {!shown && (<button onClick={copyForClaudeDesign} className="-mx-2 rounded-md px-2 py-1 text-left text-xs text-muted hover:bg-ink/[0.05] hover:text-ink">
                {copied ? "Copied the prompt" : "Open in Claude Design (copy the prompt and style brief)"}
              </button>)}
            </div>
            {shown && (
              <div className="space-y-2 border-t pt-3 pr-2">
                {errorMessage}
                <button
                  onClick={save}
                  disabled={busy !== null || !topic || !name || (refining && versions[current]?.label === "saved")}
                  className="w-full rounded-md bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-accent/90 disabled:opacity-40"
                >
                  {busy === "saving" ? "Saving…" : refining ? "Save this version" : "Save diagram"}
                </button>
              </div>
            )}
          </div>
          <div className={`flex flex-col gap-3 ${shown ? "min-h-0" : "min-h-[420px]"}`}>
            {shown && (
              <div className="flex items-center gap-3 text-sm">
                {versions.length > 1 && (
                  <div className="flex gap-1" role="tablist" aria-label="Versions">
                    {versions.map((v, i) => (
                      <button
                        key={i}
                        role="tab"
                        aria-selected={i === current}
                        onClick={() => {
                          setCurrent(i);
                          setPublished(null);
                        }}
                        className={`rounded-md px-2.5 py-1 transition-colors ${i === current ? "bg-ink/[0.07] font-medium text-ink" : "text-muted hover:bg-ink/[0.04] hover:text-ink"}`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                )}
                <div className="ml-auto">
                  {published ? (
                    <button onClick={() => setPublished(null)} className={QUIET}>
                      Back to the live preview
                    </button>
                  ) : (
                    <button onClick={previewPublished} disabled={busy !== null} className={QUIET}>
                      {busy === "rendering" ? "Rendering…" : "Preview as published"}
                    </button>
                  )}
                </div>
              </div>
            )}
            <div ref={areaRef} className="relative min-h-0 flex-1 overflow-auto rounded-lg border bg-white">
              {published ? (
                <img src={published} alt="The diagram as it will be published" className="mx-auto block" style={{ maxWidth: avail.width || undefined, maxHeight: avail.height || undefined }} />
              ) : frameHtml ? (
                <>
                  <div style={frameWrap}>
                    <iframe ref={frameRef} title="Diagram preview" sandbox="allow-scripts" srcDoc={frameHtml} style={frameStyle} />
                  </div>
                  {!box && !fitFailed && <p className="p-6 text-sm text-muted">Preparing the preview…</p>}
                </>
              ) : (
                <p className="p-6 text-sm text-muted">{refining ? "Loading the diagram…" : "Generate to see a diagram here."}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
