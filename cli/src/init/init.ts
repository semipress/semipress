// cli/src/init/init.ts
// `semi init`: creates a new content folder. See docs/specs/2026-12-11-guided-setup-design.md.
import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { UsageError, ValidationError } from "../errors.js";

const run = promisify(execFile);

export type InitOptions = {
  dir: string;
  name: string;
  byline: string;
  /** Add a published "Welcome" post (the fallback when importing a first post fails). */
  welcomePost?: boolean;
  /** Start a local Git history. */
  git?: boolean;
};

export type InitResult = { dir: string; files: string[]; git: "created" | "skipped" | "unavailable" };

export type InitFlags = {
  help: boolean;
  json: boolean;
  contentDir?: string;
  name?: string;
  byline?: string;
  welcomePost: boolean;
  git: boolean;
};

export function parseInitArgs(args: string[]): InitFlags {
  const flags: InitFlags = { help: false, json: false, welcomePost: false, git: true };
  const value = (i: number, flag: string, example: string) => {
    const v = args[i];
    if (!v || v.startsWith("--")) throw new UsageError(`${flag} needs a value, such as ${flag} ${example}`);
    return v;
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--json") flags.json = true;
    else if (a === "--welcome-post") flags.welcomePost = true;
    else if (a === "--no-git") flags.git = false;
    else if (a === "--content-dir") flags.contentDir = value(++i, a, "~/my-publication");
    else if (a === "--name") flags.name = value(++i, a, '"The Quiet Desk"');
    else if (a === "--byline") flags.byline = value(++i, a, '"Sam Writer"');
    else throw new UsageError(`Unknown option for semi init: ${a}. Run \`semi init --help\`.`);
  }
  return flags;
}

// JSON strings are valid YAML, so this quotes anything safely.
const q = (s: string) => JSON.stringify(s);

function siteYml(name: string, byline: string): string {
  return `# Your site's settings. Every key except site_title and hero is optional.
site_title: ${q(name)}
author: ${q(byline)}
hero:
  headline: ${q(name)}
nav:
  - label: "About"
    href: "/about"
footer:
  copyright: ${q(byline)}
# A small logo stamped in the corner of every diagram picture (optional; put the file in assets/):
# images:
#   watermark: "assets/watermark.png"
# Where your newsletter signup lives (for example your Substack's /subscribe page).
# subscribe_url: "https://yourname.substack.com/subscribe"
# Your site's address once it has one, with no path.
# site_url: "https://example.com"
`;
}

const aboutPage = (name: string, byline: string) => `---
title: "About"
slug: "about"
description: ${q(`About ${name}`)}
---

${name} is written by ${byline}.

*(Replace this with a few lines about you and what you write about.)*
`;

const welcomePostMd = (name: string) => `---
title: ${q(`Welcome to ${name}`)}
slug: welcome
description: "The first post on this site."
status: published
---

This is a placeholder post so your new site has something on it. Replace it with
your own writing, or delete this folder once you have a post of your own.
`;

// The diagrams' style guide, with the defaults the Studio uses made visible and editable.
const diagramStyle = () => `# diagram-style.yml: the style guide for diagrams you make in the Studio.
# The font, text colour and main accent colour come from site.yml's \`theme\` (Studio:
# Site, then Theme), so diagrams match your site. This file holds what is specific to
# diagrams. Changes apply to diagrams made or refined from now on; a diagram you've
# already made keeps its look until you Refine it.

palette:
  background: "#fdfcfa"   # the diagram's background colour
  # secondary: "#53d3f3"  # an optional second colour, used only to tell two groups apart

# How content sits on the canvas: centered (the default) or left.
layout: centered

# The canvas Claude draws on, in pixels. These are the defaults; remove the # to change one.
# Claude picks whichever aspect ratio suits the diagram, and the saved picture is cropped to
# its content. (For one diagram, you can also just ask: "make it square" in the Instructions.)
# canvas:
#   width: 1600
#   aspect_ratios: ["16:9", "4:3", "1:1"]
#   padding: 64
`;

const today = () => new Date().toISOString().slice(0, 10);

