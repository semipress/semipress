# Putting the site online on Vercel

This route builds the site on Vercel from a private copy of Semipress's code on the writer's
GitHub. It was written from Vercel's and GitHub's documentation and hasn't yet been run on a real
account (unlike Netlify and Railway, which were run by hand). Vercel's and GitHub's screens change:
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
They do this on vercel.com, you guide:
1. **Add New**, then **Project**, and **import** the repository they just made (Vercel asks to
   connect to GitHub; they should allow access to that one repository).
2. Before pressing Deploy, set:
   - **Framework Preset**: Next.js.
   - **Root Directory**: `web`. The "Include files outside the root directory" option must be
     **on**, because the site's code uses shared packages above `web/`.
   - **Environment Variables**, exactly these two (they copy the values themselves from
     Supabase, as in setup stage 4; you never see them):
     - `NEXT_PUBLIC_SUPABASE_URL`: the project web address (`https://....supabase.co`).
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the **publishable** key (starts `sb_publishable_`).
   Don't set `SEMIPRESS_OUTPUT`; Vercel builds the site its own way.
   **Warn plainly: do not add the database address, the database password or the secret key
   anywhere in Vercel.** If they ever did, those need replacing in Supabase.
3. **Deploy**. It takes a minute or two.

If the build fails, read the log **with** them. Likely causes: Root Directory not set to `web`,
the include-outside-root option off, a mistyped variable name, a key copied with a space, or
the database unreachable (a paused Supabase project makes the build fail by design, which
leaves the previous version live). Fix one thing at a time, then **Redeploy** from the Vercel
project's Deployments tab.

Then run the shared "Check the live site" step, using their `.vercel.app` address.

## Updating later
- Writing and settings: **Update site** in the Studio. No redeploy.
- After a Semipress update (`semipress-update`): `git push origin main`, from `semipress/`, so
  Vercel rebuilds by itself (a minute or two). Ask before pushing. If an update says it has a
  "contract" migration, only run it after the new version is live.
- **Never push content or keys** to this repository: the writing is in `content/`, which isn't in it.
