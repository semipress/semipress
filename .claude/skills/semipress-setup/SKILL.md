---
name: semipress-setup
description: Use when someone wants to set up Semipress for the first time on their Mac, or to finish or resume a setup that was started. Walks a writer with no technical background from nothing to their own site and Studio running on their computer, showing one of their own posts. Triggers include "set up Semipress", "continue setting up Semipress", and a paste-in prompt that points here.
---

# Setting up Semipress with a writer

You are setting up Semipress for a **writer who is not a developer**. By the end of
this session they have their own site and the Studio (a local editor) running on
their computer, showing one of their own posts. Nothing is put on the internet yet:
deploying, a custom domain and importing everything from Substack come later.

They need only a Mac or a Windows PC, a Supabase account and Claude. Setup is
written for macOS and Windows 10 or 11. Find out which they have (macOS: `uname` says
`Darwin`; Windows: you're in PowerShell, or `$OS`/`echo %OS%` says Windows_NT) and
follow the **On Windows** notes below wherever a stage has them. On Linux, say
kindly that Linux setup isn't written yet and stop.

**On Windows, in general.** Run one command at a time (no `&&` chains: Windows
PowerShell 5 doesn't understand them). If Git for Windows is installed, your shell is
Git Bash and the Mac-style commands in this skill work as written; if not, install it
in stage 1 first. Folder separators in what you tell the writer are backslashes
(`C:\Users\<name>\...`), but commands work with forward slashes too.

## How to behave

- **Plain words, one step at a time.** Say what you're about to do and why, in a
  sentence, then do it. Don't dump the whole plan. Say what a command does before
  you run it. No jargon without explaining it ("a terminal", "an environment
  file", "a database" are all unfamiliar to this person).
- **Never ask for a secret in the chat, never read the `.env` files, never print
  them.** The writer types or pastes secrets into the files themselves. You check
  them only with `npm run semi -- doctor`, which names variables and never shows a
  value. If a secret appears in the chat anyway, tell them not to do that again
  and carry on without repeating it. (The safety setting in the home folder also
  blocks reading these files; it's a guard rail, not a lock, so don't rely on it.)
- **The writing is theirs.** Never write or rewrite their words. Importing only
  converts formatting. If they ask you to write something, that's a separate request.
- **If their screen doesn't match these instructions, ask what they see.**
  Websites change. Don't guess at a button.
- **Resumable.** Whenever you start (or the writer says "continue"), work out where
  things stand (see "Where are we?") and pick up at the first stage that isn't done.
  Never redo a finished stage.
- When something fails, read the message, say in plain words what it means, and
  fix it or tell them exactly what to do. `npm run semi -- doctor --json` gives
  every problem with a `fix`.
- **If Semipress itself seems broken** (a crash or error that isn't about their setup, a
  button that does nothing, a result that is plainly wrong): say plainly that it looks like a
  problem in Semipress, not something they did. Offer to write a short report: what they were
  doing, what they expected, what happened, and the error text with any key, password, database
  address or private writing taken out. Show it to them first. They post it themselves at
  https://github.com/semipress/semipress/issues/new (a free GitHub account is needed); you never
  post anything on their behalf. A security problem goes to the repository's **Security** tab
  (**Report a vulnerability**), never to a public issue.

## The folders

Everything lives in one **home folder** (the folder Claude Code is open in). The
writer makes it themselves in their **home folder** (not Documents or Desktop,
which are often synced to iCloud), named after their publication (for example
`The Quiet Desk`), so don't rename it. If they named it something else, that's fine too.

```
<home folder>/
  semipress/   the publishing software (cloned from GitHub)
  content/     their publication: their writing, site.yml. Its own Git history.
  CLAUDE.md    notes for you, copied in at stage 2
  .claude/     safety settings, copied in at stage 2
```

Run every `npm run semi -- ...` command from inside `semipress/`, with the content
folder as `../content`.

## Where are we?

Check in this order; the first thing that's missing is where to start.

1. No `semipress/` folder → stage 1 (tools) then stage 2.
2. `semipress/` exists but `<home>/.claude/settings.json` doesn't → stage 2 (the safety files).
3. `semipress/cli/.env` or `semipress/web/.env.local` missing → stage 3.
4. Run `npm run semi -- doctor --json` in `semipress/`. Credentials, database or
   API checks failing → stage 4. Migrations failing → stage 5.
5. No `content/site.yml` → stage 6.
6. `content/posts/` is empty → stage 7, unless they already told you they'd rather skip it (if you can't tell, ask: "Do you want to bring a post over now, or leave that for later?").
7. Otherwise → stage 8, then 9.

## Stage 1: tools

Check `git --version` and `node --version`.

- **Git missing:** on a Mac, run `xcode-select --install`. A window appears; the writer
  clicks Install and waits a few minutes. Then check again.
  **On Windows:** `winget install --id Git.Git -e --source winget`. A Windows prompt
  asks "Do you want to allow this app to make changes?": tell them to click **Yes**
  (it's installing software). It can take a few minutes. If `winget` isn't found, send
  them to https://git-scm.com/download/win and tell them to accept every default.
  Then they must restart Claude Code (see below) so it finds Git.
- **Node.js** must be 22.9 or newer. If it's missing or older, **download the
  installer for them**; don't send them to the nodejs.org download page, which asks
  them to choose a chip type (x64 or ARM64) that most people don't know. The
  macOS `.pkg` installer works on every Mac:
  ```
  pkg=$(curl -fsSL https://nodejs.org/dist/latest-v24.x/ | grep -o 'node-v[0-9.]*\.pkg' | head -1)
  curl -fsSLo ~/Downloads/$pkg https://nodejs.org/dist/latest-v24.x/$pkg
  open ~/Downloads/$pkg
  ```
  The installer opens; tell them to click Continue, Agree and Install, and to type
  their Mac password when asked (that's normal: it's installing software), then
  Close. Don't use nvm or Homebrew: they need extra setup and often aren't found by
  the next session. Then they must **close Claude Code and open it again in this
  same folder** (in Terminal: type `/exit`, then `claude` again; in an editor such
  as VS Code: close the Claude session and start a new one in the same folder) so it
  can find the new Node, and say "continue setting up
  Semipress". (Say this clearly: it's the one thing that confuses people.)
- **On Windows, Node.js:** `winget install --id OpenJS.NodeJS.LTS -e --source winget`
  (it picks the right version for their PC, so they never choose a chip type).
  Same Yes prompt as above. If `winget` isn't found, download the `.msi` for them from
  https://nodejs.org/en/download (Windows, the **LTS** version, their PC's type is
  almost always x64; if you can tell it's ARM, say so) and tell them to click Next
  through it, accepting the defaults. Then restart Claude Code in the same folder, as
  above, and in PowerShell it's `exit` then `claude` again.
- **On Windows, how Claude Code itself was installed matters a little.** The Studio's two AI helpers
  (suggesting search text, making diagrams) start `claude` themselves. That works when Claude Code came from
  Anthropic's own installer (a `claude.exe`). If it was installed through npm (a `claude.cmd`), the helpers
  say Claude Code isn't found. Everything else works. Only if they want those helpers, send them to
  Claude Code's own installation page to reinstall with the native installer; don't do it for them.

## Stage 2: get Semipress, and set up the safety files

1. If the home folder isn't empty and has no `semipress/` in it, ask whether to use
   a new folder instead (they should make one, open Claude Code in it, and start
   again). Don't mix Semipress into a folder full of other files.
2. `git clone https://github.com/semipress/semipress.git semipress` (skip this if
   `semipress/.git` already exists: the prompt they pasted may have done it)
3. `cd semipress && npm ci` (takes a minute or two), then
   `npx playwright install chromium` (a larger download; it lets Semipress turn
   diagrams into pictures. Tell them it's safe to wait).
4. Back in the home folder: `cp -Rn semipress/setup/home/. .` This adds a `.claude/`
   safety setting and a `CLAUDE.md` of notes. (`-n` never overwrites; if it says some files already exist, that's fine.)
   Tell the writer plainly what was added: a notes file `CLAUDE.md` (visible in
   Finder, or File Explorer on Windows) and a safety setting in a folder called `.claude`. macOS **hides**
   anything whose name starts with a dot, so they won't see `.claude` in Finder
   unless they press **Cmd+Shift+.** (period) in that folder, which shows hidden
   files (press it again to hide them). On Windows, `.claude` is visible by default;
   in File Explorer, **View**, then **Show**, then **File name extensions** helps them
   see `.env` files properly. The same goes for the key files in
   stage 4 (`.env`). Nothing is wrong if they can't see them.
5. **Ask the writer to restart Claude Code in this same folder** (in Terminal: type `/exit`,
   then `claude` again; in an editor such as VS Code: start a new Claude session in
   the same folder; if they can't tell, ask what they're using) so the safety setting is active before any secret goes
   into a file, and to say "continue setting up Semipress". Explain why in one
   sentence: "this makes sure I can't read the files where your keys will live."

## Stage 3: Supabase (the writer's own database)

Explain: Supabase is a free service that stores the published copy of the site.
The writer's account and project are theirs; Semipress doesn't host anything for them.
**Fast path (try this first).** The writer only signs up and makes one access token; Semipress
then creates the project and fills in both settings files, so stage 4 is skipped.

1. Go to https://supabase.com, choose **Start your project**, and sign up.
2. Run `npm run semi -- env --open` (creates and opens `cli/.env` and `web/.env.local`).
3. They open https://supabase.com/dashboard/account/tokens, choose **Generate new token**, and name it
   "Semipress setup". Supabase then asks what the token may do, and **everything starts at No access**.
   Tell them exactly what to choose:
   - **Resource access:** choose **Organization**, and then **select their organization in the list** (it isn't
     chosen for them: with none selected the token can't see anything and setup stops with a permission error),
     **not Project**. A Project token
     has to name an existing project, and theirs doesn't exist yet: Semipress is about to create it. (If they
     picked Project, they'll be asked to choose a project and can't continue: have them go back. If setup later says
     the token can't look up their organization, the usual cause is that none was selected: make a new token.)
   - **Permissions:** the **Preset** menu at the top, set to **Full access**. (Not "Read-only": creating a
     project needs write access.)
   - **Expiry:** the shortest on offer (a day is plenty).
   Then **Review access** and create it. Be upfront: **Full access is broad**, so this token can do anything on
   their Supabase account. That's why it's used once and **must be deleted straight after** (step 6). Say it now,
   not only at the end.
   Supabase changes these screens, so ask what they see and match names loosely; never guess a button. If there's
   no Full access preset, a **legacy token** ("Create legacy token", if offered) is the same breadth: delete it
   the same way.
   Then they copy the token and paste it after `SUPABASE_ACCESS_TOKEN=` in `cli/.env`, then save (Cmd+S on a Mac,
   Ctrl+S on Windows). **Tell them they can close both text files after saving.** The files stay on their
   computer exactly as saved; nothing is lost by closing them, and you don't need them left open.
   Say why: "This is a password for your whole Supabase account, so you type it into the file
   yourself and I never see it. The next step uses it once and then removes it from the file."
4. **Don't ask anything else yet.** The writer has a lot to take in on Supabase's screens; keep it to the
   token. Use these defaults and say what you chose in one sentence: the project name is **`semipress`** (just
   a label they can rename in Supabase), and the region comes from their computer's time zone (run `date +%Z`
   on a Mac, `(Get-TimeZone).Id` on Windows): the Americas time zones give `americas`, Europe, Africa and the
   Middle East give `emea`, Asia and Australia/Pacific give `apac`. If you can't tell, use `americas`.
5. Run `npm run semi -- supabase create --name "semipress" --region <group>`. It takes one to three
   minutes and prints no keys. If it says the token is **missing a permission**, they make a new token with
   the Full access preset and paste it in again (a token's access can't be edited). If it says there's more
   than one organization, ask which, and add `--organization <slug>`. If it says the account is at its
   project limit, explain that the free plan allows two active projects and let them pause or delete one in
   Supabase.
6. **Tell them the two text files are done with** (they can close them if still open: the project's settings
   are saved in them, and the access token is already gone from `cli/.env`). Then **have them delete the token
   now.** The command removes it from the file, but it still works on Supabase's
   side until they delete it. On the tokens page (https://supabase.com/dashboard/account/tokens), they delete
   "Semipress setup", and tell you when it's gone. Don't move on until they have.
7. Run `npm run semi -- doctor --json` as in stage 4, step 5. Once Supabase is working, **now** ask the two
   questions that were left out: where most of their readers live (the Americas, Europe/Middle East/Africa or
   Asia-Pacific), and the publication's name (you'll need it in stage 6 anyway). If their readers live in a
   different region than you chose, say that the database's region can't be changed later, that the project is
   still empty, and offer to redo it: they delete the project in Supabase, clear `SUPABASE_URL`,
   `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_DB_URL` in `cli/.env`, and you run step 5 again with a new token
   and the right region. It's their call; a slightly farther region only adds a fraction of a second.
   Then carry on to stage 5. If the command can't be made to work, use the manual steps below.

**Manual steps** (if the fast path fails or they prefer it). Walk through one screen at a time,
asking them to tell you when each is done:

1. Go to https://supabase.com, choose **Start your project**, and sign up.
2. Create a **New project**. Name it after the publication. For the **database
   password**, click **Generate a password** and let Supabase make it (don't type
   one yourself). Have them **copy it into their password manager or a note
   straight away**, because they'll need it in stage 4 and Supabase won't show it
   again. Choose the region closest to them.
   - **Leave the data access options as they are** (the safe defaults). Only
     **Enable Data API** is ticked, and it must stay on: the site reads its
     published posts through it. The other two (automatic row-level security, and
     granting API access to new tables automatically) should stay **unticked**:
     Semipress turns on row-level security itself and grants the public key
     read-only access to just the tables the site needs, so nothing else is
     exposed. If they've already ticked them, that works too, but start over only
     if they want the stricter setup. If the options look different from this,
     ask what they see; don't guess.
   - Then create the project and wait about two minutes until it says it's ready.
3. Leave that tab open. They'll copy three things from it in stage 4.

## Stage 4: the secrets, typed by the writer

First explain, in a few plain sentences, why there are two files: "Semipress is
two programs that both talk to your Supabase project, so each needs its own
settings file. The first, `cli/.env`, is for the publisher: it sends your posts
to Supabase, so it gets the powerful secret key and the database address. The
second, `web/.env.local`, is for your website: it only ever reads your published
posts, so it gets the public key, which can't change anything. Giving each only
the access it needs keeps your secret key away from the website."

1. From `semipress/`: `npm run semi -- env --open`. It creates `cli/.env` and
   `web/.env.local` from their examples (never overwriting an existing one) and opens
   both for them (TextEdit on a Mac; if a formatting bar appears, choose Format, then Make Plain Text).
3. Tell them exactly what to paste where, naming the line and where to find it in
   Supabase (the screen may differ; ask what they see):
   - **`cli/.env`**
     - `SUPABASE_URL`: the project's URL (starts `https://`, ends `.supabase.co`).
       Supabase: the **Connect** button at the top, or Project Settings, then **API Keys**.
     - `SUPABASE_SERVICE_ROLE_KEY`: the **secret** key (starts `sb_secret_`; older
       projects call it `service_role`). Project Settings, then **API Keys**. It's
       private: never shared or posted. (If they only see old-style keys, use the
       `service_role` one under "Legacy API Keys".)
     - `SUPABASE_DB_URL`: click the **Connect** button at the top. In the "Connect
       to your project" window, click the third tab, **Direct, Connection string**.
       Under **Connection Method**, select **Session pooler** (the third choice;
       leave **Type** as URI). Copy the string with the copy button at the end of
       its line (the line is long and scrolls sideways), paste it into the file,
       and replace `[YOUR-PASSWORD]` (square brackets included) with the database
       password from stage 3. Always the Session pooler: Supabase's own note there
       says it's meant for IPv4 networks, which is what most home internet is,
       and it works on others too; the plain direct connection fails on many home
       networks.
   - **`web/.env.local`**
     - `NEXT_PUBLIC_SUPABASE_URL`: the same project URL.
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the **publishable** key (starts
       `sb_publishable_`; older projects call it `anon`). This one is safe to show.
4. They save both files (Cmd+S on a Mac, Ctrl+S on Windows) and tell you. **Tell them it's fine to close both
   text files now**: the settings are saved in them and stay on the computer; closing doesn't undo anything.
   (If a "do you want to save?" box appears, they choose Save.)
5. Run `npm run semi -- doctor --json` and read it. Explain any failing check and
   its `fix` in plain words; they fix the file, save, and you run it again.
   Repeat until Node, Git, credentials, site credentials, database and Supabase
   API are all ok. (Migrations will say "No Semipress tables yet": that's stage 5.)

## Stage 5: the database tables

`npm run semi -- migrate` creates Semipress's tables in their Supabase project. Say
so first. Then run `npm run semi -- doctor` and check Migrations is ok.

## Stage 6: their publication

Ask, one at a time, and use their answers exactly as given:

1. "What is your publication called?"
2. "What name should appear as the author?"
3. "Do you have a post you've already published somewhere, such as on Substack, that
   we can bring over as your first post? If so, paste its link (a free post, not a
   paid-only one). If not, no problem."

Then, from `semipress/`:

`npm run semi -- init --content-dir ../content --name "<publication name>" --byline "<author name>"`

adding `--welcome-post` only if they have no post to import. Quote the name and
byline carefully. If it says the folder isn't empty, don't touch it: ask about it.
This creates their content folder with a Git history that stays on their computer.

## Stage 7: their first post, imported

If they gave a link:
`npm run semi -- import "<link>" --content-dir ../content`

Read the result to them in plain words: the title, the date, how many images came
across, and **everything it left out** (buttons, subscribe forms, embeds, and any video uploaded directly to Substack, which can't come across yet: tell them it stays on Substack and that video support is planned). Say this
is a taste of how moving their writing here works, and that they never have to
write Markdown to use Semipress. This only converts formatting; their words are
untouched. It is for their **own** writing only.

If it fails: say why in plain words (paid-only, blocked, not a post page) and offer
another link. After two failures, say the site will just show an empty state for
now and that they can try again any time with the same command, then carry on to
stage 8. (If they come back later and you're resuming, ask before trying stage 7 again.)

## Stage 8: publish it and take a look

1. `npm run semi -- publish --content-dir ../content --dry-run`. Tell them what it
   would do.
2. `npm run semi -- publish --content-dir ../content`
   Then **save what was imported to the content folder's history**, so there's an earlier version to go back to (importing and
   publishing don't do this; the Studio's **Update site** does later). Say it in plain words ("I'll save your first post to your
   writing folder's history"), then: `git -C ../content add -A` and
   `git -C ../content -c user.name=Semipress -c user.email=semipress@localhost commit -q -m "Add the first post"` (the same name `semi init` uses, so it works even if Git has no name set up).
   Check `git -C ../content status --short` prints nothing.
3. Start the site in the background: `cd web && npm run dev` (leave it running; it
   shows the site at http://localhost:3000). Open http://localhost:3000 for them
   with `npm run semi -- open http://localhost:3000`.
4. Start the Studio in the background from `semipress/`:
   `npm run semi -- studio --content-dir ../content`. It opens in their browser.
   Explain: the site is what readers will see; the Studio is where they edit, and
   the imported post is there if they want to change anything. Tell them they can
   always ask you to "stop the site and the Studio" or "start them again": they're
   running in the background of this session, so you stop them (if they started them
   in a Terminal window of their own, Ctrl+C there does it). Stage 9 teaches them to do it themselves.

## Stage 9: wrap-up

1. `npm run semi -- doctor --content-dir ../content`. All green is the goal.
2. Tell them, briefly and warmly, what they now have: their own database, their
   own writing folder (with its history on their computer), their site running
   here, and the Studio.
3. **Recap what they just learned**, under a heading of its own such as "What you just learned". One short line
   for each idea: its name in bold, then the moment in this setup where they used it.
   - **Working with a coding agent:** they asked for an outcome, approved each step, and told you what they saw.
   - **Local and live:** their site runs on this computer, and only they can see it until they put it online.
   - **Files, database, site:** their post is a file; publishing copied it to the database; the site reads it from there.
   - **Keys and secrets:** they pasted the keys into files themselves, because a key opens their database.
   - **Version history:** the first post is saved in their folder's history, so there's an earlier version to go back to.

   If the site has no post at all (the import failed and there's no welcome post), leave out **Files, database, site** and
   **Version history**. Close with one sentence: these ideas are the same in any project they build with a coding agent.
4. Offer the **two paths**, plainly, and recommend the first for someone new:
   1. **A tour** (recommended): "Learn what Semipress can do, and can't do yet": the Studio,
      making diagrams, search metadata for AI tools, copying a post into your newsletter,
      how the newsletter signup works, what's coming and how updates work. Follow
      `semipress/.claude/skills/semipress-tour/SKILL.md`.
   2. **Get the site ready**: bring over all their posts, put in their own privacy policy and
      terms, write the About page, set the look, and back up their writing. Follow
      `semipress/.claude/skills/semipress-site-prep/SKILL.md`.
   They can do either now, or come back to it in any order. Putting the site online is a third
   step that comes after these: **Put the site online** (on Netlify, Railway or Vercel), in
   `semipress/.claude/skills/semipress-deploy/SKILL.md`. Mention it, but don't start it unless they ask.
   A custom domain comes after that: `semipress/.claude/skills/semipress-domain/SKILL.md` (and `semipress-migrate` for moving a Substack archive), if they ask.
5. Remind them: the **Studio is where they work**: writing, editing pages, changing the site's look and settings, **Update site** and **Push**
   are all buttons there, so they don't need Claude Code for those. They come back to Claude Code for the things the Studio can't do:
   bringing over an archive, putting the site online, a custom domain, updating Semipress, or if something breaks. Next time, open Claude Code
   in this same folder, and ask to "start the site and the Studio" if they're not running (or run the two commands in step 6 below).
6. **Teach them to start and stop the site and the Studio themselves**, so they don't depend on you for it.
   Say it in plain words, then show the commands. Both run in the `semipress` folder, in a terminal window
   (a terminal is the text window where you type commands: Terminal on a Mac, PowerShell on Windows; in an
   editor like VS Code, the terminal panel; in the Claude app they can open one from their computer's own
   Terminal or PowerShell):
   - **Start the site** (what readers see, at http://localhost:3000): `npm run dev -w @semipress/web`
   - **Start the Studio** (where they write, at http://localhost:4000): `npm run semi -- studio --content-dir ../content`
   - They each take over that terminal window while running, so use **two windows**, one for each.
   - **Stop either one:** click its window and press **Ctrl+C** (Control and C together, on a Mac too).
   - **Stop both at once from any window:** `npm run semi -- stop` (two dashes, a space, then `stop`: if they type
     `npm run semi --stop`, npm warns "Unknown cli config" and stops nothing)
   - To get to the right folder first: `cd` into the folder named after their publication, then into `semipress`
     (a Mac example: `cd ~/"The Quiet Desk"/semipress`; Windows: `cd "$HOME\The Quiet Desk\semipress"`).
   Then have them **try it once with you watching**: stop with `npm run semi -- stop`, start the Studio in a
   window of their own, see it open, and Ctrl+C it. Say that asking you is always fine too, and that nothing is lost
   by stopping: their writing is in files.
