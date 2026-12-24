// cli/src/supabase/create.ts
// `semi supabase create`: makes the writer's Supabase project through Supabase's own
// API and fills in cli/.env and web/.env.local, so they never copy keys by hand.
// Nothing secret is printed: the database password is made here and goes straight
// into the file, and the writer's access token is removed from the file at the end.
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { ConfigError, NetworkError, UsageError } from "../errors.js";
import { repoRoot } from "../extensions/paths.js";
import { client, SupabaseApiError, type Api, type ApiKey, type Pooler } from "./api.js";
import { readEnvValue, removeEnvKey, setEnvValue } from "./env-edit.js";

// What the token needs, in the words of Supabase's own token screen (their docs, December 2026).
export const TOKEN_PERMISSIONS =
  "Organizations: Read. Organization projects: Read and write. Project settings: Read. API keys: Read. API key secrets: Read. Connection pooling: Read";

export const CREATE_HELP = `semi supabase create — make your Supabase project and fill in your settings files

Usage:
  semi supabase create --name <project name> --region <americas|emea|apac>
                       [--organization <slug>]

Before you run it: sign in at supabase.com, open
https://supabase.com/dashboard/account/tokens, choose Generate new token, name it
"Semipress setup", and give it the access below (Supabase starts every permission at
"No access"). Paste it after SUPABASE_ACCESS_TOKEN= in cli/.env (run \`semi env\` first
if that file doesn't exist yet).

Access to give the token: Resource access, Organization, and then select your organization in the list (not
Project, which needs a project that already exists).
Permissions, the "Full access" preset (broad, so delete the token afterwards). If you
want a narrower token: ${TOKEN_PERMISSIONS}. "Read-only" isn't enough: creating a
project needs write access.

It then creates the project with a database password it makes itself, waits until the
project is ready (a couple of minutes), and writes your three private settings into
cli/.env and the two public ones into web/.env.local. It prints no keys or passwords.
When it's done it removes your access token from cli/.env (and says to delete the token
on the Supabase page too). It refuses to run if cli/.env already holds a project.

Options:
  --name <text>          Your project's name (your publication's name is a good one).
  --region <group>       Where the database lives: americas, emea or apac. Pick the one
                         nearest most of your readers.
  --organization <slug>  Needed only if your Supabase account has more than one organization.
  --help, -h             Show this help.`;

export type CreateFlags = { help: boolean; name?: string; region?: string; organization?: string };
const REGIONS = ["americas", "emea", "apac"];

export function parseCreateArgs(args: string[]): CreateFlags {
  const flags: CreateFlags = { help: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--name" || a === "--region" || a === "--organization") {
      const v = args[++i];
      if (!v || v.startsWith("--")) throw new UsageError(`${a} needs a value.`);
      flags[a.slice(2) as "name" | "region" | "organization"] = v;
    } else throw new UsageError(`Unknown option: ${a}. Run \`semi supabase create --help\`.`);
  }
  return flags;
}

