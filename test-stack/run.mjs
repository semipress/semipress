#!/usr/bin/env node
// test-stack/run.mjs
// Starts the test stack, runs a command with its environment, stops the stack.
//   node test-stack/run.mjs -- npm test -w @semipress/web
//   node test-stack/run.mjs --no-rest -- npm run semi -- doctor
import { spawn } from "node:child_process";
import { startStack, REPO_ROOT } from "./stack.mjs";

const argv = process.argv.slice(2);
const split = argv.indexOf("--");
const flags = split === -1 ? argv : argv.slice(0, split);
const command = split === -1 ? [] : argv.slice(split + 1);
const rest = !flags.includes("--no-rest");

if (!command.length) {
  console.error("Usage: node test-stack/run.mjs [--no-rest] -- <command...>");
  process.exit(2);
}

const pgUrl = process.env.SEMIPRESS_TEST_PG_URL;
if (!pgUrl) {
  console.error(
    "Set SEMIPRESS_TEST_PG_URL to a Postgres on this computer, for example postgres://postgres:pw@127.0.0.1:5432/postgres.\nThe stack creates a throwaway database there and drops it afterwards; it never touches your other databases. See test-stack/README.md.",
  );
  process.exit(2);
}

let stack;
try {
  stack = await startStack({ pgUrl, postgrestBin: process.env.POSTGREST_BIN, rest, log: (m) => console.error(`[test-stack] ${m}`) });
} catch (err) {
  console.error(`[test-stack] ${err.message}`);
  process.exit(1);
}

let code = 1;
const stop = async () => {
  await stack.stop();
};
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => stop().finally(() => process.exit(130)));
try {
  code = await new Promise((resolve) => {
    const child = spawn(command[0], command.slice(1), { cwd: REPO_ROOT, env: { ...process.env, ...stack.env }, stdio: "inherit" });
    child.on("close", (c) => resolve(c ?? 1));
  });
} finally {
  await stop();
}
process.exit(code);
