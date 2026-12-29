// cli/src/sync/analytics.ts
// The `analytics` setting in site.yml: which cookieless reader-analytics tool
// the site loads, and the writer's id with it. The site builds the script tag
// itself from these values (web/lib/analytics.ts), so site.yml never holds raw
// script code.
import { ValidationError } from "../errors.js";

export const ANALYTICS_PROVIDERS = ["plausible", "umami", "fathom", "simple-analytics", "cloudflare"] as const;
export type AnalyticsProvider = (typeof ANALYTICS_PROVIDERS)[number];
export type Analytics = { provider: AnalyticsProvider; id?: string; script_url?: string };

// Providers that need the writer's own id (a domain, a site id or a token);
// Simple Analytics knows the site from the page's address.
const NEEDS_ID: Record<AnalyticsProvider, boolean> = {
  plausible: true,
  umami: true,
  fathom: true,
  "simple-analytics": false,
  cloudflare: true,
};
// Providers the writer can run themselves, loaded from their own address.
const SELF_HOSTABLE = new Set<AnalyticsProvider>(["plausible", "umami"]);
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

const bad = (message: string) => new ValidationError(`Invalid "analytics" in site.yml (${message})`);

// Returns the cleaned setting, or null when there is none. Throws a
// ValidationError that names what to fix.
export function parseAnalytics(value: unknown): Analytics | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "object" || Array.isArray(value)) {
    throw bad(`expected a mapping like "provider: plausible" and "id: example.com"`);
  }
  const { provider, id, script_url, ...rest } = value as Record<string, unknown>;
  const extra = Object.keys(rest);
  if (extra.length) throw bad(`unknown ${extra.length === 1 ? "key" : "keys"} ${extra.map((k) => `"${k}"`).join(", ")}; use provider, id and script_url`);
  if (typeof provider !== "string" || !(ANALYTICS_PROVIDERS as readonly string[]).includes(provider)) {
    throw bad(`"provider" must be one of ${ANALYTICS_PROVIDERS.join(", ")}`);
  }
  const p = provider as AnalyticsProvider;
  const out: Analytics = { provider: p };
  if (NEEDS_ID[p]) {
    if (typeof id !== "string" || !id.trim()) throw bad(`${p} needs an "id" (see your ${p} dashboard)`);
  }
  if (id !== undefined && id !== null) {
    if (typeof id !== "string" || !ID_RE.test(id.trim())) {
      throw bad(`"id" may only hold letters, digits, dots, dashes and underscores, and no spaces`);
    }
    if (NEEDS_ID[p]) out.id = id.trim();
  }
  if (script_url !== undefined && script_url !== null) {
    if (!SELF_HOSTABLE.has(p)) throw bad(`"script_url" is only for ${[...SELF_HOSTABLE].join(" and ")}`);
    let url: URL;
    try {
      url = new URL(String(script_url));
    } catch {
      throw bad(`"script_url" must be a full https address, such as https://stats.example.com/script.js`);
    }
    if (url.protocol !== "https:" || url.username || url.password || url.hash) {
      throw bad(`"script_url" must be a plain https address (no sign-in details)`);
    }
    out.script_url = url.toString();
  }
  return out;
}