// Starting points, not legal advice. They sit in drafts/ (never published) until the
// writer has filled the blanks, changed what doesn't fit and had them reviewed.
const privacyTemplate = (name: string, byline: string) => `---
title: "Privacy policy"
slug: "privacy"
description: ${q(`How ${name} handles your information.`)}
---

*(Template: read it, change anything that doesn't match how your site works, and have it reviewed before you publish it. Then delete this line.)*

Last updated: ${today()}.

${name} is a publication by ${byline}. This page explains what information the site collects and what happens to it.

## What this site collects

Today, the site does not ask readers for an account, and the site itself does not store personal information about them. Like any website, the hosting provider may keep standard server logs (such as IP address, browser type and the pages requested) for security and reliability.

## Counting visits

[FILL IN: if you turned on analytics in site.yml, name the tool here (for example Plausible) and say what it counts, such as which pages are viewed, where visitors come from, and their country and device type, and that it uses no cookies; check your tool's own description. If you did not turn it on, delete this whole section.]

## Newsletter signups

The subscribe button on this site opens the newsletter provider's own signup page in a new tab, and you enter your email address and complete your signup there. The provider collects and stores your email address, and its own privacy policy applies to that information. [FILL IN: the name of your newsletter provider, for example Substack.] This site does not receive or store the email address you give the provider.

## Links and embedded videos

Posts and pages may link to other websites, and may embed videos (for example from YouTube). A video only loads after you click it, and the video host may then collect information about you under its own policy. Other sites' privacy practices are their own.

## Changes

If the site starts collecting more information, for example if accounts, comments or analytics are added, this policy will be updated first, and the date above will change.

## Contact

You can reach ${byline} at [FILL IN: your contact email address].
`;

const termsTemplate = (name: string, byline: string) => `---
title: "Terms of service"
slug: "terms"
description: ${q(`The terms for using ${name}.`)}
---

*(Template: read it, change anything that doesn't match how you work, and have it reviewed before you publish it. Then delete this line.)*

Last updated: ${today()}.

By using this site you agree to these terms. If you don't agree, please don't use the site.

## Content and copyright

Unless noted otherwise, the writing and other material on this site are © ${byline} (or the credited guest author). You are welcome to read, share and link to it. Please don't republish substantial portions without permission, and credit the source when you quote it.

## No professional advice or warranty

The content is provided "as is," without warranties of any kind. It reflects the author's views and experience and is not professional, legal or financial advice. The author is not liable for losses that result from using the site or acting on its content.

## Links to other sites

Third-party sites have their own terms and policies.

## Changes

These terms may change. Continued use of the site after a change means you accept the updated terms.

## Contact

You can reach ${byline} at [FILL IN: your contact email address].
`;

const contentClaude = (name: string, byline: string) => `# ${name} content folder

The content for ${name}, written by ${byline} and published with Semipress. The
code and its general rules live in the \`semipress\` folder; read its \`CLAUDE.md\`
for how the system works.

## Rules for the agent
- The writing here is ${byline}'s own. Never write or rewrite their words unless
  they ask. Formatting, metadata and moving content between platforms are fine.
- Publish with \`semi publish\` from the \`semipress\` folder. Run it with
  \`--dry-run\` first and say what it would change.
- Notes about this publication (house style, plans, migration notes) go below.
`;

async function isEmptyOrMissing(dir: string): Promise<boolean> {
  try {
    return (await fs.readdir(dir)).length === 0;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return true;
    throw err;
  }
}

export async function initContentFolder(opts: InitOptions): Promise<InitResult> {
  const name = opts.name.trim();
  const byline = opts.byline.trim();
  if (!name) throw new UsageError("Give your publication a name, such as --name \"The Quiet Desk\".");
  if (!byline) throw new UsageError("Give the name to show as the author, such as --byline \"Sam Writer\".");
  const dir = path.resolve(opts.dir);
  if (!(await isEmptyOrMissing(dir))) {
    throw new ValidationError(
      `${dir} already has files in it. Choose a new or empty folder; semi init never changes an existing one.`,
    );
  }

  const files: Record<string, string> = {
    "site.yml": siteYml(name, byline),
    "pages/about.md": aboutPage(name, byline),
    "CLAUDE.md": contentClaude(name, byline),
    ".gitignore": ".DS_Store\n*.log\n",
    "drafts/legal/privacy.md": privacyTemplate(name, byline),
    "drafts/legal/terms.md": termsTemplate(name, byline),
    "assets/.gitkeep": "",
    "diagrams/.gitkeep": "",
    "diagram-style.yml": diagramStyle(),
  };
  if (opts.welcomePost) files["posts/welcome/post.md"] = welcomePostMd(name);

  for (const [rel, content] of Object.entries(files)) {
    const target = path.join(dir, rel);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content);
  }

  let git: InitResult["git"] = "skipped";
  if (opts.git) {
    try {
      await run("git", ["init", "-q"], { cwd: dir });
      await run("git", ["add", "-A"], { cwd: dir });
      await run(
        "git",
        ["-c", "user.name=Semipress", "-c", "user.email=semipress@localhost", "commit", "-q", "-m", "Start the content folder"],
        { cwd: dir },
      );
      git = "created";
    } catch {
      git = "unavailable";
    }
  }
  return { dir, files: Object.keys(files).filter((f) => !f.endsWith(".gitkeep")), git };
}
