// The published package, checked from the outside: pack it, unpack it into a
// clean folder as if installed from npm, and use it with plain Node and with
// TypeScript. A package that works in this repo can still break once published.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tscJs = path.resolve(pkgDir, "../../node_modules/typescript/bin/tsc");
const runTsc = (dir: string) => execFileSync(process.execPath, [tscJs, "-p", dir], { encoding: "utf8", stdio: "pipe" });
const win = process.platform === "win32";
let tmp = "";
let installed = "";
let files: string[] = [];

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ext-api-pack-"));
  const out = execFileSync("npm", ["pack", "--json", "--pack-destination", tmp], { cwd: pkgDir, encoding: "utf8", shell: win });
  const info = JSON.parse(out.slice(out.indexOf("[")))[0];
  files = info.files.map((f: { path: string }) => f.path);
  const consumer = path.join(tmp, "consumer");
  installed = path.join(consumer, "node_modules", "@semipress", "extension-api");
  fs.mkdirSync(installed, { recursive: true });
  execFileSync("tar", ["-xzf", path.join(tmp, info.filename), "-C", installed, "--strip-components=1"]);
});
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test("the tarball holds the built files, the README and the licence, and no source or tests", () => {
  for (const f of ["package.json", "README.md", "LICENSE", "dist/index.js", "dist/index.d.ts"]) assert.ok(files.includes(f), `missing ${f}`);
  assert.deepEqual(files.filter((f) => f.startsWith("src/") || f.startsWith("test/") || f.endsWith(".tsbuildinfo")), []);
});

test("the published package.json is public, MIT, and points at files that exist", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(installed, "package.json"), "utf8"));
  assert.notEqual(pkg.private, true);
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.publishConfig?.access, "public");
  assert.match(pkg.repository?.url ?? pkg.repository ?? "", /github\.com\/semipress\/semipress/);
  const entry = pkg.exports["."];
  for (const target of [entry.types, entry.default]) assert.ok(fs.existsSync(path.join(installed, target)), `${target} is missing`);
});

test("packing leaves the repo's package.json pointing at the source", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(pkgDir, "package.json"), "utf8"));
  assert.equal(pkg.exports["."], "./src/index.ts");
});

test("plain Node can import it and use the helpers", () => {
  const file = path.join(tmp, "consumer", "use.mjs");
  fs.writeFileSync(file, `import { secretPrefix, defineExtension, SUPPORTED_APIS } from "@semipress/extension-api";\nconsole.log(JSON.stringify([secretPrefix("my-ext"), typeof defineExtension, SUPPORTED_APIS]));\n`);
  const out = execFileSync(process.execPath, [file], { encoding: "utf8" });
  assert.deepEqual(JSON.parse(out), ["MY_EXT_", "function", [1]]);
});

test("TypeScript sees the types, and rejects a wrong extension", () => {
  const dir = path.join(tmp, "consumer");
  fs.writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { strict: true, module: "NodeNext", moduleResolution: "NodeNext", target: "ES2022", noEmit: true, types: [] }, include: ["ok.ts"] }));
  fs.writeFileSync(path.join(dir, "ok.ts"), `import { defineCliExtension, type CliExtension } from "@semipress/extension-api";\nconst ext: CliExtension = defineCliExtension({ directives: { hello: { kind: "leaf", html: (node) => "<p>" + node.name + "</p>", email: () => null } } });\nexport default ext;\n`);
  try { runTsc(dir); } catch (e: any) { assert.fail(String(e.stdout ?? e.message)); }
  fs.writeFileSync(path.join(dir, "bad.ts"), `import { defineCliExtension } from "@semipress/extension-api";\ndefineCliExtension({ directives: { hello: { kind: "leaf", html: 42, email: () => null } } });\n`);
  fs.writeFileSync(path.join(dir, "tsconfig.json"), JSON.stringify({ compilerOptions: { strict: true, module: "NodeNext", moduleResolution: "NodeNext", target: "ES2022", noEmit: true, types: [] }, include: ["bad.ts"] }));
  assert.throws(() => runTsc(dir));
});
