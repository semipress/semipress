// Checks the `redirects` list in site.yml before anything is saved. The site
// matches the rules itself (web/lib/redirect-rules.ts); see that file for how
// `:name` and a trailing `*` work.
import { ValidationError } from "../errors.js";

export type RedirectRule = { from: string; to: string };

export const MAX_REDIRECTS = 500;

const bad = (what: string): never => {
  throw new ValidationError(`site.yml: "redirects" ${what}`);
};

export function parseRedirects(value: unknown): RedirectRule[] {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return bad('must be a list of { from, to } pairs, for example "- from: /s/:section" then "  to: /series/:section".');
  if (value.length > MAX_REDIRECTS) return bad(`has ${value.length} rules; the limit is ${MAX_REDIRECTS}.`);
  const seen = new Set<string>();
  return value.map((raw, i) => {
    const n = `rule ${i + 1}`;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return bad(`${n} must be a { from, to } pair.`);
    const rule = raw as Record<string, unknown>;
    for (const key of Object.keys(rule)) if (key !== "from" && key !== "to") bad(`${n} has "${key}", which isn't used. Only "from" and "to" are.`);
    const { from, to } = rule;
    if (typeof from !== "string") return bad(`${n} needs a "from" (the old address, such as /s/guides).`);
    if (typeof to !== "string") return bad(`${n} needs a "to" (where it should go: an address starting with / or a full web address).`);
    if (!from.startsWith("/") || /[?#\s]/.test(from)) return bad(`${n}: "from" (${from}) must start with / and have no ?, # or spaces. Redirects match the address only, not what follows ? or #.`);
    if (from.replace(/\/+$/, "") === "") return bad(`${n}: "from" can't be / (the home page).`);
    const fromParts = from.replace(/\/+$/, "").split("/").slice(1);
    if (fromParts.some((p, j) => p === "*" && j !== fromParts.length - 1)) return bad(`${n}: * can only be the last part of "from" (${from}).`);
    if (fromParts.some((p) => p.includes("*") && p !== "*")) return bad(`${n}: * must stand on its own, as in /blog/* (${from}).`);
    const first = fromParts[0];
    if (first === "api" || first === "_next") return bad(`${n}: "from" (${from}) is a system address (${first}) that redirects can't take over.`);
    const web = /^https?:\/\/[^\s/]/i.test(to);
    if (!web && (!to.startsWith("/") || to.startsWith("//"))) return bad(`${n}: "to" (${to}) must start with / (one address on this site) or be a full web address starting with http:// or https://.`);
    if (/\s/.test(to)) return bad(`${n}: "to" (${to}) can't contain spaces.`);
    const names = new Set(fromParts.filter((p) => p.startsWith(":")).map((p) => p.slice(1)));
    if (fromParts[fromParts.length - 1] === "*") names.add("splat");
    for (const m of to.matchAll(/:([A-Za-z_][A-Za-z0-9_]*)/g)) {
      if (!names.has(m[1])) return bad(`${n}: "to" uses :${m[1]}, but "from" (${from}) has nothing called :${m[1]}.`);
    }
    if (from.replace(/\/+$/, "") === to.replace(/\/+$/, "")) return bad(`${n} sends ${from} to itself.`);
    const key = from.replace(/\/+$/, "");
    if (seen.has(key)) return bad(`has ${from} twice. The first rule wins, so the second would never work. Remove one.`);
    seen.add(key);
    return { from, to };
  });
}
