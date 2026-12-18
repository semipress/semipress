// cli/src/local/env-files.ts
// `semi env`: creates cli/.env and web/.env.local from their examples, without ever
// overwriting one that exists, and can open them for the writer to fill in.
import fs from "node:fs/promises";
import path from "node:path";
import { repoRoot } from "../extensions/paths.js";
import { UsageError } from "../errors.js";
import { openTarget } from "./open.js";

export const ENV_HELP = `semi env — create your two settings files, ready to fill in

Usage:
  semi env [--open]

Creates cli/.env (for the semi command and the Studio) and web/.env.local (for the
website) from the examples next to them. A file that already exists is never
touched. With --open, opens both in a plain text editor (TextEdit on a Mac, Notepad
on Windows) so you can paste your Supabase values in.

Options:
  --open       Open both files in a plain text editor.
  --help, -h   Show this help.

Example:
  npm run semi -- env --open`;

export const ENV_FILES = [
  { example: "cli/.env.example", target: "cli/.env" },
  { example: "web/.env.example", target: "web/.env.local" },
];

export type EnvResult = { path: string; created: boolean }[];

export async function createEnvFiles(root: string): Promise<EnvResult> {
  const out: EnvResult = [];
  for (const { example, target } of ENV_FILES) {
    const to = path.join(root, target);
    // "wx" fails if the file exists, so a real .env can never be overwritten.
    const created = await fs.copyFile(path.join(root, example), to, fs.constants.COPYFILE_EXCL).then(() => true, (err) => {
      if (err.code === "EEXIST") return false;
      throw err;
    });
    out.push({ path: target, created });
  }
  return out;
}

export async function runEnvCommand(args: string[], root = repoRoot()): Promise<void> {
  if (args.includes("--help") || args.includes("-h")) {
    console.log(ENV_HELP);
    return;
  }
  const unknown = args.find((a) => a !== "--open");
  if (unknown) throw new UsageError(`Unknown option for env: ${unknown}. Run \`semi env --help\`.`);
  for (const r of await createEnvFiles(root)) {
    console.log(r.created ? `Created ${r.path}` : `${r.path} already exists, left as it is`);
  }
  if (args.includes("--open")) {
    for (const { target } of ENV_FILES) openTarget(path.join(root, target));
  }
}
