import { test } from "node:test";
import assert from "node:assert/strict";
import { npmCommand } from "../src/local/npm-command.ts";

const WIN_NODE = "C:\\Program Files\\nodejs\\node.exe";
const WIN_CLI = "C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js";

test("on Mac and Linux npm runs as itself", () => {
  assert.deepEqual(npmCommand(["ci"], { platform: "darwin", env: {}, execPath: "/usr/bin/node", exists: () => false }), { cmd: "npm", args: ["ci"] });
});

test("on Windows, npm runs through Node using the npm that started us", () => {
  const cli = "C:\\Users\\a\\AppData\\Roaming\\npm\\node_modules\\npm\\bin\\npm-cli.js";
  const got = npmCommand(["ci"], { platform: "win32", env: { npm_execpath: cli }, execPath: WIN_NODE, exists: () => true });
  assert.deepEqual(got, { cmd: WIN_NODE, args: [cli, "ci"] });
});

test("on Windows with no npm_execpath, it finds npm next to Node", () => {
  const got = npmCommand(["install", "left-pad"], { platform: "win32", env: {}, execPath: WIN_NODE, exists: (p) => p === WIN_CLI });
  assert.deepEqual(got, { cmd: WIN_NODE, args: [WIN_CLI, "install", "left-pad"] });
});

test("on Windows, an npm_execpath that isn't npm's own script is ignored", () => {
  const got = npmCommand(["ci"], { platform: "win32", env: { npm_execpath: "C:\\yarn\\yarn.js" }, execPath: WIN_NODE, exists: (p) => p === WIN_CLI });
  assert.deepEqual(got, { cmd: WIN_NODE, args: [WIN_CLI, "ci"] });
});

test("on Windows, if npm can't be found, it says so instead of guessing", () => {
  assert.throws(() => npmCommand(["ci"], { platform: "win32", env: {}, execPath: WIN_NODE, exists: () => false }), /npm/);
});
