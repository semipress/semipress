# Contributing to Semipress

Thanks for your interest. Semipress is a small publishing tool, so
the bar for changes is "does this keep it lightweight?". Read `CLAUDE.md` for the
rules that apply to any publication built on it, `docs/guide/` (mapped by `documentation.md`) for what Semipress
does and how to use it, `docs/internal-notes.md` for how the pieces are built and how to run the tests, and
`docs/style-guide.md` before you change how the Studio, the docs or semipress.ink look.

## Before you start

Open an issue first for anything bigger than a bug fix or a typo. It saves you
from building something that doesn't fit the project's scope (no multi-tenancy,
no SaaS features, nothing publication-specific hardcoded in `web/` or `cli/`).

## Conduct and security

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md). Report
security problems privately, as described in [SECURITY.md](SECURITY.md), never in
a public issue.

## Licensing of contributions

Semipress is released under the [MIT license](LICENSE). By contributing, you
agree that your contribution is licensed under the same terms.

We use the [Developer Certificate of Origin](https://developercertificate.org/)
(DCO) instead of a CLA. It confirms that you wrote the code, or otherwise have
the right to submit it under the project's license. Sign off every commit with
`-s`:

```
git commit -s -m "fix(cli): describe your change"
```

This adds a `Signed-off-by: Your Name <you@example.com>` line to the commit
message. Pull requests with unsigned commits can't be merged. To fix one, run
`git rebase --signoff main` and force-push your branch.

## Making a change

- Run the tests for the part you touched (`cli/`, `web/` and `studio/` each have
  their own). Some CLI tests need a Supabase database; point them at a throwaway
  project, never at a publication's live one. Every pull request also runs the
  type checks and the full tests in CI (with a throwaway database).
- Keep commits focused and use conventional prefixes (`fix(cli):`, `feat(web):`,
  `docs:`).
- Don't commit content, secrets or `.env` files.
- In the pull request, say what it changes, why, and how you tried it, in your own
  words (the template asks). Say what you're unsure about too; that's welcome, and
  we'll look at it first. A pull request that touches the places where a mistake costs
  the most (the Studio's file handling and login, diagram rendering, the sync, the
  database, extensions, the setup agent's instructions; the list is in
  [.github/CODEOWNERS](.github/CODEOWNERS)) gets a closer look and may take longer.
