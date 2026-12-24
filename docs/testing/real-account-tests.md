# Real-account tests before 0.1.0

Everything below is written and covered by automated tests, but has never been run on real
accounts by someone new. Run these before tagging 0.1.0 and publishing `@semipress/extension-api`
(a published npm version stays for good). Each test says what you need, what to do, what a pass
looks like, and what to write down if it doesn't pass. Tick them off in
[`launch-checklist.md`](../launch-checklist.md) afterwards.

**How to run any test**

- Use **new, empty accounts and folders** wherever you can, and behave like a writer who has never
  seen Semipress: do only what Claude or the page tells you.
- Don't help Claude. If it gets stuck, that is the finding. Write down the exact words on the
  screen and what you expected.
- Keep a short log as you go: the step, what happened, a screenshot if a screen didn't match the
  instructions. Failures that are the host's screens changing are as useful as code bugs.
- Never paste a key, token or password into the chat. If a step asks you to, that is a bug.
- After each test, delete what it created (each test says what) so you start clean next time.

A pass means every "Pass if" line is true. Anything else is a fail: record it and carry on.

| # | Test | Needs | Time |
| --- | --- | --- | --- |
| 1 | Fresh start from the landing page, in the Claude app | A Mac or Windows PC, a Claude plan, a new Supabase account | 60–90 min |
| 2 | Supabase project from the command line | A Supabase access token | 10 min |
| 3 | Netlify, guided | A new Netlify account | 30 min |
| 4 | "Deploy to Netlify" button | Netlify and GitHub accounts | 20 min |
| 5 | Railway, guided | A Railway account (about $5 a month) | 30 min |
| 6 | Vercel, guided | Vercel and GitHub accounts | 30 min |
| 7 | Move a Substack archive | A Substack publication | 30 min |
| 8 | Domain cutover | A domain, ideally a spare one | 1–2 hours plus waiting |
| 9 | Windows, end to end | A real Windows 10 or 11 PC | 90 min |
| 10 | Update, tour and site preparation | Test 1 finished | 45 min |

Do **1 first**: the others reuse its folder and database. **9 repeats 1 on Windows**, with
tests 3, 7 and 10 folded in if you want to save time.

---

## 1. Fresh start from the landing page, in the Claude app

