// cli/src/diagrams/request-guard.ts
// What a diagram may load while it is rendered. A diagram is HTML, and it can
// come from Claude (which reads post text that may carry instructions) or from
// someone else's content folder. Left alone, its page could frame any local
// file (cli/.env, say) into the picture that is then published, or call
// services on the writer's computer. So it may load only its own folder, data
// and blob URIs, and a short list of font and library hosts over https.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { BrowserContext } from "playwright";

// The only outside addresses a diagram may load: the font hosts and the CDNs
// diagrams take libraries from (mermaid for ER diagrams). A list, not "any
// public address": a redirect or a public name that points at this computer
// is never consulted again after the first request, so a list of hosts we
// trust is the only safe rule.
export const ALLOWED_HOSTS = new Set([
  "fonts.googleapis.com",
  "fonts.gstatic.com",
  "esm.sh",
  "cdn.jsdelivr.net",
  "cdnjs.cloudflare.com",
  "unpkg.com",
]);

export async function requestAllowed(rawUrl: string, diagramDir: string): Promise<boolean> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return false;
  }
  switch (url.protocol) {
    case "data:":
    case "blob:":
    case "about:":
      return true;
    case "https:":
      return ALLOWED_HOSTS.has(url.hostname.toLowerCase()) && !url.username && !url.password;
    case "file:": {
      let file: string;
      try {
        file = fileURLToPath(url);
      } catch {
        return false;
      }
      try {
        // Real paths, so a symlink in the folder can't lead out of it.
        const realDir = await fs.realpath(diagramDir);
        const real = await fs.realpath(file);
        return real === realDir || real.startsWith(realDir + path.sep);
      } catch {
        return false;
      }
    }
    default:
      return false;
  }
}

/** Applies the rule to every request the page makes, including frames, and closes every WebSocket (which request routing never sees). */
export async function guardContext(context: BrowserContext, diagramFile: string): Promise<void> {
  const dir = path.dirname(path.resolve(diagramFile));
  await context.routeWebSocket(/.*/, (ws) => {
    void ws.close();
  });
  await context.route("**/*", async (route) => {
    if (await requestAllowed(route.request().url(), dir)) await route.continue();
    else await route.abort("blockedbyclient");
  });
}
