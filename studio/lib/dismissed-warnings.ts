// Warnings the writer has dismissed in the Update site dialog. Kept in the
// browser (this Studio only): the CLI still prints every warning, and a warning
// whose text changes counts as a new one and shows again. Pure helpers, so they
// can be tested; the dialog reads and writes localStorage.
export type PublishWarning = { message: string; source?: string; fix?: string };

export const warningKey = (w: PublishWarning) => `${w.source ?? ""}\n${w.message}`;

export function splitDismissed(warnings: PublishWarning[], dismissed: ReadonlySet<string>): { shown: PublishWarning[]; hidden: PublishWarning[] } {
  const shown: PublishWarning[] = [];
  const hidden: PublishWarning[] = [];
  for (const w of warnings) (dismissed.has(warningKey(w)) ? hidden : shown).push(w);
  return { shown, hidden };
}

const STORAGE_KEY = "studio:dismissed-warnings";

export function loadDismissed(storage: Pick<Storage, "getItem"> = localStorage): Set<string> {
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]");
    return new Set(Array.isArray(parsed) ? parsed.filter((k): k is string => typeof k === "string") : []);
  } catch {
    return new Set();
  }
}

export function saveDismissed(keys: ReadonlySet<string>, storage: Pick<Storage, "setItem"> = localStorage): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify([...keys].slice(-200)));
  } catch {
    // Private mode or a full store: the dismissal just lasts until the next load.
  }
}
