// Turns a Markdown file from the repo's docs/ folder into a page of the docs
// site: adds the frontmatter Starlight wants, drops the file's own top
// heading (Starlight shows the title), and points links at the right place.
// The repo's Markdown stays the single source; nothing here is edited by hand.
import { posix } from "node:path";

const GITHUB = "https://github.com/semipress/semipress/blob/main/";

// The pages on the site, in sidebar order. `src` is relative to the repo root.
export const PAGES = [
  { src: "docs/getting-started.md", slug: "getting-started", path: "getting-started", title: "Getting started", description: "From nothing to your own site running on your computer, then online, set up with Claude Code." },
  { src: "docs/moving-from-substack.md", slug: "moving-from-substack", path: "moving-from-substack", title: "Moving from Substack", description: "Bring your posts, your links and your own domain over from Substack to your own site." },
  { src: "docs/guide/how-it-works.md", slug: "how-it-works", path: "guide/how-it-works", title: "How Semipress works", description: "What works today, what gets published, and what the public site does." },
  { src: "docs/guide/guided-setup.md", slug: "guided-setup", path: "guide/guided-setup", title: "Guided setup and the skills", description: "How Claude Code sets Semipress up, tours it, updates it and puts it online." },
  { src: "docs/guide/setting-up-by-hand.md", slug: "setting-up-by-hand", path: "guide/setting-up-by-hand", title: "Setting up by hand", description: "Set Semipress up yourself, without the guided setup." },
  { src: "docs/guide/the-semi-command.md", slug: "the-semi-command", path: "guide/the-semi-command", title: "The semi command", description: "The command that publishes your files to your database, and what its output means." },
  { src: "docs/guide/publishing-and-addresses.md", slug: "publishing-and-addresses", path: "guide/publishing-and-addresses", title: "Dates, addresses and search", description: "Publish dates, renaming and removing, redirects, link previews, the feed and search engines." },
  { src: "docs/guide/more-commands.md", slug: "more-commands", path: "guide/more-commands", title: "migrate, update, import and doctor", description: "The commands that set up the database, update Semipress, bring posts over and check your setup." },
  { src: "docs/guide/the-studio.md", slug: "the-studio", path: "guide/the-studio", title: "The Studio", description: "The local app for writing, diagrams, search text and publishing." },
  { src: "docs/guide/using-extensions.md", slug: "using-extensions", path: "guide/using-extensions", title: "Using extensions", description: "Install, turn on and remove extensions." },
  { src: "docs/guide/writing-an-extension.md", slug: "writing-an-extension", path: "guide/writing-an-extension", title: "Writing an extension", description: "How to build an extension: its parts, directives, email, migrations and tests." },
  { src: "docs/guide/email.md", slug: "email", path: "guide/email", title: "Email", description: "Sending one email at a time for extensions, and how the email looks." },
  { src: "docs/guide/site-settings-and-theme.md", slug: "site-settings-and-theme", path: "guide/site-settings-and-theme", title: "Site settings and theme", description: "Everything in site.yml: copy, images, the theme, and making a change live." },
  { src: "docs/guide/writing-workflow.md", slug: "writing-workflow", path: "guide/writing-workflow", title: "From a Google Doc to a post", description: "How a post gets from a Google Doc onto the site, the writing style guide and the post folder." },
  { src: "docs/guide/diagrams.md", slug: "diagrams", path: "guide/diagrams", title: "Diagrams", description: "Make and refine diagrams from your own text, and the diagram style guide." },
  { src: "docs/reference/site-yml.md", slug: "site-yml", path: "reference/site-yml", title: "site.yml fields", description: "Every setting in site.yml, generated from the code." },
  { src: "docs/reference/content-fields.md", slug: "content-fields", path: "reference/content-fields", title: "Post, page and series fields", description: "Every field you can set on a post, page or series, and the directives you can write in a post." },
  { src: "docs/reference/commands.md", slug: "commands", path: "reference/commands", title: "Command reference", description: "Every semi command with its help text." },
  { src: "docs/reference/extension-api.md", slug: "extension-api", path: "reference/extension-api", title: "Extension API reference", description: "Every type and function in @semipress/extension-api." },
];

const bySrc = new Map(PAGES.map((p) => [p.src, p]));
const q = (s) => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

function mapLink(target, from) {
  if (/^([a-z][a-z0-9+.-]*:|\/\/)/i.test(target) || target.startsWith("#")) return target;
  const [file, hash] = target.split("#");
  // Resolve against the folder of the page the link is in, to a path from the repo root.
  const resolved = posix.normalize(posix.join(posix.dirname(from), file));
  const page = bySrc.get(resolved);
  if (page) return `/docs/${page.path}/${hash ? "#" + hash : ""}`;
  // Anything else lives in the repo: send readers to it on GitHub.
  return GITHUB + resolved + (hash ? "#" + hash : "");
}

function rewriteLinks(text, from) {
  // Matches the `](address)` part, so a link whose text holds inline code still works.
  return text.replace(/(\]\()([^)\s]+)(\))/g, (whole, open, target, close) => open + mapLink(target, from) + close);
}

export function convertDoc(markdown, page) {
  // Leave fenced code and inline code exactly as written.
  const parts = markdown.split(/(```[\s\S]*?```|`[^`\n]*`)/g);
  const body = parts.map((part, i) => (i % 2 === 1 ? part : rewriteLinks(part, page.src))).join("");
  const withoutTitle = body.replace(/^# .*\n+/, "");
  return `---\ntitle: ${q(page.title)}\ndescription: ${q(page.description)}\nslug: docs/${page.path ?? page.slug}\n---\n\n${withoutTitle}`;
}
