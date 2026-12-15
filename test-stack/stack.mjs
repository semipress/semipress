// test-stack/stack.mjs
// A self-contained copy of the pieces the site and the CLI talk to, so the tests
// never need a real publication: a throwaway database on a local Postgres, the
// real migrations, PostgREST (the REST layer Supabase runs), a small storage
// stub, and the fixture publication in test-stack/content published into it.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";
import { startStorageStub } from "./storage-stub.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(here, "..");
export const FIXTURE_CONTENT = path.join(here, "content");
const SEMI = ["--import", "tsx", path.join(REPO_ROOT, "cli/src/index.ts")];

const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
export function signJwt(payload, secret) {
  const head = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(payload)}`;
  return `${head}.${crypto.createHmac("sha256", secret).update(head).digest("base64url")}`;
}

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
    s.on("error", reject);
  });
}

/** This stack creates and drops databases and a few roles, so it only ever talks to a Postgres on this computer. */
export function assertLocal(dbUrl) {
  let host;
  try {
    host = new URL(dbUrl).hostname;
  } catch {
    throw new Error("The database address isn't a valid URL.");
  }
  if (!["127.0.0.1", "localhost", "::1", "[::1]"].includes(host)) {
    throw new Error(
      `Refusing to run against "${host}". The test stack creates its own throwaway database, and only on a Postgres running on this computer (host 127.0.0.1 or localhost). Point SEMIPRESS_TEST_PG_URL at a local one.`,
    );
  }
}

function run(command, args, env, { quiet = true } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: REPO_ROOT, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`${command} ${args.slice(-2).join(" ")} exited ${code}\n${out.slice(-2000)}`))));
    if (!quiet) child.stdout.pipe(process.stdout);
  });
}

async function waitFor(url, what, ms = 20_000) {
  const until = Date.now() + ms;
  for (;;) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.status < 500) return;
    } catch {
      /* not up yet */
    }
    if (Date.now() > until) throw new Error(`${what} didn't start in ${ms / 1000} seconds.`);
    await new Promise((r) => setTimeout(r, 200));
  }
}

// One address for both services, shaped like a Supabase project's: /rest/v1 is
// PostgREST and /storage/v1 is the storage stub.
function startGateway(restPort, storagePort) {
  const server = http.createServer((req, res) => {
    const rest = req.url.startsWith("/rest/v1");
    const storage = req.url.startsWith("/storage/v1");
    if (!rest && !storage) {
      res.writeHead(404);
      return res.end();
    }
    const upstream = http.request(
      { host: "127.0.0.1", port: rest ? restPort : storagePort, path: rest ? req.url.slice("/rest/v1".length) || "/" : req.url, method: req.method, headers: { ...req.headers, host: "127.0.0.1" } },
      (up) => {
        res.writeHead(up.statusCode ?? 502, up.headers);
        up.pipe(res);
      },
    );
    upstream.on("error", () => {
      res.writeHead(502);
      res.end();
    });
    req.pipe(upstream);
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port })));
}

/**
 * Starts the stack. `rest: false` skips PostgREST (the database, the schema and
 * the published fixture are still there), for checks that don't read through the REST API.
 */
export async function startStack({ pgUrl, postgrestBin, rest = true, log = () => {} }) {
  assertLocal(pgUrl);
  if (rest && !postgrestBin) {
    throw new Error("PostgREST isn't set up. Install it (for example `brew install postgrest`) and run again, or set POSTGREST_BIN to its path. See test-stack/README.md.");
  }
  const dbName = `semipress_stack_${crypto.randomBytes(4).toString("hex")}`;
  const admin = postgres(pgUrl, { max: 1, onnotice: () => {} });
  const cleanups = [];
  const stop = async () => {
    for (const fn of cleanups.reverse()) await fn().catch(() => {});
    await admin.unsafe(`drop database if exists ${dbName} with (force)`).catch(() => {});
    await admin.end({ timeout: 2 }).catch(() => {});
  };
  try {
    log(`creating database ${dbName}`);
    await admin.unsafe(`create database ${dbName}`);
    const dbUrl = new URL(pgUrl);
    dbUrl.pathname = `/${dbName}`;
    const db = postgres(dbUrl.toString(), { max: 1, onnotice: () => {} });
    try {
      // Supabase provides these; plain Postgres doesn't. The migrations grant to them when they exist.
      for (const role of ["anon", "authenticated"]) {
        await db.unsafe(`do $$ begin if not exists (select from pg_roles where rolname = '${role}') then create role ${role} nologin; end if; end $$`);
      }
      await db.unsafe(`do $$ begin if not exists (select from pg_roles where rolname = 'authenticator') then create role authenticator login password 'pw' noinherit; end if; end $$`);
      await db.unsafe("grant anon, authenticated to authenticator");
      await db.unsafe("create schema if not exists storage; create table if not exists storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[])");
    } finally {
      await db.end({ timeout: 2 });
    }

    log("applying the migrations");
    const semiEnv = { SUPABASE_DB_URL: dbUrl.toString() };
    await run(process.execPath, [...SEMI, "migrate"], semiEnv);

    const storage = await startStorageStub();
    cleanups.push(() => storage.close());

    let restProc = null;
    let restPort = 0;
    const jwtSecret = crypto.randomBytes(32).toString("hex");
    if (rest) {
      restPort = await freePort();
      const authUrl = new URL(dbUrl.toString());
      authUrl.username = "authenticator";
      authUrl.password = "pw";
      log("starting PostgREST");
      restProc = spawn(postgrestBin, [], {
        env: {
          PATH: process.env.PATH,
          PGRST_DB_URI: authUrl.toString(),
          PGRST_DB_SCHEMAS: "public",
          PGRST_DB_ANON_ROLE: "anon",
          PGRST_JWT_SECRET: jwtSecret,
          PGRST_SERVER_HOST: "127.0.0.1",
          PGRST_SERVER_PORT: String(restPort),
        },
        stdio: ["ignore", "pipe", "pipe"],
      });
      let restLog = "";
      restProc.stderr.on("data", (d) => (restLog += d));
      restProc.stdout.on("data", (d) => (restLog += d));
      cleanups.push(async () => restProc.kill());
      await waitFor(`http://127.0.0.1:${restPort}/`, "PostgREST").catch((err) => {
        throw new Error(`${err.message}\n${restLog.slice(-1500)}`);
      });
    }

    const gateway = await startGateway(restPort, storage.port);
    cleanups.push(() => new Promise((r) => gateway.server.close(r)));
    const url = `http://127.0.0.1:${gateway.port}`;
    const anonKey = signJwt({ role: "anon", iss: "semipress-test-stack" }, jwtSecret);
    const serviceKey = signJwt({ role: "service_role", iss: "semipress-test-stack" }, jwtSecret);

    log("publishing the fixture publication");
    await run(process.execPath, [...SEMI, "publish", "--content-dir", FIXTURE_CONTENT], { ...semiEnv, SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: serviceKey });

    return {
      stop,
      url,
      objects: storage.objects,
      // What the CLI and web tests read.
      env: {
        SUPABASE_DB_URL: dbUrl.toString(),
        SUPABASE_URL: url,
        SUPABASE_SERVICE_ROLE_KEY: serviceKey,
        NEXT_PUBLIC_SUPABASE_URL: url,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey,
      },
    };
  } catch (err) {
    await stop();
    throw err;
  }
}
