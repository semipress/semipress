import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createProject, makePassword, parseCreateArgs, pickKeys, sessionConnectionString, type Deps } from "../src/supabase/create.ts";
import { readEnvValue, removeEnvKey, setEnvValue } from "../src/supabase/env-edit.ts";
import { client, SupabaseApiError, type Api } from "../src/supabase/api.ts";
import { ConfigError, UsageError } from "../src/errors.ts";

test("env lines are set, replaced and removed without touching the rest", () => {
  const text = "# note\nA=1\nB=\n";
  assert.equal(setEnvValue(text, "B", "x$&y"), "# note\nA=1\nB=x$&y\n");
  assert.equal(setEnvValue(text, "C", "3"), "# note\nA=1\nB=\nC=3\n");
  assert.equal(setEnvValue("A=1", "C", "3"), "A=1\nC=3\n");
  assert.equal(removeEnvKey("A=1\nT=secret\nB=2\n", "T"), "A=1\nB=2\n");
  assert.equal(readEnvValue("A=\"q\"\n", "A"), "q");
  assert.equal(readEnvValue("# A=1\n", "A"), undefined);
});

test("flags need a name and one of the three regions", () => {
  assert.deepEqual(parseCreateArgs(["--name", "N", "--region", "apac"]), { help: false, name: "N", region: "apac" });
  assert.throws(() => parseCreateArgs(["--name"]), UsageError);
  assert.throws(() => parseCreateArgs(["--bogus"]), UsageError);
});

test("the password is 32 letters and digits, so it never needs escaping", () => {
  assert.match(makePassword(), /^[A-Za-z0-9]{32}$/);
  assert.notEqual(makePassword(), makePassword());
});

test("keys: new-style first, old anon and service_role as the fallback", () => {
  assert.deepEqual(pickKeys([{ name: "default", type: "publishable", api_key: "sb_publishable_a" }, { name: "default", type: "secret", api_key: "sb_secret_b" }, { name: "anon", type: "legacy", api_key: "old" }]), { publishable: "sb_publishable_a", secret: "sb_secret_b" });
  assert.deepEqual(pickKeys([{ name: "anon", type: "legacy", api_key: "A" }, { name: "service_role", type: "legacy", api_key: "S" }]), { publishable: "A", secret: "S" });
  assert.deepEqual(pickKeys([{ name: "default", type: "secret", api_key: null }]), { publishable: undefined, secret: undefined });
});

test("the connection string is the session pooler, with the password escaped", () => {
  const pooler = [
    { db_user: "postgres.abc", db_host: "aws-0-ap-southeast-1.pooler.supabase.com", db_port: 6543, db_name: "postgres", pool_mode: "transaction" },
    { db_user: "postgres.abc", db_host: "aws-0-ap-southeast-1.pooler.supabase.com", db_port: 5432, db_name: "postgres", pool_mode: "session" },
  ];
  assert.equal(sessionConnectionString(pooler, "p@ss"), "postgresql://postgres.abc:p%40ss@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres");
  assert.equal(sessionConnectionString([], "x"), undefined);
});

async function setup(cliEnv: string) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "semi-supa-"));
  await fs.mkdir(path.join(root, "cli"));
  await fs.mkdir(path.join(root, "web"));
  await fs.writeFile(path.join(root, "cli/.env"), cliEnv);
  await fs.writeFile(path.join(root, "web/.env.example"), "# web\nNEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co\nNEXT_PUBLIC_SUPABASE_ANON_KEY=\n");
  return root;
}

function fakeApi(over: Partial<Api> = {}): { api: Api; calls: unknown[] } {
  const calls: unknown[] = [];
  let polls = 0;
  const api: Api = {
    organizations: async () => [{ slug: "org1", name: "My org" }],
    createProject: async (b) => {
      calls.push(b);
      return { ref: "abcdefghijklmnopqrst", status: "COMING_UP" };
    },
    project: async (ref) => ({ ref, status: ++polls < 2 ? "COMING_UP" : "ACTIVE_HEALTHY" }),
    apiKeys: async () => [{ name: "default", type: "publishable", api_key: "sb_publishable_PUB" }, { name: "default", type: "secret", api_key: "sb_secret_SEC" }],
    pooler: async () => [{ db_user: "postgres.abcdefghijklmnopqrst", db_host: "pool.example.com", db_port: 5432, db_name: "postgres", pool_mode: "session" }],
    ...over,
  };
  return { api, calls };
}

const deps = (root: string, api: Api, log: string[]): Deps => ({ api, root, env: {}, sleep: async () => {}, log: (l) => log.push(l) });

