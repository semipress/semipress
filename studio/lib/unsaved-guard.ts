// Decides whether a click should be held back while the page has unsaved edits.
// Browser-safe and pure, so it can be tested. The Studio's own links (the
// section tabs, the logo, a list row) move between pages without reloading,
// which the browser's "leave this page?" prompt never sees.
export type ClickInfo = {
  defaultPrevented: boolean;
  button: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  // The nearest link the click landed on, if any.
  link: { href: string; target: string; download: boolean } | null;
};

export function leavesThePage(click: ClickInfo, here: string): boolean {
  const { link } = click;
  if (!link || click.defaultPrevented || click.button !== 0) return false;
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return false; // opens elsewhere
  if (link.download || (link.target && link.target !== "_self")) return false;
  let to: URL;
  let from: URL;
  try {
    from = new URL(here);
    to = new URL(link.href, here);
  } catch {
    return false;
  }
  if (to.protocol !== "http:" && to.protocol !== "https:") return false; // mailto:, javascript:
  if (to.origin !== from.origin) return true; // another site: the page unloads
  // Same page, only the #part differs: nothing is lost.
  return to.pathname + to.search !== from.pathname + from.search;
}
