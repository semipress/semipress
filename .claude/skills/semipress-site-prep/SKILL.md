---
name: semipress-site-prep
description: Use when the writer wants to get their Semipress site ready to go live: make the site look like theirs, put in their own privacy policy and terms, write their About page, import all their existing posts, and back up their writing. Triggers include "get my site ready", "import all my posts", "privacy policy", "terms of service", and the second option offered at the end of setup.
---

# Getting the site ready

The writer has Semipress running with a first post. This gets the site into the shape
they'd want before putting it online. **It doesn't put it online** (that's the deploy skill) **or connect a domain.**
Do the parts in this order, one at a time, and let them skip or come back to any.

**The Studio first.** The point of Semipress is that the writer works in the Studio, not in a terminal. For everything
below that the Studio can do (the look, editing a page, writing the About page, changing the footer), **tell them where to
click and let them do it themselves**; open the Studio for them if it isn't running (`npm run semi -- studio --content-dir ../content` starts it and opens it in their browser). You do only what the Studio can't: running the import, the GitHub backup, and the small bits of plumbing noted
below. Close each part by saying where in the Studio they'll come back to it, and that they only need you for things like
bringing over an archive, putting the site online, a custom domain or an update.

## How to behave
Same rules as the setup skill: plain words, one step at a time, no secrets in chat, never
read `.env` files, and **never write or rewrite their words**: the About page, their
bio and any edits to a policy are theirs to say. You format, fix links, move files and run
commands.

## 1. Make the site look like theirs
This is the part most writers care about most, so give it the time. **They do it in the Studio**; you point and explain.
Open the Studio's **Site** tab (it has a live preview beside the settings). Walk through, one area at a time,
and let them try things and see the preview change:
- **Name and headline:** the publication name, the homepage headline and sub-headline, their bio.
- **Colours:** **Theme**, then the text, background, accent and muted colours: each has a colour picker, the sample beside it
  changes as they choose, and the Studio warns if the text gets hard to read. Try a few; **Use default** undoes any of them.
- **Fonts:** be straight about this: Semipress's own fonts are **Source Serif 4 for titles and Inter for text**, and those are what
  the site uses until they add another. There's no menu of other fonts built in. Ask once: "Would you like a different font for
  your titles or your text?" If not, move on. If so, follow **Adding a font** below.
- **Logo, icon and favicon:** the picture files go in `content/assets/` (offer to copy a file there for them, since that's a
  file move the Studio can't do).
- **Menu and footer:** the links in the header and footer.
- **Subscribe URL:** their newsletter provider's signup page (the tour explains it).
Leave **Site address** empty unless they already have the domain they'll use. Then **Update site** (top bar), and look at
http://localhost:3000 together. Remind them they can come back to the Site tab any time, with no help from you.

### Adding a font
Say what you're doing in plain words: "A font is a file. I'll fetch the font you pick into your content folder's `assets/fonts` folder,
and you'll choose it in the Studio."
1. **They choose.** They browse https://fonts.google.com (free, open licences that allow use on a website), pick a font for titles
   and/or text, and tell you its **exact name**, for example "Lora" or "Playfair Display". One font can do both. A **paid font** needs
   a licence that allows use on a website, which is their responsibility; don't fetch fonts from random sites.
2. **You fetch the files**, after saying what and from where: Fontsource's copy of Google's open fonts, served by jsDelivr.
   The font's id is its name in lowercase with hyphens (`Playfair Display` is `playfair-display`). From `semipress/`:
   - Make the folder: `mkdir -p ../content/assets/fonts` (in Windows PowerShell use `New-Item -ItemType Directory -Force ../content/assets/fonts` instead: `mkdir -p` is not reliable there).
   - Regular, bold and italic, one command each (in Windows PowerShell write `curl.exe`, not `curl`: plain `curl` there is a different command that doesn't take these options; the options after it are the same):
     `curl -fL -o ../content/assets/fonts/<id>-400.woff2 https://cdn.jsdelivr.net/fontsource/fonts/<id>@latest/latin-400-normal.woff2`
     then the same with `latin-700-normal` (bold) and `latin-400-italic` (italic, if they use it; skip it if that file isn't found).
   - **If the font has a variable version**, one file covers every weight, so try it first:
     `curl -fL -o ../content/assets/fonts/<id>.woff2 "https://cdn.jsdelivr.net/fontsource/fonts/<id>:vf@latest/latin-wght-normal.woff2"`.
     If it says not found, use the three files above. Check each file arrived (`ls -l ../content/assets/fonts`, or `Get-ChildItem ../content/assets/fonts` in Windows PowerShell, where `ls -l` isn't valid; none should be tiny or empty).
   - These are the **latin** letters: right for English and most European languages. For Cyrillic, Greek, Vietnamese or accented Latin
     beyond that, replace `latin` in the file names with `cyrillic`, `greek`, `vietnamese` or `latin-ext` (ask which they write in).
   - If a download fails (a name typo is most likely), check the exact name at https://fontsource.org/fonts; or they can download the font from
     Google Fonts themselves, and you move the `.woff2`, `.ttf` or `.otf` files from Downloads into `content/assets/fonts/`.
3. **They apply it in the Studio**: **Site**, **Theme**, **Fonts**. In the **Heading font** (titles) or **Body font** (text) box they type the
   family name **exactly** (for example `Lora`), then tick that font's files in the list below (the Studio lists everything in `assets/`
   and describes each file's weight and style). The **Sample** beside it changes as they go. If they didn't tick a bold file, the Studio says
   so; the bold file (`700`) fixes it. Then **Update site** and look at http://localhost:3000.
4. If the sample doesn't change, the name isn't an exact match or no file is ticked: check both with them.

## 2. Their own privacy policy and terms
Explain why, plainly: while readers were on a platform such as Substack, that platform's policies covered them. On
their own site, readers deal with the writer's site, so the writer needs their own. Semipress put **templates** in
`content/drafts/legal/` (`privacy.md` and `terms.md`). They are a starting point, **not legal advice**; say that, and that
they should have them reviewed by someone qualified, especially before taking payments or if readers are in the EU, UK or
California.

**Ask only two questions**, because they're the only blanks in the templates:
1. **Which newsletter provider do you use?** (Substack, Beehiiv, Ghost, Mailchimp, or none yet.) It goes in the "Newsletter
   signups" section, where the template says the provider collects the reader's email.
2. **What email address should readers use to contact you?** It goes in the "Contact" section of both pages.

Then you do the plumbing, and **they** do the reviewing:
1. Fill the two blanks (`[FILL IN: ...]`) with exactly what they told you. Don't guess, and make no other edit.
2. Move both files into their pages, so they appear in the Studio (a file move the Studio can't do; say what and why):
   `git -C ../content mv drafts/legal/privacy.md pages/privacy.md`, likewise `terms.md` (`git mv` keeps the history and works the same
   on a Mac and on Windows; the content folder is a Git repository from `semi init`).
3. Add the two links to the footer for them in `site.yml` (a small plumbing edit): "Privacy policy" (`/privacy`) and "Terms of service"
   (`/terms`), so they show under the **Footer** in the Studio's Site tab.
4. Then **send them to the Studio** to read and edit: **Pages**, **Privacy policy** and **Terms of service**. Tell them each page opens
   with a line starting "Template: read it...": they read the page, change anything that doesn't match how their site works, and
   **delete that line when they're happy** (publishing warns while it's still there). Offer to talk through any sentence in plain words,
   but they make the edits. Have them check the "Last updated" date.
5. They press **Update site**. **These pages are published the next time they update the site**, so say plainly that nothing is
   online yet, but that they must finish reviewing before the site goes online. Remind them to update the pages whenever the site
   starts collecting more (accounts, comments, analytics). If their `site.yml` has an `analytics` setting (or they turn one on), the privacy page must name that tool and say what it counts; offer to word it, but they approve it.

## 3. About page
`content/pages/about.md` has placeholder text, and the menu already links to it. **They write it, in the Studio:** **Pages**,
**About**. Don't draft it. Offer to talk through what readers would want to know (who they are, what they write about, why
someone should subscribe), and say you can help format it or fix a link afterwards. If they ask you to "make it sound better",
help only with formatting, spelling and structure they ask for; never add claims or wording of your own.

## 4. Bring over all their posts (if they want to)
This isn't needed to try the Studio or put the site online, so offer it and let them skip or do it later. **Use the `semipress-migrate` skill for this step** (`semipress/.claude/skills/semipress-migrate/SKILL.md`): it also keeps links between posts, handles paid posts and drafts from Substack's export, and writes a report. The short version is below, for a writer who only wants the free posts.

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
3. **Check the folder first.** From `content/`: `git status --short` should print nothing. If it lists files, ask what they are. If they're only the writer's own posts, pages, diagrams or pictures (importing and publishing don't save them to history; **Update site** in the Studio does), say so and, with their OK, save them: `git add -A`, then `git -c user.name=Semipress -c user.email=semipress@localhost commit -q -m "Save my writing"`. If it lists anything else, don't commit it; ask first. `git log --oneline -1` should show a commit. This folder holds their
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
the host's current terms for businesses and paid publications before relying on a free plan). A custom domain comes after that (`semipress/.claude/skills/semipress-domain/SKILL.md`). Don't start deploying unless they say yes. Offer the tour
(`semipress/.claude/skills/semipress-tour/SKILL.md`) if they haven't seen it.
