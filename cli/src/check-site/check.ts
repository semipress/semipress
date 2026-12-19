// cli/src/check-site/check.ts
// `semi check-site <address> --content-dir <path>`: asks the live address what a reader's
// browser would, to confirm a move to the writer's own domain worked: the posts load from
// this site (not the old one), old addresses go to the old site, and the settings agree.
import fs from "node:fs/promises";
import path from "node:path";
import yaml from "js-yaml";
import { UsageError } from "../errors.js";
import { parseFrontmatter } from "../content/frontmatter.js";
import { walkContent } from "../walk-content.js";

export type Check = { status: "ok" | "warn" | "fail"; what: string; fix: string };
export type CheckResult = { address: string; checks: Check[]; failed: number; warned: number };
export type CheckFlags = { help: boolean; json: boolean; address?: string; contentDir?: string };

export const CHECK_HELP = `semi check-site — check that your own address is serving your site

Usage:
  semi check-site <your site's address> --content-dir <path> [--json]

Asks the live address what a visitor's browser would: that it answers over a secure
connection, that a sample of your published posts load from this site (and the Markdown
version works), that an old address you don't have goes to your previous site, and that the
Site address in your settings matches. It only reads; it never changes anything.

Options:
  --content-dir <path>   Required. Your content folder (the one with site.yml).
  --json                 Print a single machine-readable JSON result.
  --help, -h             Show this help.

Example:
  npm run semi -- check-site https://yourname.com --content-dir ../content

Exit codes:
  0 nothing failed (warnings are optional things)   2 usage error   4 something failed`;

export function parseCheckArgs(args: string[]): CheckFlags {
  const flags: CheckFlags = { help: false, json: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--content-dir") {
      const v = args[++i];
      if (!v || v.startsWith("--")) throw new UsageError("--content-dir needs a value, such as --content-dir ~/my-publication");
      flags.contentDir = v;
    } else if (a.startsWith("-")) throw new UsageError(`Unknown option for semi check-site: ${a}. Run \`semi check-site --help\`.`);
    else if (flags.address) throw new UsageError(`semi check-site takes one address, but got a second: ${a}`);
    else flags.address = a;
  }
  if (flags.help) return flags;
  if (!flags.address) throw new UsageError("semi check-site needs your site's address, such as: semi check-site https://yourname.com --content-dir ~/my-publication");
  try {
    const u = new URL(flags.address);
    if (!/^https?:$/.test(u.protocol)) throw new Error();
  } catch {
    throw new UsageError(`"${flags.address}" isn't a web address. Use one starting with https://, such as https://yourname.com`);
  }
  if (!flags.contentDir) throw new UsageError("semi check-site needs --content-dir, such as --content-dir ~/my-publication");
  return flags;
}

/** The slugs of published, public posts, evenly sampled down to at most `n`. */
export async function sampleSlugs(contentDir: string, n: number): Promise<string[]> {
  const { posts } = await walkContent(contentDir);
  const slugs: string[] = [];
  for (const file of posts) {
    try {
      const { data } = parseFrontmatter(await fs.readFile(file, "utf8"));
      if (String(data.status ?? "draft") === "published" && data.audience !== "paid") slugs.push(String(data.slug ?? path.basename(path.dirname(file))));
    } catch {
      /* a post that can't be read isn't checked */
    }
  }
  slugs.sort();
  if (slugs.length <= n) return slugs;
  return Array.from({ length: n }, (_, i) => slugs[Math.round((i * (slugs.length - 1)) / (n - 1))]);
}

const PROBE = "/this-address-does-not-exist-semipress-check";