**Why:** this is the first thing every new writer does, and it checks the landing page modal, the
Claude app steps (taken from Anthropic's documentation, never clicked), and the setup skill.

**You need:** the built landing page (`cd site && npm run build`, then open `dist/index.html`
through any static server, or the deployed address once it exists), the Claude app signed in, and
no Supabase account yet if you can manage it. Optionally one link to a post you've published.

**Steps**

1. Open the landing page. Click **Set it up with Claude** in the hero.
2. Choose **In the Claude app**. Read the steps aloud as if you'd never seen them.
3. Follow them: make the empty folder in your home folder, open the Claude app, click **Code**,
   choose **Local**, then **Open folder…** and pick the folder.
4. Click **Copy the prompt**, paste it into the message box, press Enter.
5. Let Claude run the setup skill. Do what it asks. Create the Supabase account when it says to,
   and put your keys into the file yourself.
6. Give it a post link when asked, or take the sample post.
7. Stop when the site shows the post at `http://localhost:3000` and the Studio opens.

**Pass if**

- Every click in the modal matches what the Claude app really shows (names of buttons, order).
- Claude never asks you to paste a secret into the chat and never opens `.env`.
- The setup finishes without you doing anything technical that Claude didn't explain.
- `npm run semi -- doctor --content-dir ../content` (run from the `semipress` folder) is all green.
- Closing everything, reopening Claude Code in the same folder and saying "continue setting up
  Semipress" resumes at the right place.

**Write down:** any button that was named differently, any step you didn't understand, any moment
you waited more than a few minutes with no message.

**Clean up:** keep this folder and Supabase project for tests 2 to 10, or delete the Supabase
project in its dashboard and the folder from your computer.

---

## 2. Supabase project from the command line

**Why:** `semi supabase create` makes the project through Supabase's API so the writer skips a
dashboard tour. It has never run against a real account.

**You need:** a Supabase account with no project for this test (or a spare organisation).

**Steps**

1. In a new empty folder, run the setup (test 1, but let Claude offer the automatic route), or
   from an existing checkout run `npm run semi -- env` first.
2. At supabase.com/dashboard/account/tokens choose **Generate new token**, name it
   "Semipress setup". Supabase starts at "No access" (a **Preset** menu: No access, Read-only, Full
   access, above groups that open): set **Resource access** to **Organization** and select your organization in the list (not Project, and don't skip the selection), then
   run it with the **Full access** preset (shortest expiry); optionally once more with the narrow
   set: **Organizations: Read**, **Organization projects: Read and write**, **Project settings: Read**,
   **API keys: Read**, **API key secrets: Read** and **Connection pooling: Read**. Read-only should
   fail with a clear "missing a permission" message. Paste the token after `SUPABASE_ACCESS_TOKEN=` in `cli/.env` yourself.
   *These names come from Supabase's documentation and were never tried; note which group each
   one sits in, any that differ, and which one (if any) the command asks for that isn't listed.*
3. Run `npm run semi -- supabase create --name "semipress-test" --region apac`
   (pick the region nearest you: `americas`, `emea` or `apac`).

**Pass if**

- It waits, with plain progress text, until the project is ready (a couple of minutes).
- It prints no key or password.
- `cli/.env` now holds the project's address, secret key and database address; `web/.env.local`
  holds the public address and key; the access token line is gone from `cli/.env`.
- Running it again refuses, saying a project is already set.
- `npm run semi -- doctor --content-dir ../content` is green and `semi migrate` applies cleanly.
- The message to delete the token on Supabase's page is shown, and when it runs through the setup
  skill Claude **waits until you've deleted it** before moving on.
- Through the setup skill: Claude asks nothing about the publication's name or readers' region
  until Supabase is working (it uses the project name `semipress` and a region from your time zone,
  and says so), then asks them.
- Try once with a token missing "API key secrets": the command should say a permission is missing and
  name the ones to switch on (a token's access can't be edited, so make a new one).

**Clean up:** delete the access token and, if throwaway, the project on Supabase.

---

## 3. Netlify, guided

**Why:** the Netlify steps were run by hand once, never as a writer following Claude.

**You need:** test 1 finished, a new Netlify account, and one published post.

**Steps**

1. In Claude Code in your folder, say: **"Put my site online."**
2. Answer its two questions honestly (does the site earn money; is paying about $5 a month fine).
   Say you want it free. Check it recommends Netlify and is honest about the limits.
3. Follow its steps: sign in when the browser opens, create the site, let it set the two public
   values (`semi host-vars netlify`), deploy.
4. Make the project public in Netlify's **Project visibility** settings when told.
5. Open the live address and check, with Claude: home page, a post with its pictures, `/feed`,
   `/llms.txt`, `/sitemap.xml`.
6. In the Studio, change a post title, press **Update site**, wait five minutes, reload the live
   site.

**Pass if**

- Claude says what goes online and what stays on your computer before it creates anything, and
  waits for your yes before creating the site.
- Netlify's screens match what Claude told you to click (note every difference).
- No secret key or database password is ever shown, typed into the chat or sent to Netlify;
  only the two public values are set.
- Step 5 shows the right content; step 6 shows the new title within about five minutes with no
  redeploy.
- `git status` in the `semipress` folder shows nothing unexpected (Claude should have explained
  any `.netlify` leftovers).

**Clean up:** delete the Netlify site.

---

## 4. "Deploy to Netlify" button

**Why:** written from Netlify's documentation, never clicked. The deploy skill doesn't offer it
until this passes.

**You need:** Netlify and GitHub accounts and your `web/.env.local` values.

**Steps**

1. Open the button in `deploy/netlify/README.md` (or its address).
2. Sign in to GitHub and Netlify when asked and let it copy the repository.
3. Watch what the form asks for.

**Pass if**

- Netlify asks for exactly the two public values (`NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`), shown as boxes, and nothing else secret.
- The build on Netlify's own servers succeeds (the repository uses workspaces; this has only
  been built on a local machine so far).
- After you make the site public, the pages and feed load.

**If it fails:** write down the first error line of the build log. If the two boxes don't
appear, the `[template.environment]` block in `netlify.toml` needs another look. Whatever the
result, update the README of `deploy/netlify/` with what you learned.

**Clean up:** delete the Netlify site and the GitHub copy.

---

## 5. Railway, guided

**You need:** test 1 finished and a Railway account with a payment method (about $5 a month).

**Steps:** say **"Put my site online"**, choose Railway when Claude recommends it for "I want
a steady price and no allowance that pauses the site", and follow `hosts/railway.md` through
Claude. Check the same five pages as test 3, then try the Studio change and wait five minutes.

**Pass if:** the same lines as test 3 are true, the site stays up, and `semi host-vars railway`
sets only the two public values.

**Clean up:** delete the Railway project (it bills monthly).

---

## 6. Vercel, guided

**Why:** written from Vercel's and GitHub's documentation only.

**You need:** test 1 finished, a Vercel account and a GitHub account.

**Steps:** say **"Put my site online"**, choose Vercel, and follow `hosts/vercel.md` through
Claude: it should create your own copy of Semipress on GitHub (after asking you), import it in
Vercel and set the two public values. Check the five pages, then the Studio change.

**Pass if**

- Claude asks before creating the GitHub repository and says what it contains (no writing, no keys).
- `git check-ignore cli/.env web/.env.local` prints both names before anything is pushed.
- The Vercel project builds and the site works.
- Claude tells you the free plan is for non-commercial sites only.

**Clean up:** delete the Vercel project and the GitHub repository.

---

## 7. Move a Substack archive

**You need:** test 1 finished and a Substack publication (your own, or any public one you're
allowed to copy for a test; use a small one).

**Steps**

1. Say **"Move my Substack."** Give your address and any old address.
2. Let it import three posts, open two in the Studio, then run the rest.
3. Request Substack's export (**Settings, Exports, New export**), keep the zip in Downloads, and
   let it import the export. Include drafts if asked.
4. Read `content/drafts/migration-report.md` with Claude.
5. Let it run `semi publish --dry-run`, then publish.

**Pass if**

- Posts look right in the Studio next to the originals, with pictures and dates.
- Links between imported posts now point at `/p/<slug>` on the new site.
- Paid posts are drafts marked Paid and publishing refuses them.
- Claude never opens or prints the zip's subscriber list, and the zip stays outside the content
  folder.
- The report's counts match what you can see.

**Clean up:** delete the imported posts (or keep them if it's your real archive).

---

## 8. Domain cutover

**Why:** a mistake here can take a real site down for a while. Rehearse on a **spare domain with
a spare Substack** if you can, and do it for real only when ready.

**You need:** test 3, 5 or 6 finished, a domain at a registrar, and a Substack custom domain on
it. Before starting, screenshot every DNS record on the domain.

**Steps:** say **"Use my domain."** Choose the address (`www` or bare), let Claude walk you
through the host's domain screen, releasing the domain from Substack, the DNS change, the Site
tab settings, `semi check-site https://your-domain` and three old links.

**Pass if**

- Claude has you save the existing DNS records first and never touches email records.
- You are never asked for a registrar or Substack password or code.
- The host shows the domain verified and a padlock appears.
- `semi check-site` ends with no ✗ (after DNS has spread), and the old Substack links work.
- "To undo" works: describe, don't run, the steps to put the old records back and check they're
  complete.

**Write down:** Substack's real wording for releasing the domain (the skill guesses at it) and
how long the gap was.

---

## 9. Windows, end to end

**Why:** setup, update and deploy were written for Windows and tested by automation only.

**You need:** a Windows 10 or 11 PC that has never run Semipress.

**Steps:** repeat test 1 in the Claude app (and once in PowerShell with `claude` if time allows),
then tests 3, 7 and 10. Watch for Git for Windows and Node being installed with `winget`, the
Windows permission prompt, restarting Claude Code to find the new tool, PowerShell commands
without `&&`, and the folder path with spaces.

**Pass if**

- Setup completes with no step that only works on a Mac.
- The folder with a space in its name works (`cd "$HOME\The Quiet Desk"`).
- `semi update` and `semi extension add` start npm correctly.
- The Studio opens and publishes, and file names in the content folder keep working.

**Write down:** every place Claude used a Mac command, every missing tool, every wrong path.

---

## 10. Update, tour and site preparation

**You need:** test 1 finished.

**Steps:** in Claude Code say **"Is there a new version?"**, then **"Give me a tour"**, then
**"Get my site ready"**.

**Pass if**

- The update skill says what's new, asks first, and updates safely (including any migration
  before the new site code).
- The tour reaches diagrams, suggested search text, Copy for the newsletter and the Subscribe button,
  and says plainly what doesn't exist yet. **Make diagram** and **Suggest metadata** need Claude
  Code installed on the PATH: check them in both the Claude app and terminal set-ups.
- Site preparation imports everything, drafts the privacy policy and terms from your answers
  (and says they are not legal advice), writes an About page only from your words, and makes a
  backup.

---

## After the tests

1. Fix what failed, with a test where the fix is code.
2. Update the docs and skills where a screen or step was wrong, and the "tested by hand" notes in
   `deploy/`.
3. Tick the matching boxes in `launch-checklist.md`.
4. Then, in this order: date the 0.1.0 section of `CHANGELOG.md`, tag `v0.1.0`, create the
   GitHub release from the changelog text, and from `packages/extension-api` run `npm publish`
   (needs your npm login with two-factor). Afterwards change the "until it is published" sentence
   in `docs/guide/writing-an-extension.md` and the Extensions note in `roadmap.md`.
