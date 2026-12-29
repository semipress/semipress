# Putting the site online on Netlify

Read `semipress/deploy/netlify/README.md` first: it has the facts we measured. Everything here was
run by hand from the command line on a real free Netlify account, and again through this guide by the project's author on 2026-12-29; no other writer has used it yet, and
Netlify's screens change. When the writer's screen doesn't match, ask what they see. Never guess
at a button.

No GitHub is needed for this route: you build the site on the writer's computer and upload it.

## Say this before starting (plain words, in your own phrasing)
- The free plan comes with a monthly allowance. A small publication stays well inside it. If it
  ever ran out (a post that goes viral), Netlify **pauses the site** until the next month or an
  upgrade. A paid plan removes that worry.
- A brand-new Netlify site starts **private** (visitors see a Netlify login page). We switch it
  to public at the end; it takes a minute.
- Netlify runs the site's server in the US, so a few pages that ask the database every time can
  be a second slower if their database is far away. Most pages are cached and fast.
- Don't quote prices or limits as fact: say "about" and send them to Netlify's pricing page.

## Steps
Work from `semipress/`. Ask before each step that creates something in their Netlify account.

1. **Account.** They sign up at netlify.com (free; email, GitHub or Google). Tell them to read
   Netlify's current terms for commercial use if the site will earn money. (Netlify's own guide
   says the free plan can be used for commercial projects; the agreement itself is what counts.)
2. **Sign in from this computer.** Run `npx netlify-cli login`. A Netlify page opens in their
   browser; they click **Authorize**. Check with `npx netlify-cli status` (it shows their email
   and team; that's fine to read out). The first run downloads the tool, which takes a minute.
3. **Create the site.** Ask what to call it: lowercase letters, numbers and hyphens, because it
   becomes the public address `<name>.netlify.app`. Names are shared by everyone, so if it's
   taken, pick another. Run
   `npx netlify-cli sites:create --name <name> --filter @semipress/web`.
4. **Give it the two public values.** Run `npm run semi -- host-vars netlify --site <name>`. It
   reads `web/.env.local` itself and sends only these two to Netlify, so nothing is copied by hand
   and you never see a value:
   - `NEXT_PUBLIC_SUPABASE_URL`: the project web address (`https://....supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: the **publishable** key (starts `sb_publishable_`).
   It refuses to send if the second one is a secret key. (If it fails, the writer can add the two in
   the Netlify page instead: Project configuration, **Environment variables**, **Add a variable**.)
   **Warn plainly: never add the database address, database password or secret key to Netlify.**
   Don't set `SEMIPRESS_OUTPUT`; Netlify builds the site its own way.
5. **Build and upload.** Run `npx netlify-cli deploy --build --prod --filter @semipress/web`. It
   builds on their computer, then uploads (about a minute or two). The last lines print the
   address, `https://<name>.netlify.app`.
6. **Make it public.** In the Netlify page for the site: **Project configuration, General, Visitor
   access, Project visibility, Make public.** (The button appears after the first successful
   deploy.) Until then, anyone opening the address sees a Netlify login page.

Then run the shared "Check the live site" step.

## If something goes wrong
- **The build says it can't reach the database, or `ENOTFOUND`.** Their internet blinked, or
  their Supabase project is paused (a paused project makes the build fail by design). Fix that and
  run step 5 again.
- **The build says a variable is missing.** Step 4 wasn't saved; check the two names exactly.
- **A Netlify login page, or a 401, on their own address.** Step 6.
- **"Site not available".** The month's allowance is used up. Wait for the next month or upgrade.
- **The site shows old posts.** Posts reach the site through **Update site** in the Studio and show
  within about five minutes. Nothing needs redeploying for that.
- **`sites:create` asks which package.** Answer `@semipress/web`, or keep `--filter @semipress/web`.

## Updating later
- Writing and settings: **Update site** in the Studio. No redeploy.
- After a Semipress update (`semipress-update`): run step 5 again from `semipress/`. Each
  production deploy uses a little of the monthly allowance (the free plan counts 15 credits of
  300), so don't redeploy for nothing.