// Letters and digits only: a password with # / ? @ or % needs escaping inside the
// connection string, and a mistake there is the most common setup failure.
export function makePassword(): string {
  const chars = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(32);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function pickKeys(keys: ApiKey[]): { publishable?: string; secret?: string } {
  const by = (type: string, legacyName: string) =>
    keys.find((k) => k.type === type && k.api_key)?.api_key ?? keys.find((k) => k.name === legacyName && k.api_key)?.api_key ?? undefined;
  return { publishable: by("publishable", "anon") ?? undefined, secret: by("secret", "service_role") ?? undefined };
}

// The Session pooler (port 5432) is the one that works on home internet connections.
export function sessionConnectionString(pooler: Pooler[], password: string): string | undefined {
  const p = pooler.find((x) => x.pool_mode === "session") ?? pooler[0];
  if (!p) return undefined;
  return `postgresql://${p.db_user}:${encodeURIComponent(password)}@${p.db_host}:5432/${p.db_name}`;
}

export type Deps = { api: Api; sleep: (ms: number) => Promise<void>; root: string; env: NodeJS.ProcessEnv; log: (line: string) => void };

async function readOptional(file: string): Promise<string> {
  return fs.readFile(file, "utf8").catch((err) => {
    if (err.code === "ENOENT") return "";
    throw err;
  });
}

async function waitFor<T>(what: string, attempts: number, every: number, deps: Deps, tryOnce: () => Promise<T | undefined>): Promise<T> {
  for (let i = 0; i < attempts; i++) {
    const got = await tryOnce().catch((err) => {
      if (err instanceof NetworkError) return undefined; // a blip: try again
      throw err;
    });
    if (got !== undefined) return got;
    await deps.sleep(every);
  }
  throw new NetworkError(`Supabase is still setting up your project (${what}). Wait a few minutes, then check the project in your Supabase dashboard.`);
}

function permissionError(what: string, serverMessage: string, extra = ""): ConfigError {
  return new ConfigError(
    `Supabase wouldn't let the token ${what} ("${serverMessage}"). The token is missing a permission.${extra} Make a new one at https://supabase.com/dashboard/account/tokens with Resource access set to Organization, with your organization selected in the list (not Project, which needs a project that already exists) and the "Full access" preset ("Read-only" isn't enough), and delete it afterwards. A narrower token needs these permissions: ${TOKEN_PERMISSIONS}. Then paste it into cli/.env and run this again.`,
  );
}

async function guarded<T>(what: string, fn: () => Promise<T>, extra = ""): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof SupabaseApiError && err.status === 403) throw permissionError(what, err.message, extra);
    throw err;
  }
}

