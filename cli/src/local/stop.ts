// cli/src/local/stop.ts
// `semi stop`: stops the site and the Studio running on this computer, on any system.
import { execFile } from "node:child_process";
import { UsageError } from "../errors.js";

export const STOP_HELP = `semi stop — stop the site and the Studio running on this computer

Usage:
  semi stop [--port <number>]...

Stops whatever is listening on the site's port (3000) and the Studio's port (4000),
and says what it stopped. Pass --port (as many times as you like) to name other ports.

Options:
  --port <number>   Stop what is listening on this port instead of the two above.
  --help, -h        Show this help.

Example:
  npm run semi -- stop`;

export const DEFAULT_PORTS = [3000, 4000];

export type StopDeps = {
  listening: (port: number) => Promise<number[]>; // process ids listening on a port
  kill: (pid: number) => void;
};

export function parseStopArgs(args: string[]): { help: boolean; ports: number[] } {
  const flags = { help: false, ports: [] as number[] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--port") {
      const n = Number(args[++i]);
      if (!Number.isInteger(n) || n < 1 || n > 65535) throw new UsageError("--port needs a number from 1 to 65535.");
      flags.ports.push(n);
    } else throw new UsageError(`Unknown option for stop: ${a}. Run \`semi stop --help\`.`);
  }
  if (!flags.ports.length) flags.ports = DEFAULT_PORTS;
  return flags;
}

// Reads a port's listeners out of `netstat -ano` (Windows) or `lsof -t` (macOS, Linux).
export function pidsFromNetstat(output: string, port: number): number[] {
  const pids = new Set<number>();
  for (const line of output.split(/\r?\n/)) {
    const cols = line.trim().split(/\s+/);
    // Proto  Local address  Foreign address  State  PID
    if (cols[0] !== "TCP" || cols[3] !== "LISTENING") continue;
    if (!cols[1].endsWith(`:${port}`)) continue;
    const pid = Number(cols[4]);
    if (Number.isInteger(pid) && pid > 0) pids.add(pid);
  }
  return [...pids];
}

export function pidsFromLsof(output: string): number[] {
  return [...new Set(output.split(/\s+/).map(Number).filter((n) => Number.isInteger(n) && n > 0))];
}

function run(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve) => execFile(cmd, args, { timeout: 10_000 }, (_err, stdout) => resolve(stdout ?? ""))); // no listener: lsof exits 1 with nothing
}

export const realStopDeps: StopDeps = {
  async listening(port) {
    if (process.platform === "win32") return pidsFromNetstat(await run("netstat", ["-ano", "-p", "tcp"]), port);
    return pidsFromLsof(await run("lsof", ["-t", `-iTCP:${port}`, "-sTCP:LISTEN"]));
  },
  kill: (pid) => process.kill(pid),
};

export async function stopPorts(ports: number[], deps: StopDeps = realStopDeps): Promise<string[]> {
  const lines: string[] = [];
  for (const port of ports) {
    for (const pid of await deps.listening(port)) {
      if (pid === process.pid) continue;
      try {
        deps.kill(pid);
        lines.push(`Stopped what was running on port ${port} (process ${pid})`);
      } catch {
        lines.push(`Couldn't stop process ${pid} on port ${port}. Close its window, or restart the computer.`);
      }
    }
  }
  return lines;
}

export async function runStopCommand(args: string[], deps: StopDeps = realStopDeps): Promise<void> {
  const flags = parseStopArgs(args);
  if (flags.help) {
    console.log(STOP_HELP);
    return;
  }
  const lines = await stopPorts(flags.ports, deps);
  console.log(lines.length ? lines.join("\n") : `Nothing was running on port ${flags.ports.join(" or ")}.`);
}
