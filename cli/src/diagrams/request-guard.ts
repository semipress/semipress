// cli/src/diagrams/request-guard.ts
// What a diagram may load while it is rendered. A diagram is HTML, and it can
// come from Claude (which reads post text that may carry instructions) or from
// someone else's content folder. Left alone, its page could frame any local
// file (cli/.env, say) into the picture that is then published, or call
// services on the writer's computer. So it may load only its own folder, data
// and blob URIs, and public https addresses (fonts, the mermaid library).
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { BrowserContext } from "playwright";

// Dotted-quad and single-number IPv4 hosts that aren't on the public internet.
function privateIPv4(host: string): boolean {
  let parts: number[] | null = null;
  if (/^\d+$/.test(host)) {
    const n = Number(host);
    if (n > 0xffffffff) return true; // not a real address; refuse
    parts = [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  } else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    parts = host.split(".").map(Number);
  }
  if (!parts) return false;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) // carrier-grade NAT
  );
}

function privateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[")) return true; // any IPv6 literal: refuse rather than parse
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".lan")) return true;
  if (!host.includes(".") && !/^\d+$/.test(host)) return true; // a bare name like "printer"
  return privateIPv4(host);
}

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
      return !privateHost(url.hostname);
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

/** Applies the rule to every request the page makes, including frames and redirects. */
export async function guardContext(context: BrowserContext, diagramFile: string): Promise<void> {
  const dir = path.dirname(path.resolve(diagramFile));
  await context.route("**/*", async (route) => {
    if (await requestAllowed(route.request().url(), dir)) await route.continue();
    else await route.abort("blockedbyclient");
  });
}