test("creates the project, writes both files, removes the token, and prints no secret", async () => {
  const root = await setup("SUPABASE_URL=https://your-project-ref.supabase.co\nSUPABASE_SERVICE_ROLE_KEY=\nSUPABASE_DB_URL=\nSUPABASE_ACCESS_TOKEN=sbp_TOKEN\n");
  const { api, calls } = fakeApi();
  const log: string[] = [];
  await createProject({ help: false, name: "Mine", region: "apac" }, deps(root, api, log));
  const body = calls[0] as { name: string; organization_slug: string; db_pass: string; region_selection: unknown };
  assert.deepEqual([body.name, body.organization_slug, body.region_selection], ["Mine", "org1", { type: "smartGroup", code: "apac" }]);
  const cli = await fs.readFile(path.join(root, "cli/.env"), "utf8");
  assert.match(cli, /^SUPABASE_URL=https:\/\/abcdefghijklmnopqrst\.supabase\.co$/m);
  assert.match(cli, /^SUPABASE_SERVICE_ROLE_KEY=sb_secret_SEC$/m);
  assert.ok(cli.includes(`SUPABASE_DB_URL=postgresql://postgres.abcdefghijklmnopqrst:${body.db_pass}@pool.example.com:5432/postgres`));
  assert.ok(!cli.includes("sbp_TOKEN") && !cli.includes("SUPABASE_ACCESS_TOKEN"));
  const web = await fs.readFile(path.join(root, "web/.env.local"), "utf8");
  assert.match(web, /^NEXT_PUBLIC_SUPABASE_URL=https:\/\/abcdefghijklmnopqrst\.supabase\.co$/m);
  assert.match(web, /^NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_PUB$/m);
  const printed = log.join("\n");
  for (const secret of ["sb_secret_SEC", "sbp_TOKEN", body.db_pass, "sb_publishable_PUB"]) assert.ok(!printed.includes(secret));
});

test("refuses without a token, with a project already in cli/.env, or with several organizations", async () => {
  const noToken = await setup("SUPABASE_URL=https://your-project-ref.supabase.co\nSUPABASE_ACCESS_TOKEN=\n");
  await assert.rejects(createProject({ help: false, name: "N", region: "emea" }, deps(noToken, fakeApi().api, [])), /access token/);
  const has = await setup("SUPABASE_URL=https://real.supabase.co\nSUPABASE_ACCESS_TOKEN=t\n");
  const { api, calls } = fakeApi();
  await assert.rejects(createProject({ help: false, name: "N", region: "emea" }, deps(has, api, [])), ConfigError);
  assert.equal(calls.length, 0);
  const many = await setup("SUPABASE_ACCESS_TOKEN=t\n");
  await assert.rejects(
    createProject({ help: false, name: "N", region: "emea" }, deps(many, fakeApi({ organizations: async () => [{ slug: "a", name: "A" }, { slug: "b", name: "B" }] }).api, [])),
    /--organization <slug>.*a \(A\), b \(B\)/,
  );
});

test("a refused token and a refused project are explained in plain words", async () => {
  const root = await setup("SUPABASE_ACCESS_TOKEN=t\n");
  await assert.rejects(createProject({ help: false, name: "N", region: "emea" }, deps(root, fakeApi({ organizations: async () => { throw new SupabaseApiError(401, "Unauthorized"); } }).api, [])), /didn't accept the access token/);
  await assert.rejects(createProject({ help: false, name: "N", region: "emea" }, deps(root, fakeApi({ createProject: async () => { throw new SupabaseApiError(402, "limit"); } }).api, [])), /two active projects/);
});

test("the API client sends the token as a Bearer header and reports Supabase's own message", async () => {
  let seen: { url: string; auth: string } | undefined;
  const ok = client("sbp_x", (async (url: string, init: RequestInit) => {
    seen = { url, auth: (init.headers as Record<string, string>).Authorization };
    return new Response("[]", { status: 200 });
  }) as unknown as typeof fetch);
  await ok.organizations();
  assert.deepEqual(seen, { url: "https://api.supabase.com/v1/organizations", auth: "Bearer sbp_x" });
  const bad = client("t", (async () => new Response(JSON.stringify({ message: "Nope" }), { status: 403 })) as unknown as typeof fetch);
  await assert.rejects(bad.organizations(), (e: Error) => e instanceof SupabaseApiError && e.message === "Nope");
});

test("a token without enough permissions is explained, naming the permissions to switch on", async () => {
  const root = await setup("SUPABASE_ACCESS_TOKEN=t\n");
  const denied = () => { throw new SupabaseApiError(403, "Your token doesn't have the required permission"); };
  const run = (over: Parameters<typeof fakeApi>[0]) => createProject({ help: false, name: "N", region: "emea" }, deps(root, fakeApi(over).api, []));
  for (const over of [{ organizations: denied }, { apiKeys: denied }, { pooler: denied }, { project: denied }]) {
    await assert.rejects(run(over as Parameters<typeof fakeApi>[0]), /permission/);
  }
  await assert.rejects(run({ organizations: denied } as Parameters<typeof fakeApi>[0]), /Organization projects.*Read and write.*API key secrets/s);
  // a refused project creation may be the account's limit or the token: say both
  await assert.rejects(run({ createProject: denied } as Parameters<typeof fakeApi>[0]), /two active projects.*Organization projects/s);
});

test("when the token can't list organizations, the error also says to select the organization", async () => {
  const root = await setup("SUPABASE_ACCESS_TOKEN=t\n");
  const denied = () => { throw new SupabaseApiError(403, "forbidden"); };
  await assert.rejects(
    createProject({ help: false, name: "N", region: "emea" }, deps(root, fakeApi({ organizations: denied } as Parameters<typeof fakeApi>[0]).api, [])),
    /select your organization/i,
  );
});
