// Inside this repo the package points at its TypeScript source (so Semipress's
// own tools run it directly). The version on npm has to point at built
// JavaScript with type declarations. `npm pack` and `npm publish` run
// `prepack` (build, then point at dist) and `postpack` (put the source
// pointer back), so the repo never changes and the tarball is always right.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(dir, "package.json");
const backup = path.join(dir, "package.json.dev");
const mode = process.argv[2];

if (mode === "prepare") {
  fs.rmSync(path.join(dir, "dist"), { recursive: true, force: true });
  execFileSync(process.execPath, [path.join(dir, "../../node_modules/typescript/bin/tsc"), "-p", path.join(dir, "tsconfig.build.json")], { stdio: "inherit" });
  const pkg = JSON.parse(fs.readFileSync(file, "utf8"));
  fs.copyFileSync(file, backup);
  delete pkg.private;
  delete pkg.devDependencies;
  delete pkg.scripts;
  pkg.main = "./dist/index.js";
  pkg.types = "./dist/index.d.ts";
  pkg.exports = { ".": { types: "./dist/index.d.ts", default: "./dist/index.js" } };
  fs.writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
} else if (mode === "restore") {
  if (fs.existsSync(backup)) {
    fs.copyFileSync(backup, file);
    fs.rmSync(backup);
  }
  fs.rmSync(path.join(dir, "dist"), { recursive: true, force: true });
} else {
  console.error("usage: pack-swap.mjs prepare|restore");
  process.exit(1);
}