export async function createProject(flags: CreateFlags, deps: Deps): Promise<void> {
  if (!flags.name) throw new UsageError("Missing --name <project name>.");
  if (!flags.region || !REGIONS.includes(flags.region)) throw new UsageError(`--region must be one of: ${REGIONS.join(", ")}.`);
  const cliEnvPath = path.join(deps.root, "cli/.env");
  const webEnvPath = path.join(deps.root, "web/.env.local");
  const cliEnv = await readOptional(cliEnvPath);
  if (!cliEnv) throw new ConfigError("cli/.env doesn't exist yet. Run `npm run semi -- env` first.");
  const token = readEnvValue(cliEnv, "SUPABASE_ACCESS_TOKEN") || deps.env.SUPABASE_ACCESS_TOKEN;
  if (!token) {
    throw new ConfigError(
      "No Supabase access token. Open https://supabase.com/dashboard/account/tokens, choose Generate new token, name it \"Semipress setup\", and paste it after SUPABASE_ACCESS_TOKEN= in cli/.env (add that line if it isn't there). Then run this again.",
    );
  }
  const existing = readEnvValue(cliEnv, "SUPABASE_URL");
  if (existing && !/your-project-ref/.test(existing)) {
    throw new ConfigError("cli/.env already has a Supabase project in it, so nothing was created. To start over with a new project, clear SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and SUPABASE_DB_URL there first.");
  }

  const { api, log } = deps;
  let orgs;
  try {
    orgs = await guarded("list your organizations", () => api.organizations(), " The most common cause: on the token screen, after choosing Organization under Resource access, you also have to select your organization (tick it in the list). A token with no organization selected can't see any.");
  } catch (err) {
    if (err instanceof SupabaseApiError && err.status === 401) throw new ConfigError("Supabase didn't accept the access token. Make a new one at https://supabase.com/dashboard/account/tokens and paste it into cli/.env.");
    throw err;
  }
  const org = flags.organization ? orgs.find((o) => o.slug === flags.organization) : orgs.length === 1 ? orgs[0] : undefined;
  if (!org) {
    if (!orgs.length) throw new ConfigError("Your Supabase account has no organization. Create one in the Supabase dashboard, then run this again.");
    throw new UsageError(`Your Supabase account has more than one organization. Run again with --organization <slug>, one of: ${orgs.map((o) => `${o.slug} (${o.name})`).join(", ")}.`);
  }

  const password = makePassword();
  log(`Creating the project "${flags.name}" in ${org.name} (${flags.region})...`);
  let project;
  try {
    project = await api.createProject({ name: flags.name, organization_slug: org.slug, db_pass: password, region_selection: { type: "smartGroup", code: flags.region } });
  } catch (err) {
    if (err instanceof SupabaseApiError && (err.status === 402 || err.status === 403)) {
      throw new ConfigError(`Supabase wouldn't create the project: "${err.message}". Two usual causes: on the free plan an account can have two active projects (pause or delete one in the Supabase dashboard, or check for an unpaid invoice), or the token lacks the Organization projects permission set to Read and write (make a new token at https://supabase.com/dashboard/account/tokens with: ${TOKEN_PERMISSIONS}). Then run this again.`);
    }
    throw err;
  }
  log("Waiting for it to be ready (usually one to three minutes)...");
  await waitFor("it isn't active yet", 60, 5_000, deps, async () => ((await guarded("read the new project", () => api.project(project.ref))).status === "ACTIVE_HEALTHY" ? true : undefined));
  const keys = await waitFor("the keys aren't ready yet", 24, 5_000, deps, async () => {
    const k = pickKeys(await guarded("read the project's keys", () => api.apiKeys(project.ref)));
    return k.publishable && k.secret ? (k as { publishable: string; secret: string }) : undefined;
  });
  const pooler = await waitFor("the connection address isn't ready yet", 24, 5_000, deps, async () => {
    const list = await guarded("read the project's connection address", () => api.pooler(project.ref));
    return list.length ? list : undefined;
  });
  const dbUrl = sessionConnectionString(pooler, password)!;
  const url = `https://${project.ref}.supabase.co`;

  // Write the web file first (public values only), then the CLI file with the secrets.
  let web = await readOptional(webEnvPath);
  if (!web) web = await readOptional(path.join(deps.root, "web/.env.example"));
  web = setEnvValue(setEnvValue(web, "NEXT_PUBLIC_SUPABASE_URL", url), "NEXT_PUBLIC_SUPABASE_ANON_KEY", keys.publishable);
  await fs.writeFile(webEnvPath, web);
  let cli = cliEnv;
  cli = setEnvValue(cli, "SUPABASE_URL", url);
  cli = setEnvValue(cli, "SUPABASE_SERVICE_ROLE_KEY", keys.secret);
  cli = setEnvValue(cli, "SUPABASE_DB_URL", dbUrl);
  cli = removeEnvKey(cli, "SUPABASE_ACCESS_TOKEN");
  await fs.writeFile(cliEnvPath, cli);

  log(`Done. Your project is ready at ${url}.`);
  log("Its settings are in cli/.env and web/.env.local (nothing was printed).");
  log("I removed your access token from cli/.env. Please also delete it on https://supabase.com/dashboard/account/tokens, since it can manage your whole Supabase account.");
}

export async function runSupabaseCommand(args: string[], deps?: Partial<Deps>): Promise<void> {
  const [sub, ...rest] = args;
  if (sub !== "create") {
    if (!sub || sub === "--help" || sub === "-h") {
      console.log(CREATE_HELP);
      return;
    }
    throw new UsageError(`Unknown supabase command: ${sub}. Run \`semi supabase --help\`.`);
  }
  const flags = parseCreateArgs(rest);
  if (flags.help) {
    console.log(CREATE_HELP);
    return;
  }
  const root = deps?.root ?? repoRoot();
  let api = deps?.api;
  if (!api) {
    const token = readEnvValue(await readOptional(path.join(root, "cli/.env")), "SUPABASE_ACCESS_TOKEN") || process.env.SUPABASE_ACCESS_TOKEN || "";
    api = client(token);
  }
  await createProject(flags, { api, root, env: process.env, sleep: (ms) => new Promise((r) => setTimeout(r, ms)), log: console.log, ...deps });
}
