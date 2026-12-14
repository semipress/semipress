// cli/src/update/command.ts
// `semi update`: flags and output.
import { repoRoot } from "../extensions/paths.js";
import { applyUpdate, checkUpdate, parseUpdateArgs, type UpdateCheck, type UpdateResult } from "./update.js";

export const UPDATE_HELP = `semi update — bring Semipress up to date

Usage:
  semi update [--check] [--json]

Looks for a newer Semipress on GitHub. With --check it only tells you what's new and
changes nothing. Without it, it updates Semipress's own files (never your writing,
your settings or your keys), installs anything new it needs, and brings your database up to date
with \`semi migrate\`. It only ever fast-forwards: if you've changed Semipress's own
code, or those files have edits in them, it stops and changes nothing.

Options:
  --check      Only look; change nothing.
  --json       Print a single machine-readable JSON result.
  --help, -h   Show this help.

After an update, restart the site and the Studio if they're running, then run
\`semi doctor\`.

Example:
  npm run semi -- update --check

Exit codes:
  0 success (including "already up to date")   2 usage error
  3 your own changes are in the way   4 not a Git copy of Semipress, or install failed   5 couldn't reach GitHub`;

export function formatCheck(c: UpdateCheck): string[] {
  if (c.state === "up-to-date") return ["Semipress is up to date."];
  if (c.state === "ahead") return ["Nothing to update: this copy has changes of its own and no newer ones from GitHub."];
  if (c.state === "diverged") return [`An update is available (${c.behind} changes), but you've also changed Semipress's own code, so it can't be applied automatically. Ask Claude to help you bring them together.`];
  const lines = [`An update is available: ${c.behind} ${c.behind === 1 ? "change" : "changes"}${c.latestRelease ? ` (latest release ${c.latestRelease})` : ""}.`];
  for (const s of c.changes) lines.push(`  - ${s}`);
  if (c.behind > c.changes.length) lines.push(`  ...and ${c.behind - c.changes.length} more.`);
  lines.push("", "Run `semi update` to install it. Your writing, settings and keys aren't touched.");
  return lines;
}

export function formatResult(r: UpdateResult): string[] {
  if (!r.updated) return formatCheck(r.check);
  const lines = [`Updated Semipress (${r.check.behind} ${r.check.behind === 1 ? "change" : "changes"}).`];
  if (r.installed) lines.push("Installed the packages it needs.");
  if (r.migrated) lines.push("Your database is up to date.");
  else lines.push("! Your database could not be updated yet:", ...(r.migrateOutput ?? "").split("\n").map((l) => `    ${l}`), "  Fix that, then run `semi migrate`.");
  lines.push("", "Next: restart the site and the Studio if they're running, then run `semi doctor`.");
  return lines;
}

export async function runUpdateCommand(args: string[]): Promise<void> {
  const flags = parseUpdateArgs(args);
  if (flags.help) {
    console.log(UPDATE_HELP);
    return;
  }
  const root = repoRoot();
  if (flags.check) {
    const check = await checkUpdate(root);
    if (flags.json) console.log(JSON.stringify({ ok: true, command: "update", check: true, ...check }));
    else for (const l of formatCheck(check)) console.log(l);
    return;
  }
  const result = await applyUpdate(root);
  if (flags.json) console.log(JSON.stringify({ ok: true, command: "update", ...result }));
  else for (const l of formatResult(result)) console.log(l);
}
