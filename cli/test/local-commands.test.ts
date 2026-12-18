import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { openCommand } from "../src/local/open.ts";
import { createEnvFiles } from "../src/local/env-files.ts";
import { parseStopArgs, pidsFromLsof, pidsFromNetstat, stopPorts } from "../src/local/stop.ts";
import { UsageError } from "../src/errors.ts";

test("an address opens in the browser and a file in a plain text editor, on each system", () => {
  assert.deepEqual(openCommand("http://localhost:3000", "darwin"), { cmd: "open", args: ["http://localhost:3000"] });
  assert.deepEqual(openCommand("/x/cli/.env", "darwin"), { cmd: "open", args: ["-e", "/x/cli/.env"] });
  assert.deepEqual(openCommand("http://localhost:3000", "win32"), { cmd: "cmd", args: ["/c", "start", "", "http://localhost:3000"] });
  assert.deepEqual(openCommand("C:\\x\\cli\\.env", "win32"), { cmd: "notepad", args: ["C:\\x\\cli\\.env"] });
  assert.deepEqual(openCommand("https://example.com", "linux"), { cmd: "xdg-open", args: ["https://example.com"] });
});

test("env files are created from the examples and an existing one is never overwritten", async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "semi-env-"));
  await fs.mkdir(path.join(root, "cli"));
  await fs.mkdir(path.join(root, "web"));
  await fs.writeFile(path.join(root, "cli/.env.example"), "SUPABASE_URL=\n");
  await fs.writeFile(path.join(root, "web/.env.example"), "NEXT_PUBLIC_SUPABASE_URL=\n");
  await fs.writeFile(path.join(root, "cli/.env"), "SUPABASE_URL=https://mine.supabase.co\n");
  const result = await createEnvFiles(root);
  assert.deepEqual(result, [{ path: "cli/.env", created: false }, { path: "web/.env.local", created: true }]);
  assert.equal(await fs.readFile(path.join(root, "cli/.env"), "utf8"), "SUPABASE_URL=https://mine.supabase.co\n");
  assert.equal(await fs.readFile(path.join(root, "web/.env.local"), "utf8"), "NEXT_PUBLIC_SUPABASE_URL=\n");
});

test("stop reads listeners out of netstat (Windows) and lsof (macOS, Linux) output", () => {
  const netstat = [
    "  Proto  Local Address          Foreign Address        State           PID",
    "  TCP    0.0.0.0:3000           0.0.0.0:0              LISTENING       4242",
    "  TCP    [::]:3000              [::]:0                 LISTENING       4242",
    "  TCP    127.0.0.1:30001        0.0.0.0:0              LISTENING       999",
    "  TCP    127.0.0.1:3000         127.0.0.1:51000        ESTABLISHED     777",
  ].join("\r\n");
  assert.deepEqual(pidsFromNetstat(netstat, 3000), [4242]);
  assert.deepEqual(pidsFromLsof("123\n456\n123\n"), [123, 456]);
  assert.deepEqual(pidsFromLsof(""), []);
});

test("stop names the ports, stops each listener, and reports one it can't stop", async () => {
  assert.deepEqual(parseStopArgs([]).ports, [3000, 4000]);
  assert.deepEqual(parseStopArgs(["--port", "3100", "--port", "4100"]).ports, [3100, 4100]);
  assert.throws(() => parseStopArgs(["--port", "x"]), UsageError);
  const killed: number[] = [];
  const lines = await stopPorts([3000, 4000], {
    listening: async (port) => (port === 3000 ? [11] : [22]),
    kill: (pid) => {
      if (pid === 22) throw new Error("EPERM");
      killed.push(pid);
    },
  });
  assert.deepEqual(killed, [11]);
  assert.match(lines[0], /port 3000 \(process 11\)/);
  assert.match(lines[1], /Couldn't stop process 22/);
});
