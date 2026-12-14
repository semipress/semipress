// cli/test/update.test.ts
// `semi update`: real Git repositories in a temp folder; npm and Semipress commands are faked.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { checkUpdate, applyUpdate, parseUpdateArgs, type Runner } from "../src/update/update.js";
import { ConfigError, UsageError, ValidationError } from "../src/errors.js";

const exec = promisify(execFile);
const git = (cwd: string, ...args: string[]) =>
  exec("git", ["-c", "user.name=T", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { cwd }).then((r) => r.stdout.trim());

async function repos() {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "semi-update-"));
  const origin = path.join(base, "origin.git");
  const work = path.join(base, "work");
  const user = path.join(base, "user");
  await exec("git", ["init", "-q", "--bare", "-b", "main", origin]);
  await exec("git", ["clone", "-q", origin, work]);
  await fs.writeFile(path.join(work, "a.txt"), "one");
  await git(work, "add", "-A");
  await git(work, "commit", "-q", "-m", "first");
  await git(work, "push", "-q", "origin", "HEAD:main");
  await exec("git", ["clone", "-q", origin, user]);
  const publish = async (file: string, text: string, message: string) => {
    await fs.writeFile(path.join(work, file), text);
    await git(work, "add", "-A");
    await git(work, "commit", "-q", "-m", message);
    await git(work, "push", "-q", "origin", "HEAD:main");
  };
  return { base, origin, work, user, publish };
}

function runner(log: string[], overrides: Record<string, { code: number; out?: string }> = {}): Runner {
  return async (cmd, args, cwd) => {
    const line = `${cmd} ${args.join(" ")}`;
    if (cmd === "git") {
      try {
        return { code: 0, out: (await exec("git", args, { cwd })).stdout };
      } catch (e: any) {
        return { code: typeof e.code === "number" ? e.code : 1, out: String(e.stderr || e.message) };
      }
    }
    log.push(line);
    return { out: "", ...(overrides[line] ?? { code: 0 }) };
  };
}

test("up to date: says so and changes nothing", async () => {
  const { user } = await repos();
  const check = await checkUpdate(user, runner([]));
  assert.equal(check.state, "up-to-date");
  assert.equal(check.behind, 0);
});

test("behind: lists what's new, and --check changes nothing", async () => {
  const { user, publish } = await repos();
  await publish("b.txt", "two", "Add the thing");
  await publish("c.txt", "three", "Fix the other thing");
  const check = await checkUpdate(user, runner([]));
  assert.equal(check.state, "behind");
  assert.equal(check.behind, 2);
  assert.deepEqual(check.changes, ["Fix the other thing", "Add the thing"]);
  await assert.rejects(fs.access(path.join(user, "b.txt")));
});

test("applies an update: fast-forwards, then migrates, and skips npm ci when dependencies didn't change", async () => {
  const { user, publish } = await repos();
  await publish("b.txt", "two", "Add the thing");
  const log: string[] = [];
  const result = await applyUpdate(user, runner(log));
  assert.equal(result.updated, true);
  assert.equal(await fs.readFile(path.join(user, "b.txt"), "utf8"), "two");
  assert.deepEqual(log, ["npm run semi -- migrate"]);
  assert.equal(result.migrated, true);
});

test("runs npm ci first when package files changed", async () => {
  const { user, publish } = await repos();
  await publish("package-lock.json", "{}", "Update dependencies");
  const log: string[] = [];
  await applyUpdate(user, runner(log));
  assert.deepEqual(log, ["npm ci", "npm run semi -- migrate"]);
});

test("a failed migration is reported, not hidden, and the files stay updated", async () => {
  const { user, publish } = await repos();
  await publish("b.txt", "two", "Add the thing");
  const log: string[] = [];
  const result = await applyUpdate(user, runner(log, { "npm run semi -- migrate": { code: 4, out: "Error: SUPABASE_DB_URL isn't set" } }));
  assert.equal(result.updated, true);
  assert.equal(result.migrated, false);
  assert.match(result.migrateOutput ?? "", /SUPABASE_DB_URL/);
});

test("refuses when Semipress's own files have been changed by hand, and changes nothing", async () => {
  const { user, publish } = await repos();
  await publish("b.txt", "two", "Add the thing");
  await fs.writeFile(path.join(user, "a.txt"), "edited by me");
  await assert.rejects(applyUpdate(user, runner([])), (e: Error) => e instanceof ValidationError && /changed .*a\.txt/s.test(e.message));
  await assert.rejects(fs.access(path.join(user, "b.txt")));
});

test("refuses when the writer has their own commits as well (cannot fast-forward)", async () => {
  const { user, publish } = await repos();
  await fs.writeFile(path.join(user, "mine.txt"), "x");
  await git(user, "add", "-A");
  await git(user, "commit", "-q", "-m", "my own feature");
  await publish("b.txt", "two", "Add the thing");
  const check = await checkUpdate(user, runner([]));
  assert.equal(check.state, "diverged");
  await assert.rejects(applyUpdate(user, runner([])), (e: Error) => e instanceof ValidationError && /your own changes/.test(e.message));
});

test("local commits only: nothing to update", async () => {
  const { user } = await repos();
  await fs.writeFile(path.join(user, "mine.txt"), "x");
  await git(user, "add", "-A");
  await git(user, "commit", "-q", "-m", "my own feature");
  assert.equal((await checkUpdate(user, runner([]))).state, "ahead");
});

test("a folder that isn't a Git copy of Semipress says so", async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "semi-update-nogit-"));
  await assert.rejects(checkUpdate(dir, runner([])), (e: Error) => e instanceof ConfigError && /downloaded with Git/.test(e.message));
});

test("parses flags", () => {
  assert.deepEqual(parseUpdateArgs(["--check", "--json"]), { help: false, json: true, check: true });
  assert.throws(() => parseUpdateArgs(["--bogus"]), UsageError);
});

test("a Semipress folder inside someone else's Git repository is not treated as a Git copy", async () => {
  const { base } = await repos();
  const inner = path.join(base, "user", "not-semipress");
  await fs.mkdir(inner, { recursive: true });
  await assert.rejects(checkUpdate(inner, runner([])), (e: Error) => e instanceof ConfigError && /downloaded with Git/.test(e.message));
});

test("an update blocked by one of the writer's own untracked files says so in plain words", async () => {
  const { user, publish } = await repos();
  await fs.writeFile(path.join(user, "b.txt"), "mine, not tracked");
  await publish("b.txt", "two", "Add the thing");
  await assert.rejects(applyUpdate(user, runner([])), (e: Error) => e instanceof ValidationError && /nothing was changed/.test(e.message) && /same name/.test(e.message));
});
