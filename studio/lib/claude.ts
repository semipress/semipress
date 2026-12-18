// Headless Claude Code on the author's machine, with the author's own Claude
// plan (no API key) and no tools, so it can only answer: the Studio writes
// any files itself. Shared by Suggest metadata and Make diagram.
//
// "No tools" takes two flags. `--tools ""` removes Claude Code's built-in
// tools, but the writer's own MCP servers and connected services (Drive,
// Gmail, a design app...) would still be offered to the model, and the text
// it reads (a post, a page imported from the web) can carry instructions.
// `--strict-mcp-config` with an empty config loads none of them.
import { execFile } from "node:child_process";
import { StudioError } from "./errors";
import { childEnv } from "./child-env";

export class ClaudeUnavailableError extends StudioError {
  constructor(message: string) {
    super(message, 503);
  }
}

// The structured answer from `claude -p --output-format json --json-schema`.
export function parseStructuredOutput(stdout: string): unknown {
  let outer: { is_error?: boolean; result?: unknown; structured_output?: unknown };
  try {
    outer = JSON.parse(stdout);
  } catch {
    throw new Error("Claude Code returned output that isn't JSON");
  }
  if (outer?.is_error) throw new Error(`Claude Code reported an error: ${String(outer.result ?? "unknown error")}`);
  let value = outer?.structured_output;
  if (value === undefined && typeof outer?.result === "string") {
    try {
      value = JSON.parse(outer.result);
    } catch {
      throw new Error("Claude Code's answer wasn't the expected JSON");
    }
  }
  return value;
}

export type RunOptions = { bin?: string; timeoutMs?: number; signal?: AbortSignal; feature?: string };

export function claudeArgs(prompt: string, schema: object, safeMode: boolean): string[] {
  return [
    "-p",
    prompt,
    "--output-format",
    "json",
    "--json-schema",
    JSON.stringify(schema),
    "--no-session-persistence",
    "--tools",
    "",
    "--strict-mcp-config",
    "--mcp-config",
    JSON.stringify({ mcpServers: {} }),
    // Also switches off the writer's hooks, plugins, skills and CLAUDE.md for
    // this call: it only has to answer. Newer versions of Claude Code only.
    ...(safeMode ? ["--safe-mode"] : []),
  ];
}

// A command that is a Node script (the tests' stand-in for `claude`) is run with
// Node, because Windows can't run a bare .mjs file the way macOS and Linux can.
function launch(bin: string, args: string[]): [string, string[]] {
  return /\.[cm]?js$/.test(bin) ? [process.execPath, [bin, ...args]] : [bin, args];
}

const safeModeSupport = new Map<string, Promise<boolean>>();

function supportsSafeMode(bin: string): Promise<boolean> {
  let known = safeModeSupport.get(bin);
  if (!known) {
    known = new Promise<boolean>((resolve) =>
      execFile(...launch(bin, ["--help"]), { timeout: 10_000, maxBuffer: 1024 * 1024, env: childEnv() }, (err, stdout) => resolve(!err && stdout.includes("--safe-mode"))),
    );
    safeModeSupport.set(bin, known);
  }
  return known;
}

export async function runClaude(prompt: string, schema: object, opts: RunOptions = {}): Promise<string> {
  const bin = opts.bin ?? process.env.STUDIO_CLAUDE_BIN ?? "claude";
  const args = claudeArgs(prompt, schema, await supportsSafeMode(bin));
  return new Promise((resolve, reject) => {
    const [file, fileArgs] = launch(bin, args);
    execFile(
      file,
      fileArgs,
      { timeout: opts.timeoutMs ?? 180_000, maxBuffer: 20 * 1024 * 1024, signal: opts.signal, env: childEnv() },
      (err, stdout, stderr) => {
        if (!err) return resolve(stdout);
        const e = err as NodeJS.ErrnoException & { killed?: boolean };
        if (e.code === "ENOENT") {
          return reject(
            new ClaudeUnavailableError(`Claude Code isn't installed: no \`claude\` command was found. Install it to use ${opts.feature ?? "this"}.`),
          );
        }
        if (e.name === "AbortError" || opts.signal?.aborted) return reject(new StudioError("Cancelled.", 499));
        if (e.killed) return reject(new Error("Claude Code took too long and was stopped. Try again."));
        try {
          parseStructuredOutput(stdout); // surfaces Claude's own error message when there is one
        } catch (parsed) {
          if ((parsed as Error).message.startsWith("Claude Code reported")) return reject(parsed);
        }
        reject(new Error(`Claude Code failed: ${(stderr || stdout || e.message).trim().slice(0, 500)}`));
      },
    );
  });
}

export function isClaudeAvailable(bin = process.env.STUDIO_CLAUDE_BIN ?? "claude"): Promise<boolean> {
  return new Promise((resolve) => execFile(...launch(bin, ["--version"]), { timeout: 10_000, env: childEnv() }, (err) => resolve(!err)));
}
