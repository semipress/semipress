// cli/src/local/open.ts
// Opens an address in the browser, or a file in a plain text editor, the same way
// on macOS, Windows and Linux. `semi open` and `semi studio` use it.
import { spawn } from "node:child_process";

export type Launch = { cmd: string; args: string[] };

export function isAddress(target: string): boolean {
  return /^https?:\/\//i.test(target);
}

// What to run to open `target` on `platform`. A file opens in a plain text editor
// (TextEdit, Notepad), never in whatever app the system picks for that file type.
export function openCommand(target: string, platform: NodeJS.Platform = process.platform): Launch {
  const web = isAddress(target);
  if (platform === "darwin") return { cmd: "open", args: web ? [target] : ["-e", target] };
  // `start` is a cmd built-in; the empty "" is the window title it would otherwise take from the first quoted word.
  if (platform === "win32") return web ? { cmd: "cmd", args: ["/c", "start", "", target] } : { cmd: "notepad", args: [target] };
  return { cmd: "xdg-open", args: [target] };
}

export function openTarget(target: string, platform: NodeJS.Platform = process.platform): void {
  const { cmd, args } = openCommand(target, platform);
  const child = spawn(cmd, args, { stdio: "ignore", detached: true });
  child.on("error", () => {}); // no opener on this system: the caller already printed the address
  child.unref();
}

export const OPEN_HELP = `semi open — open an address in your browser, or a file in a plain text editor

Usage:
  semi open <address or file>

Example:
  npm run semi -- open http://localhost:3000`;

export function runOpenCommand(args: string[]): void {
  if (!args.length || args[0] === "--help" || args[0] === "-h") {
    console.log(OPEN_HELP);
    return;
  }
  openTarget(args[0]);
}
