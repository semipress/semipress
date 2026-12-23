// Turns a Markdown file from the repo's docs/ folder into a page of the docs
// site: adds the frontmatter Starlight wants, drops the file's own top
// heading (Starlight shows the title), and points links at the right place.
// The repo's Markdown stays the single source; nothing here is edited by hand.
const GITHUB = "https://github.com/semipress/semipress/blob/main/";

// The pages on the site, in sidebar order. `src` is relative to the repo root.
export const PAGES = [
  { src: "docs/getting-started.md", slug: "getting-started", title: "Getting started", description: "From nothing to your own site running on your computer, then online, set up with Claude Code." },
  { src: "docs/moving-from-substack.md", slug: "moving-from-substack", title: "Moving from Substack", description: "Bring your posts, your links and your own domain over from Substack to your own site." },
];

const bySrc = new Map(PAGES.map((p) => [p.src.split("/").pop(), p]));
const q = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

function mapLink(target) {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(target) || target.startsWith("#")) return target;
  const [file, hash] = target.split("#");
  const base = file.split("/").pop();
  const page = bySrc.get(base);
  if (page && !file.startsWith("../")) return `/docs/${page.slug}/${hash ? "#" + hash : ""}`;
  // Anything else lives in the repo: send readers to it on GitHub.
  const path = file.replace(/^(\.\.\/)+/, "").replace(/^\.\//, "");
  return GITHUB + (file.startsWith("../") ? path : "docs/" + path) + (hash ? "#" + hash : "");
}

function rewriteLinks(text) {
  return text.replace(/(!?\[[^\]]*\]\()([^)\s]+)(\))/g, (whole, open, target, close) => (open.startsWith("!") ? whole : open + mapLink(target) + close));
}

export function convertDoc(markdown, page) {
  // Leave fenced code and inline code exactly as written.
  const parts = markdown.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
  const body = parts.map((part, i) => (i % 2 === 1 ? part : rewriteLinks(part))).join("");
  const withoutTitle = body.replace(/^# .*\n+/, "");
  return `---\ntitle: ${q(page.title)}\ndescription: ${q(page.description)}\nslug: docs/${page.slug}\n---\n\n${withoutTitle}`;
}
