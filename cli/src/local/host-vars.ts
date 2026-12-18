// cli/src/local/host-vars.ts
// `semi host-vars <netlify|railway>`: gives the hosting service the site's two public
// Supabase values, read from web/.env.local, so the writer never copies them by hand
// and nothing secret passes through the chat. Only those two names are ever sent, and
// values never appear on a command line or in the output.
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { ConfigError, UsageError } from "../errors.js";
import { repoRoot } from "../extensions/paths.js";
import { readEnvValue } from "../supabase/env-edit.js";

export const HOST_VARS_HELP = `semi host-vars — give your hosting service the site's two public settings

Usage:
  semi host-vars netlify [--site <name>]
  semi host-vars railway [--service <name>]

Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY from web/.env.local and
sets them on the host you already signed in to and created the site on (see the
semipress-deploy skill). Nothing else is sent, and no value is printed.

Options:
  --site <name>      Netlify: the site to set them on (default: the one this folder is linked to).
  --service <name>   Railway: the service to set them on (default: web).
  --help, -h         Show this help.`;

export const PUBLIC_VARS = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY"] as const;

export type RunResult = { code: number; output: string };
export type Runner = (cmd: string, args: string[], opts: { stdin?: string }) => Promise<RunResult>;

export function realRunner(cmd: string, args: string[], opts: { stdin?: string }): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    // shell on Windows, where npx is a .cmd file; the arguments here are fixed words and file paths, never values.
    const win = process.platform === "win32";
    const quoted = win ? args.map((a) => (/[\s&|<>^"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)) : args; // a folder name with a space, in cmd.exe
    const child = spawn(cmd, quoted, { shell: win, stdio: ["pipe", "pipe", "pipe"] });
    let output = "";
    child.stdout.on("data", (d) => (output += d));
    child.stderr.on("data", (d) => (output += d));
    child.on("error", reject);
    child.on("close", (code) => resolve({ code: code ?? 1, output }));
    child.stdin.end(opts.stdin ?? "");
  });
}

export function readPublicVars(webEnv: string): Record<(typeof PUBLIC_VARS)[number], string> {
  const out = {} as Record<string, string>;
  for (const name of PUBLIC_VARS) {
    const v = readEnvValue(webEnv, name);
    if (!v || /your-project-ref/.test(v)) throw new ConfigError(`${name} isn't filled in web/.env.local yet. Finish the Supabase setup first (\`semi supabase create\`, or fill the file in).`);
    out[name] = v;
  }
  // The public key is never the secret one. Stop here if the wrong key was pasted: it would be published to every visitor.
  if (/^sb_secret_/.test(out.NEXT_PUBLIC_SUPABASE_ANON_KEY)) throw new ConfigError("NEXT_PUBLIC_SUPABASE_ANON_KEY in web/.env.local holds a SECRET key (it starts sb_secret_). Nothing was sent. Replace it with the publishable key (sb_publishable_...) and tell no one the secret key.");
  return out as Record<(typeof PUBLIC_VARS)[number], string>;
}

export async function setHostVars(host: string, opts: { site?: string; service?: string }, root: string, run: Runner = realRunner): Promise<string[]> {
  const webEnv = await fs.readFile(path.join(root, "web/.env.local"), "utf8").catch(() => {
    throw new ConfigError("web/.env.local doesn't exist yet. Run `npm run semi -- env` and fill it in first.");
  });
  const vars = readPublicVars(webEnv);
  const lines: string[] = [];
  if (host === "netlify") {
    // netlify env:import reads a file, so the values stay off the command line. The file holds only the two public values and is deleted straight away.
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "semipress-vars-"));
    const file = path.join(dir, "public.env");
    try {
      await fs.writeFile(file, PUBLIC_VARS.map((n) => `${n}=${vars[n]}`).join("\n") + "\n", { mode: 0o600 });
      const args = ["--yes", "netlify-cli", "env:import", file, "--filter", "@semipress/web", ...(opts.site ? ["--site", opts.site] : [])];
      const r = await run("npx", args, {});
      if (r.code !== 0) throw new ConfigError(`Netlify didn't take the settings. Is this folder linked to your site (did \`sites:create\` finish)? Netlify said:\n${r.output.trim().slice(-600)}`);
    } finally {
      await fs.rm(dir, { recursive: true, force: true });
    }
    lines.push(...PUBLIC_VARS.map((n) => `Set ${n} on Netlify`));
  } else if (host === "railway") {
    for (const name of PUBLIC_VARS) {
      const r = await run("npx", ["--yes", "@railway/cli", "variable", "set", name, "--stdin", "--service", opts.service ?? "web", "--skip-deploys"], { stdin: vars[name] });
      if (r.code !== 0) throw new ConfigError(`Railway didn't take ${name}. Is this folder linked to your project and does the service exist? Railway said:\n${r.output.trim().slice(-600)}`);
      lines.push(`Set ${name} on Railway`);
    }
  } else {
    throw new UsageError(`Unknown host: ${host}. Use netlify or railway (Vercel takes these in its own page; see the deploy skill).`);
  }
  return lines;
}

export async function runHostVars(args: string[], root = repoRoot(), run: Runner = realRunner): Promise<void> {
  const [host, ...rest] = args;
  if (!host || host === "--help" || host === "-h") {
    console.log(HOST_VARS_HELP);
    return;
  }
  const opts: { site?: string; service?: string } = {};
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === "--site" || rest[i] === "--service") {
      const v = rest[++i];
      if (!v) throw new UsageError(`${rest[i - 1]} needs a value.`);
      opts[rest[i - 1] === "--site" ? "site" : "service"] = v;
    } else throw new UsageError(`Unknown option: ${rest[i]}. Run \`semi host-vars --help\`.`);
  }
  console.log((await setHostVars(host, opts, root, run)).join("\n"));
}
