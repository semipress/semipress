// After `npm run build`: every internal link on the built site goes to a page
// that exists, and every #section link goes to a heading that exists.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../dist");
const pages = new Map(); // "/docs/x/" -> html
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === "index.html") pages.set("/" + path.relative(dist, path.dirname(p)).split(path.sep).join("/") + "/", fs.readFileSync(p, "utf8"));
  }
})(dist);
pages.set("/", pages.get("//") ?? pages.get("/") );

const problems = [];
for (const [url, html] of pages) {
  const main = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? html;
  for (const m of main.matchAll(/href="([^"]+)"/g)) {
    const href = m[1].replace(/&amp;/g, "&");
    if (/^(https?:|mailto:|data:)/.test(href) || /^\/_astro\//.test(href) || /\.[a-z0-9]+$/i.test(href.split("#")[0])) continue; // other sites, and files such as stylesheets
    const [target, hash] = href.split("#");
    const dest = target === "" ? url : target.endsWith("/") ? target : target + "/";
    const html2 = pages.get(dest);
    if (!html2) { problems.push(`${url} -> ${href} (no such page)`); continue; }
    if (hash && !new RegExp(`id="${hash.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`).test(html2)) problems.push(`${url} -> ${href} (no such heading)`);
  }
}
if (problems.length) { console.error(problems.join("\n")); console.error(`${problems.length} broken link(s)`); process.exit(1); }
console.log(`Checked ${pages.size} pages: no broken internal links.`);

// Scroll movement: browsers ignore `animation: … view()`, which a CSS minifier can produce by folding
// animation-timeline into the shorthand. Then nothing moves, and nothing else looks wrong.
const css = fs.readdirSync(path.join(dist, "_astro")).filter((f) => f.endsWith(".css")).map((f) => fs.readFileSync(path.join(dist, "_astro", f), "utf8")).join("\n");
if (/animation:[^;}]*(view\(|scroll\(|\s--)/.test(css) || !/animation-timeline:\s*view\(/.test(css)) { console.error("The built CSS has lost its scroll movement: animation-timeline must stay a separate property (see build.cssMinify in astro.config.mjs)."); process.exit(1); }
console.log("The scroll movement survived the build.");
