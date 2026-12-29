// The reader-analytics script for a site.yml `analytics` setting. The sync has
// already validated the values; they are checked again here, because the
// database is the only thing between them and a <script> tag on every page.
export type AnalyticsSetting = { provider: string; id?: string | null; script_url?: string | null };

export type AnalyticsScript = { src: string; attrs: Record<string, string> };

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

function httpsUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.toString() : null;
  } catch {
    return null;
  }
}

// null when there is no setting or it can't be used.
export function analyticsScript(setting: AnalyticsSetting | null | undefined): AnalyticsScript | null {
  if (!setting) return null;
  const id = setting.id && ID_RE.test(setting.id) ? setting.id : null;
  const own = httpsUrl(setting.script_url);
  switch (setting.provider) {
    case "plausible":
      return id ? { src: own ?? "https://plausible.io/js/script.js", attrs: { "data-domain": id } } : null;
    case "umami":
      return id ? { src: own ?? "https://cloud.umami.is/script.js", attrs: { "data-website-id": id } } : null;
    case "fathom":
      return id ? { src: "https://cdn.usefathom.com/script.js", attrs: { "data-site": id } } : null;
    case "simple-analytics":
      return { src: "https://scripts.simpleanalyticscdn.com/latest.js", attrs: {} };
    case "cloudflare":
      return id ? { src: "https://static.cloudflareinsights.com/beacon.min.js", attrs: { "data-cf-beacon": JSON.stringify({ token: id }) } } : null;
    default:
      return null;
  }
}