export async function checkSite(opts: { address: string; contentDir: string; sample?: number }, fetchImpl: typeof fetch = fetch): Promise<CheckResult> {
  const origin = new URL(opts.address).origin;
  const host = new URL(origin).host;
  const raw = await fs.readFile(path.join(opts.contentDir, "site.yml"), "utf8").catch(() => "");
  const site = (yaml.load(raw) ?? {}) as Record<string, unknown>;
  const previous = typeof site.previous_site_url === "string" ? site.previous_site_url.replace(/\/+$/, "") : null;
  const checks: Check[] = [];
  const add = (status: Check["status"], what: string, fix = "") => checks.push({ status, what, fix });
  const get = (p: string, base = origin) => fetchImpl(base + p, { redirect: "manual", signal: AbortSignal.timeout(20_000) });

  let home: Response;
  try {
    home = await get("/");
  } catch {
    add("fail", `${opts.address} doesn't answer`, "The address isn't reaching a website yet. Check that the DNS records at your domain's registrar match what your host asked for (they can take a few minutes, sometimes hours, to spread), that the domain is added to your site on the host, and that the host has finished issuing its security certificate.");
    return finish(opts.address, checks);
  }
  if (home.status >= 300 && home.status < 400) {
    const to = home.headers.get("location") ?? "";
    let toHost = "";
    try {
      toHost = new URL(to, origin).host;
    } catch {
      /* ignore */
    }
    if (toHost && toHost !== host) add("warn", `${opts.address} sends visitors on to ${toHost}`, "That may be fine (for example from the bare domain to www), but run this again on the address you want people to land on.");
    else add("ok", `${opts.address} answers`);
  } else if (home.status === 200) add("ok", `${opts.address} answers`);
  else add("fail", `${opts.address} answered with an error (${home.status})`, "Open it in a browser. If the host shows an error, check the site there; if it shows a login page, make the site public in the host's settings.");

  const slugs = await sampleSlugs(opts.contentDir, opts.sample ?? 10);
  let loaded: string | null = null; // the first post that loaded, used for the Markdown check
  for (const slug of slugs) {
    let res: Response | null = null;
    try {
      res = await get(`/p/${slug}`);
    } catch {
      /* reported below */
    }
    if (res?.status === 200) {
      add("ok", `/p/${slug} loads`);
      loaded ??= slug;
    }
    else if (res && res.status >= 300 && res.status < 400) add("fail", `/p/${slug} goes somewhere else (${res.headers.get("location") ?? res.status})`, "This site doesn't have that post yet, so it was sent on. Choose Update site in the Studio (or run semi publish), then check again.");
    else add("fail", `/p/${slug} doesn't load (${res ? res.status : "no answer"})`, "Choose Update site in the Studio (or run semi publish), wait a few minutes (pages refresh every five), then check again.");
  }
  if (loaded) {
    try {
      const md = await get(`/p/${loaded}.md`);
      if (md.status === 200 && /markdown/i.test(md.headers.get("content-type") ?? "")) add("ok", "the Markdown version of a post works");
      else add("fail", "the address isn't serving a Semipress site", "A post's Markdown version (/p/<slug>.md) should come back as Markdown. If it doesn't, the domain is probably still pointing at your old site: check the DNS records.");
    } catch {
      add("fail", "the Markdown version of a post didn't answer", "Check the address and try again in a few minutes.");
    }
  } else if (!slugs.length) add("warn", "no published posts to check", "Publish a post first (semi publish), then run this again.");

  try {
    const feed = await get("/feed");
    if (feed.status === 200) add("ok", "the feed works (/feed)");
    else add("warn", `the feed answered ${feed.status} (/feed)`, "Readers who follow your site in a feed reader would miss new posts.");
  } catch {
    add("warn", "the feed didn't answer (/feed)");
  }

  try {
    const probe = await get(PROBE);
    const to = probe.headers.get("location") ?? "";
    if (previous) {
      if (probe.status >= 300 && probe.status < 400 && to.startsWith(previous)) add("ok", `an address this site doesn't have goes to your old site (${previous})`);
      else add("fail", `an address this site doesn't have doesn't go to your old address (${previous})`, "Old links, such as Substack's /archive, would show an error. Set the Previous site address in the Studio's Site tab (General), choose Update site, and check again.");
    } else if (probe.status === 404) add("ok", "an address this site doesn't have shows a not-found page");
    else add("warn", `an address this site doesn't have answered ${probe.status}`, "A missing page should show a not-found page.");
  } catch {
    add("warn", "couldn't try an address this site doesn't have");
  }

  const siteUrl = typeof site.site_url === "string" ? site.site_url.replace(/\/+$/, "") : null;
  if (!siteUrl) add("warn", "the Site address isn't set in site.yml", "Set it in the Studio's Site tab (General) to this address, so links, the feed and search engines use it, then choose Update site.");
  else if (siteUrl !== origin) add("warn", `the Site address in site.yml (${siteUrl}) isn't the address you checked (${origin})`, "Once this is the real address, set it in the Studio's Site tab (General) and choose Update site.");
  else add("ok", "the Site address in site.yml matches");

  const other = host.startsWith("www.") ? host.slice(4) : `www.${host}`;
  try {
    const alt = await get("/", `${new URL(origin).protocol}//${other}`);
    if (alt.status >= 200 && alt.status < 400) add("ok", `${other} answers too`);
    else add("warn", `${other} answered with an error (${alt.status})`, "Visitors who type it that way would see an error. Add it as a domain on your host, with its own DNS record.");
  } catch {
    add("warn", `${other} doesn't answer`, "Visitors who type it that way would see an error. Add it as a domain on your host, with its own DNS record (a CNAME for www).");
  }
  return finish(opts.address, checks);
}

function finish(address: string, checks: Check[]): CheckResult {
  return { address, checks, failed: checks.filter((c) => c.status === "fail").length, warned: checks.filter((c) => c.status === "warn").length };
}

export async function runCheckCommand(args: string[]): Promise<void> {
  const flags = parseCheckArgs(args);
  if (flags.help) {
    console.log(CHECK_HELP);
    return;
  }
  const result = await checkSite({ address: flags.address!, contentDir: flags.contentDir! });
  if (flags.json) console.log(JSON.stringify({ ok: result.failed === 0, ...result }));
  else {
    for (const c of result.checks) {
      console.log(`${c.status === "ok" ? "✓" : c.status === "warn" ? "!" : "✗"} ${c.what}`);
      if (c.fix) console.log(`    ${c.fix}`);
    }
    console.log(result.failed ? `\n${result.failed} thing${result.failed === 1 ? "" : "s"} to fix.` : result.warned ? "\nNothing is broken; the ! lines are worth a look." : "\nAll good.");
  }
  if (result.failed) process.exitCode = 4;
}
