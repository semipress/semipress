// cli/src/update/update.ts
// `semi update`: bring this copy of Semipress up to date with GitHub, safely.
// Only fast-forwards (never overwrites changes the writer made to Semipress itself),
// then installs what changed and runs `semi migrate`. See
// docs/specs/2026-12-11-guided-setup-design.md.
import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { npmCommand } from "../local/npm-command.js";
import { ConfigError, NetworkError, UsageError, ValidationError } from "../errors.js";

export type Runner = (cmd: string, args: string[], cwd: string) => Promise<{ code: number; out: string }>;

export const defaultRunner: Runner = (cmd0, args0, cwd) =>
  new Promise((resolve) => {
    const { cmd, args } = cmd0 === "npm" ? npmCommand(args0) : { cmd: cmd0, args: args0 };
    execFile(cmd, args, { cwd, maxBuffer: 32 * 1024 * 1024 }, (err, stdout, stderr) => {
      const code = err ? (typeof (err as NodeJS.ErrnoException).code === "number" ? ((err as unknown as { code: number }).code) : 1) : 0;
      resolve({ code, out: `${stdout}${stderr}` });
    });
  });

export type UpdateCheck = {
  state: "up-to-date" | "behind" | "ahead" | "diverged";
  behind: number;
  ahead: number;
  upstream: string;
  /** What's new, newest first (at most 20 lines). */
  changes: string[];
  latestRelease?: string;
};

export type UpdateResult = {
  updated: boolean;
  check: UpdateCheck;
  installed: boolean;
  migrated: boolean;
  migrateOutput?: string;
};

export type UpdateFlags = { help: boolean; json: boolean; check: boolean };

export function parseUpdateArgs(args: string[]): UpdateFlags {
  const flags: UpdateFlags = { help: false, json: false, check: false };
  for (const a of args) {
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--check") flags.check = true;
    else throw new UsageError(`Unknown option for semi update: ${a}. Run \`semi update --help\`.`);
  }
  return flags;
}

async function git(run: Runner, cwd: string, ...args: string[]): Promise<string> {
  const r = await run("git", args, cwd);
  if (r.code !== 0) throw Object.assign(new Error(r.out.trim()), { gitFailed: true });
  return r.out.trim();
}

const NOT_GIT =
  "This copy of Semipress wasn't downloaded with Git, so it can't update itself. Download Semipress again with `git clone https://github.com/semipress/semipress.git` and copy your cli/.env and web/.env.local files across.";

export async function checkUpdate(root: string, run: Runner = defaultRunner): Promise<UpdateCheck> {
  try {
    // The folder must be a Git copy in its own right, not a folder inside someone else's repository.
    const top = await git(run, root, "rev-parse", "--show-toplevel");
    if ((await fs.realpath(top)) !== (await fs.realpath(root))) throw new Error("inside another repository");
  } catch {
    throw new ConfigError(NOT_GIT);
  }
  let upstream: string;
  try {
    upstream = await git(run, root, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{u}");
  } catch {
    try {
      await git(run, root, "rev-parse", "--verify", "-q", "origin/main");
      upstream = "origin/main";
    } catch {
      throw new ConfigError(NOT_GIT);
    }
  }
  const remote = upstream.split("/")[0];
  const fetched = await run("git", ["fetch", "-q", remote], root);
  if (fetched.code !== 0) throw new NetworkError(`Couldn't reach GitHub to look for updates. Check your internet connection and try again.\n${fetched.out.trim()}`);
  const [ahead, behind] = (await git(run, root, "rev-list", "--left-right", "--count", `HEAD...${upstream}`)).split(/\s+/).map(Number);
  const state: UpdateCheck["state"] = behind > 0 && ahead > 0 ? "diverged" : behind > 0 ? "behind" : ahead > 0 ? "ahead" : "up-to-date";
  const changes = behind > 0 ? (await git(run, root, "log", "--format=%s", "-n", "20", `HEAD..${upstream}`)).split("\n").filter(Boolean) : [];
  let latestRelease: string | undefined;
  try {
    latestRelease = (await git(run, root, "describe", "--tags", "--abbrev=0", upstream)) || undefined;
  } catch {
    /* no releases yet */
  }
  return { state, behind, ahead, upstream, changes, ...(latestRelease ? { latestRelease } : {}) };
}

export async function applyUpdate(root: string, run: Runner = defaultRunner): Promise<UpdateResult> {
  const check = await checkUpdate(root, run);
  const none = { updated: false, check, installed: false, migrated: false };
  if (check.state === "up-to-date" || check.state === "ahead") return none;
  if (check.state === "diverged") {
    throw new ValidationError(
      "You've made your own changes to Semipress's code, and so has the update, so they can't be combined automatically. Nothing was changed. Ask Claude to help you bring them together, or keep your changes in your content folder or an extension, which updates never touch.",
    );
  }
  const dirty = (await git(run, root, "status", "--porcelain", "--untracked-files=no")).split("\n").filter(Boolean).map((l) => l.replace(/^\s*\S+\s+/, ""));
  if (dirty.length) {
    throw new ValidationError(
      `You've changed Semipress's own files (${dirty.slice(0, 5).join(", ")}${dirty.length > 5 ? ", ..." : ""}), and an update would overwrite or tangle with them. Nothing was changed. Ask Claude to help you save or undo those changes first.`,
    );
  }
  const before = await git(run, root, "rev-parse", "HEAD");
  try {
    await git(run, root, "merge", "--ff-only", check.upstream);
  } catch (err) {
    throw new ValidationError(`The update couldn't be applied, so nothing was changed. This usually means a file you added yourself has the same name as one in the update. Ask Claude to help you move yours aside.\n${(err as Error).message}`);
  }
  const changed = (await git(run, root, "diff", "--name-only", `${before}..HEAD`)).split("\n");
  let installed = false;
  if (changed.some((f) => ["package.json", "package-lock.json"].includes(path.basename(f)))) {
    const ci = await run("npm", ["ci"], root);
    if (ci.code !== 0) throw new ConfigError(`Semipress's files are updated, but installing its packages failed:\n${ci.out.trim().split("\n").slice(-12).join("\n")}\nRun \`npm ci\` again once that's fixed.`);
    installed = true;
  }
  const mig = await run("npm", ["run", "semi", "--", "migrate"], root);
  return { updated: true, check, installed, migrated: mig.code === 0, ...(mig.code === 0 ? {} : { migrateOutput: mig.out.trim().split("\n").slice(-8).join("\n") }) };
}
