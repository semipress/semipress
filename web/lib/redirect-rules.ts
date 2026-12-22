// The redirects list in site.yml: addresses the writer sends somewhere on
// purpose. `/s/:section` matches one part of an address and fills the same
// `:section` in the target; a trailing `/*` takes the rest as `:splat`. The
// first rule that matches wins. `semi publish` checks the rules (cli/src/sync/
// redirect-rules.ts); this only matches them.
export type RedirectRule = { from: string; to: string };

function parts(path: string): string[] {
  return path.replace(/\/+$/, "").split("/").slice(1);
}

function matchOne(rule: RedirectRule, segments: string[]): string | null {
  const pattern = parts(rule.from);
  const found: Record<string, string> = {};
  for (let i = 0; i < pattern.length; i++) {
    const want = pattern[i];
    if (want === "*" && i === pattern.length - 1) {
      if (segments.length <= i) return null;
      found.splat = segments.slice(i).join("/");
      return fill(rule.to, found);
    }
    if (i >= segments.length) return null;
    if (want.startsWith(":")) found[want.slice(1)] = segments[i];
    else if (want !== segments[i]) return null;
  }
  return segments.length === pattern.length ? fill(rule.to, found) : null;
}

function fill(to: string, found: Record<string, string>): string {
  return to.replace(/:([A-Za-z_][A-Za-z0-9_]*)/g, (whole, name) => found[name] ?? whole);
}

/** Where an address should go according to the list, or null. */
export function matchRedirect(path: string, rules: RedirectRule[]): string | null {
  const segments = parts(path);
  if (segments.length === 0) return null;
  for (const rule of rules) {
    const target = matchOne(rule, segments);
    if (target !== null) return target === path || target === path.replace(/\/+$/, "") ? null : target;
  }
  return null;
}
