import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { readPublicVars, setHostVars, type Runner } from "../src/local/host-vars.ts";
import { ConfigError, UsageError } from "../src/errors.ts";

const WEB = "NEXT_PUBLIC_SUPABASE_URL=https://abc.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_PUB\nRESEND_API_KEY=re_PRIVATE\n";

async function root(web: string) {
  const r = await fs.mkdtemp(path.join(os.tmpdir(), "semi-hv-"));
  await fs.mkdir(path.join(r, "web"));
  await fs.writeFile(path.join(r, "web/.env.local"), web);
  return r;
}

test("only the two public values are read, and a secret key or an example value is refused", () => {
  assert.deepEqual(readPublicVars(WEB), { NEXT_PUBLIC_SUPABASE_URL: "https://abc.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_PUB" });
  assert.throws(() => readPublicVars("NEXT_PUBLIC_SUPABASE_URL=https://abc.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=sb_secret_X\n"), /SECRET key/);
  assert.throws(() => readPublicVars("NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=k\n"), ConfigError);
});

test("netlify gets a temporary file with only the two public values; no value is on the command line; the file is gone after", async () => {
  const r = await root(WEB);
  const calls: { args: string[]; file: string }[] = [];
  const run: Runner = async (_cmd, args) => {
    calls.push({ args, file: await fs.readFile(args[3], "utf8") });
    return { code: 0, output: "" };
  };
  const lines = await setHostVars("netlify", { site: "mine" }, r, run);
  assert.deepEqual(calls[0].args.slice(0, 3), ["--yes", "netlify-cli", "env:import"]);
  assert.ok(calls[0].args.includes("--site") && calls[0].args.includes("mine"));
  assert.equal(calls[0].file, "NEXT_PUBLIC_SUPABASE_URL=https://abc.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_PUB\n");
  assert.ok(!calls[0].args.join(" ").includes("sb_publishable_PUB"));
  await assert.rejects(fs.stat(calls[0].args[3]));
  assert.ok(!lines.join("\n").includes("sb_publishable_PUB"));
});

test("railway gets each value on stdin, never in the arguments", async () => {
  const r = await root(WEB);
  const calls: { args: string[]; stdin?: string }[] = [];
  await setHostVars("railway", {}, r, async (_c, args, o) => (calls.push({ args, stdin: o.stdin }), { code: 0, output: "" }));
  assert.deepEqual(calls.map((c) => c.stdin), ["https://abc.supabase.co", "sb_publishable_PUB"]);
  assert.ok(calls.every((c) => c.args.includes("--stdin") && c.args.includes("web") && !c.args.join(" ").includes("supabase.co")));
});

test("a failing host and an unknown host are explained", async () => {
  const r = await root(WEB);
  await assert.rejects(setHostVars("netlify", {}, r, async () => ({ code: 1, output: "not linked" })), /linked to your site/);
  await assert.rejects(setHostVars("vercel", {}, r, async () => ({ code: 0, output: "" })), UsageError);
});
