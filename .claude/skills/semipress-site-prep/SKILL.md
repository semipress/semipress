---
name: semipress-site-prep
description: Use when the writer wants to get their Semipress site ready to go live: import all their existing posts, put in their own privacy policy and terms, write their About page, set the site's look, and back up their writing. Triggers include "get my site ready", "import all my posts", "privacy policy", "terms of service", and the second option offered at the end of setup.
---

# Getting the site ready

The writer has Semipress running with a first post. This gets the site into the shape
they'd want before putting it online. **It doesn't put it online** (that's the deploy skill) **or connect a domain.**
Do the parts in this order, one at a time, and let them skip or come back to any.

## How to behave
Same rules as the setup skill: plain words, one step at a time, no secrets in chat, never
read `.env` files, and **never write or rewrite their words**: the About page, their
bio and any edits to a policy are theirs to say. You format, fix links, move files and run
commands.

## 1. Bring over all their posts
**Use the `semipress-migrate` skill for this step** (`semipress/.claude/skills/semipress-migrate/SKILL.md`): it also keeps links between posts, handles paid posts and drafts from Substack's export, and writes a report. The short version is below, for a writer who only wants the free posts.

Explain what happens first: it reads their public Substack archive, imports each **free**
post as Markdown with its pictures, and skips paid posts (can't be read), podcast episodes,
and anything already in their folder, listing each skip and why. Buttons, subscribe forms and
videos uploaded straight to Substack don't come across; the summary counts them.

1. Ask for their Substack address (for example `https://yourname.substack.com`, or their custom domain).
2. Try three first: `npm run semi -- import --all <address> --content-dir ../content --limit 3`
   from `semipress/`. Read the summary to them. Have them open two of the posts in the Studio.
3. If they're happy, run it without `--limit`. A large archive takes a while (one post at a
   time, with a pause), and big pictures take longer; say so.
4. `npm run semi -- publish --content-dir ../content --dry-run`, tell them what it would do, then publish.
   Uploading many pictures can take a few minutes.
5. Old posts keep their Substack addresses (`/p/<slug>`) so links keep working once the site has
   the same domain; that comes at the go-live step, not now.

## 2. Their own privacy policy and terms
Explain why, plainly: while readers were on Substack, Substack's policies covered them. On
their own site, readers deal with the writer's site, so the writer needs their own.
Semipress put **templates** in `content/drafts/legal/` (`privacy.md` and `terms.md`). They are a
starting point, **not legal advice**; say that, and that they should have them reviewed by
someone qualified, especially before taking payments or if readers are in the EU, UK or California.

1. Read each template with them in plain terms. Ask whether each statement is true for
   their site; if not, they say what to change and you make only that edit.
2. Fill every `[FILL IN: ...]` blank with what they tell you (contact email; the newsletter
   provider's name). Don't guess. Publishing warns about any blank left.
3. When they're satisfied (or have had it reviewed), remove the "Template: read it..." line
   (publishing warns if it's still there) and move the file for them (they can't do this in the
   Studio): `git -C ../content mv drafts/legal/privacy.md pages/privacy.md`, likewise terms (`git mv` works the same on a Mac and on Windows, and keeps the file's history; the content folder is a Git repository from `semi init`).
   Say what you're moving and why. Check the "Last updated" date.
4. Link them in the footer: Studio, **Site**, **Footer**, add "Privacy policy" (`/privacy`) and
   "Terms of service" (`/terms`).
5. `semi publish --dry-run`, then publish. Remind them to update the pages whenever the site
   starts collecting more (accounts, comments, analytics).

## 3. About page
`content/pages/about.md` has placeholder text. **They write it.** Open it in the Studio, offer to
discuss what readers would want to know, and format what they write, but don't draft it. It's
linked from the menu already.

## 4. The look of the site
In the Studio's **Site** tab, with the live preview: publication name, homepage headline and
sub-headline, creator bio, menu and footer links, logo, icon and favicon (the picture files
go in `content/assets/`; you can copy a file there for them), and the colours and fonts
under **Theme** (the Studio warns if text is hard to read). They choose; you help with files and
explain options. Set the **Subscribe URL** to their Substack signup page (the tour explains it).
Leave **Site address** empty until they have one. Save, **Update site**, look at http://localhost:3000.

## 5. Back up their writing
Their posts live in `content/`, with a Git history **on this computer only**. If the computer
were lost, so would the writing. Say that, then walk them through a private copy on GitHub. They can
skip it ("I'll do it later"); note it and move on, without pushing.

**A private copy on GitHub** (so the writing survives losing the computer, and so they can work from a
second computer later). Say what it is in plain words: "GitHub will hold a private copy of your writing folder
that only you can see. Nothing is published, and Semipress only sends changes when you press **Push** in the Studio."
Then, one step at a time:
1. **A GitHub account.** If they don't have one: https://github.com, **Sign up** (free). They do this themselves.
2. **Let this computer talk to GitHub.** `gh --version`. If GitHub's command-line tool isn't installed, install it
   the lightest way that already works for them:
   - **Mac with Homebrew already installed** (`brew --version` prints a version): offer `brew install gh`, one command.
   - **Mac without Homebrew:** don't use an installer. GitHub's `.pkg` installer is **unsigned, so macOS blocks it** with a
     warning, and the writer must never be told to override that. Instead, fetch GitHub's own signed program (the `.zip`
     release) with Terminal commands: downloads made this way aren't blocked, and nothing needs a password. Say what you're
     about to download and from where (GitHub's official `cli/cli` releases), then one command at a time:
     1. `uname -m` (`arm64` on newer Macs, `x86_64` on older ones; the file below is `arm64` or `amd64` to match).
     2. `curl -s https://api.github.com/repos/cli/cli/releases/latest | grep -o 'https://[^"]*macOS_arm64\.zip' | head -1`
        prints the address (use `macOS_amd64\.zip` for `x86_64`).
     3. `curl -L -o /tmp/gh.zip <that address>`, then `mkdir -p ~/bin /tmp/gh-unzipped`, `unzip -q -o /tmp/gh.zip -d /tmp/gh-unzipped`,
        `cp /tmp/gh-unzipped/*/bin/gh ~/bin/gh`, and check `~/bin/gh --version`.
     This puts `gh` in the writer's `~/bin` folder, which isn't on the command path, so **use `~/bin/gh` instead of `gh` in the
     commands below** (`!~/bin/gh auth login`, `~/bin/gh auth status`, `~/bin/gh repo create ...`). Signing in lets it set up Git
     to find it by that path, so the Studio's Push works later. Never install Homebrew for them: it's a large developer
     install that needs more setup afterwards, which is more than this step is worth.
   - **Windows:** `winget install --id GitHub.cli` (or the installer from https://cli.github.com). Then they run `gh auth login` themselves in the Claude Code prompt
   by typing `!` before the command (it asks questions and opens a browser; choose GitHub.com, HTTPS, and sign in
   with the browser). Check with `gh auth status`. If you can't tell which answers to pick, ask what the screen says.
3. **Check the folder first.** From `content/`: `git status --short` should print nothing (if it lists files, ask
   what they are; don't commit for them). `git log --oneline -1` should show a commit. This folder holds their
   writing and settings only: no keys, since those live in the two settings files in `semipress/`.
4. **Make and connect the private repository.** Ask what to call it (suggest `<publication>-content`, lowercase)
   and get their agreement that it's **private**. Then, from `content/`:
   `gh repo create <name> --private --source=. --remote=origin --push`
   In plain words: it creates the empty private repository on their account, links this folder to it, and uploads
   the writing and its history. If `origin` already exists, read `git remote -v` to them and ask before changing it.
5. **Check it worked.** `git remote -v` shows the address; `git status -sb` says `main...origin/main` with nothing
   ahead. Have them open the repository's page on github.com and see their files, and that it says **Private**.
6. **Explain Push.** From now on, **Push** in the Studio's top bar sends new saved changes to that repository,
   when they choose. Semipress never pushes on its own. **Update site** is a different thing: it publishes to the site.

**If `gh auth status` already says they're signed in, skip step 2.** Prefer the `gh` route above: it needs no token. Use the
by-hand route below only if they don't want to install anything, or if `gh` can't be made to work. Don't tell them "a sign-in
window will open": a plain `git push` on a Mac has no browser sign-in, so GitHub asks for a username and a token instead.

**By hand, with a token** (the writer types the token into Terminal themselves; never into this chat, and you never see it):
1. They create an empty **private** repository on github.com (**New repository**, a name, **Private**, and **no** README or
   other files) and give you its address.
2. You run `git remote add origin <address>` from `content/`.
3. **Make a token** (explain: "GitHub doesn't accept your normal password for this. It uses a token, a password made only for
   uploading, which you can delete any time"). They go to https://github.com/settings/personal-access-tokens/new and:
   - **Token name:** for example "<publication> backup". **Expiration:** their choice, for example 1 year.
   - **Repository access:** **Only select repositories**, then pick the new repository.
   - **Permissions:** under **Repository permissions**, **Contents** set to **Read and write**.
   - **Generate token**, and copy it. Remind them not to paste it in the chat.
4. **Send the backup from Terminal** (a Mac's Terminal or Windows PowerShell; tell them how to open it). They paste
   `cd "<full path to content>"` on one line, press Return, then `git push -u origin HEAD`. When it asks for **Username** they type their
   GitHub username; for **Password** they paste the token (nothing shows while pasting; that's normal). On a Mac the keychain
   remembers it, so later pushes just work. They should see lines ending "branch 'main' set up to track 'origin/main'".
5. Check it as in step 5 above, and tell them to delete the token on github.com (Settings, Developer settings) if they ever stop using it.
Say it plainly: this route is longer than the `gh` one, which is why `gh` is recommended.

**Only if they say they already use Google Drive:** say, in one sentence and without walking through Drive's screens
(they change): "If you already use Google Drive, you can also back up just the `content/` folder there as an extra copy.
Don't sync the whole publication folder, because it contains your secret keys, and don't edit the same folder from two
computers through Drive; use GitHub for that." Don't bring it up otherwise.

## Finish
Summarise what's ready and what isn't. Next is putting the site online
(`semipress/.claude/skills/semipress-deploy/SKILL.md`): offer it, and say it needs an account
with a hosting company (it helps them choose between Netlify, Railway and Vercel; they should read
the host's current terms for businesses and paid publications before relying on a free plan). A custom domain comes after that and isn't
covered yet. Don't start deploying unless they say yes. Offer the tour
(`semipress/.claude/skills/semipress-tour/SKILL.md`) if they haven't seen it.
