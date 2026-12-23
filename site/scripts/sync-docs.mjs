// Copies the repo's docs into the site's content folder, converted. Run before
// `astro dev` and `astro build` (see package.json). The output is generated
// and ignored by Git.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { convertDoc, PAGES } from "./convert.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../..");
const out = path.resolve(here, "../src/content/docs/docs/generated");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const page of PAGES) {
  const text = fs.readFileSync(path.join(repo, page.src), "utf8");
  const file = path.join(out, `${page.path ?? page.slug}.md`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, convertDoc(text, page));
}
console.log(`Synced ${PAGES.length} docs pages.`);
