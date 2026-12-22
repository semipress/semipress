// On Windows npm is `npm.cmd`, which Node can't start without a shell, and a
// shell would let a package name run as a command. So npm runs through Node
// itself: `node <npm-cli.js> <args>`.
import fs from "node:fs";
import path from "node:path";
import { ConfigError } from "../errors.js";

export type NpmEnv = { platform: string; env: Record<string, string | undefined>; execPath: string; exists: (p: string) => boolean };

const real: NpmEnv = { platform: process.platform, env: process.env, execPath: process.execPath, exists: (p) => fs.existsSync(p) };

export function npmCommand(args: string[], env: NpmEnv = real): { cmd: string; args: string[] } {
  if (env.platform !== "win32") return { cmd: "npm", args };
  const fromNpm = env.env.npm_execpath;
  const beside = path.win32.join(path.win32.dirname(env.execPath), "node_modules", "npm", "bin", "npm-cli.js");
  const cli = fromNpm && /npm-cli\.c?js$/i.test(fromNpm) && env.exists(fromNpm) ? fromNpm : env.exists(beside) ? beside : null;
  if (!cli) throw new ConfigError("Couldn't find npm next to Node on this computer. Reinstall Node.js from https://nodejs.org (it includes npm), then try again.");
  return { cmd: env.execPath, args: [cli, ...args] };
}
