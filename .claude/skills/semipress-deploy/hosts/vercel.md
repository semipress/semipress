# Putting the site online on Vercel

This route builds the site on Vercel from a private copy of Semipress's code on the writer's
GitHub. It was run end to end on a real Vercel account by the project's author on 2026-12-29 (Create Project, then Deploy, with the two values set on
the setup screen), but no other writer has used it yet. Vercel's and GitHub's screens change:
when the writer's screen doesn't match, ask what they see. Never guess at a button.

## Say this before starting (plain words, in your own phrasing)
- Vercel's free plan is for **personal, non-commercial** sites. If the site will earn money
  (sponsorships, paid posts, ads), they need a paid plan. Tell them to read Vercel's current terms;
  don't state prices or limits yourself.
- Vercel builds the site from a copy of Semipress's code kept on GitHub. That copy holds **no
  writing and no keys**.

## What they need
1. A **GitHub** account (free). They may already have one from backing up their writing.
2. A **Vercel** account. Signing up with their GitHub account is simplest.

## 1. Their own copy of Semipress on GitHub
Explain: Vercel can only build code that lives on GitHub in an account the writer controls, so
they get their own private copy of the code. It stays linked to the original so updates still
work, and it can't send anything back to the original.

**1a. Let this computer talk to GitHub.** `gh --version`. If GitHub's command-line tool isn't
installed, have them download the macOS installer from https://cli.github.com and run it (like
installing Node in setup). Then they sign in: they run `gh auth login` themselves in the Claude
Code prompt by typing `!` before the command (it asks questions and opens a browser; choose
GitHub.com, HTTPS, and sign in with the browser). Check with `gh auth status`. If you
can't tell which answers to pick, ask what the screen says.
(If they'd rather not install anything: they can create an empty **private** repository on
github.com by hand and give you its address; then use the same git commands below with that
address instead of `gh repo create`. Pushing then needs a token, which is harder for a first
timer, so recommend `gh`.)

**1b. Make the copy.** Ask what to call it (suggest `<publication>-site`, lowercase). With their
agreement, from `semipress/`:
```
git remote rename origin upstream
git remote set-url --push upstream DISABLED-pull-only
gh repo create <name> --private --source=. --remote=origin --push
git branch -u upstream/main main
```
What each does, in plain words: rename the link to the original, make it read-only for safety,
create their private repository and upload the code, then make updates keep coming from the
original. Check `git remote -v` and `git status -sb` (it should say `main...upstream/main`).
If a command fails, read the message to them; don't improvise around it.

## 2. Create the project on Vercel
They do this on vercel.com; you guide one screen at a time and ask what they see. **Vercel's screens change, and
button labels differ**; match by meaning. The thing to get across first: **the setup screen has a "Create Project" button, and
the settings and the two values must be filled in on that screen before they press it.** Creating the project is a separate step
from deploying: **after "Create Project", a "Deploy" button appears**, and only then does the first build start. If they press Create
Project too early, they have to hunt for the settings afterwards.

**2a. Start the project.**
1. Go to https://vercel.com/new (or **Add New**, then **Project**). New to Vercel: choose **Continue with GitHub** and the free Hobby plan.
2. If it asks for access to GitHub, choose **Only select repositories** and pick the repository you just made.
3. Click **Import** next to it. This opens the **setup screen** (often headed "New Project"). **Don't press Create Project yet.**

**2b. Fill in the setup screen, top to bottom, before Create Project.**
1. **Project name:** the suggestion is fine.
2. **Framework Preset:** Next.js (it's usually picked already).
3. **Root Directory:** click **Edit**, choose **`web`**. If there's an option to include files outside that folder, **leave it on**: the site's
   code uses shared packages above `web/`.
4. **Build and output settings:** leave as they are. Don't set `SEMIPRESS_OUTPUT`; Vercel builds the site its own way.
5. **Environment Variables:** open this section **now**, on this screen. For each of the two below, type the **name**, paste the **value**
   (they copy it themselves from Supabase, as in setup stage 4: the project web address from the **Connect** button, the publishable key from
   Project Settings, API Keys), and click **Add**. Each variable offers a choice of environments: **leave the default (Production and
   Preview)**; Development isn't needed. Check for stray spaces, and that both names are listed before moving on.
   - `NEXT_PUBLIC_SUPABASE_URL`: the project web address (`https://....supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the **publishable** key (starts `sb_publishable_`).
   **Warn plainly: do not add the database address, the database password or the secret key (`sb_secret_...`) anywhere in Vercel.**
   If they ever did, those need replacing in Supabase. They paste the values into Vercel, never into the chat; you never see them.
6. Now press **Create Project**. This only creates the project. Vercel then shows a **Deploy** button: press it to start the first build.

**2c. What happens next, so they aren't left guessing.**
1. After **Deploy**, a page shows the **build log** scrolling. The first build takes **one to three minutes**. They can watch it or wait.
2. When it succeeds, Vercel shows a success page with a preview picture of the site. Click **Continue to Dashboard**.
3. On the project's **Overview** page, the address is under **Domains**, ending **`.vercel.app`**. Click it to open the site, and give the
   address to you so you can run the shared check.
4. If the address asks them to log in to Vercel, that's Vercel's deployment protection: ask what they see, then it's under the project's
   **Settings**, **Deployment Protection**. A production address should open for anyone.
5. If the build fails, read the log **with** them. Likely causes: Root Directory not set to `web`, the include-outside-root option off, a
   mistyped variable name, a key copied with a space, or the database unreachable (a paused Supabase project makes the build fail by design,
   which leaves any previous version live). Fix one thing at a time (project **Settings** for the root directory and **Environment
   Variables** for the values), then **Redeploy** from the **Deployments** tab. Variables added after a build only take effect on the next one.

Then run the shared "Check the live site" step, using their `.vercel.app` address.

**After that, how it behaves:** Vercel rebuilds the site by itself every time something is pushed to the repository's main branch (see
"Updating later"). Writing and settings changes don't need a rebuild: **Update site** in the Studio reaches the live site within about five
minutes. The free Hobby plan is for non-commercial sites only.

## Updating later
- Writing and settings: **Update site** in the Studio. No redeploy.
- After a Semipress update (`semipress-update`): `git push origin main`, from `semipress/`, so
  Vercel rebuilds by itself (a minute or two). Ask before pushing. If an update says it has a
  "contract" migration, only run it after the new version is live.
- **Never push content or keys** to this repository: the writing is in `content/`, which isn't in it.
