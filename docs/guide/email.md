# Email

**You only need this page if you install an extension that sends email.** Nothing here applies to your newsletter, which your provider sends.

The site can send one email at a time for the extensions you install, for
example a confirmation when someone joins a waitlist. Newsletters still go out
from your provider, such as Substack; the site never sends to a list. With no
installed extension that sends mail, the site sends nothing, whatever you set
up here.

## Setting it up

1. Create a [Resend](https://resend.com) account.
2. Add your domain in Resend and verify it. Resend shows the DNS records to
   add at your domain host.
3. Create an API key with sending access, limited to that domain.
4. Set `RESEND_API_KEY` in your web host's environment variables and redeploy.
   It lives only there (and in `web/.env.local` for local work), never in
   `site.yml`, the database or Git.
5. Set `email.from` in `site.yml`, and optionally `email.reply_to`, or fill in
   Studio → Site → Email:

   ```yaml
   email:
     from: "Your Publication <hello@example.com>"   # a name and address, or just an address
     reply_to: "you@example.com"                    # optional; replies go to `from` without it
   ```

   The address's domain must be one you verified in Resend. Semipress can't
   check that, so Resend's error says so on the first send. These two values
   are public (they're in `site_setting`, like the rest of the site's
   settings), so don't put anything private in them.
6. Run `semi publish`.

In production, mail counts as set up only when both `email.from` and
`RESEND_API_KEY` are present (`MAIL_TRANSPORT=log` isn't allowed there). In
development without a key, the log transport counts as set up
(`mailConfigured` is true and emails are printed), as long as `email.from` is
set. `MAIL_TRANSPORT=resend` without a key is not set up anywhere.
`semi publish` checks that both values are a well-formed address (at most one
`<...>`). It stores `email_from`, `email_reply_to` and `theme_values` in `site_setting`. The
site reads these columns only when an extension route or page runs (a separate
query, `getMailSettings` in `web/lib/mail-settings.ts`), never for ordinary
pages. If the database is behind and lacks those columns, that query fails, the site logs
`Email settings unavailable (run npm run semi -- migrate?)` and mail is simply
not set up.
`theme_values` is the theme's font names and colours with defaults filled in,
stored next to `theme_css` because that column holds only CSS.

## Working locally

Without `RESEND_API_KEY`, `npm run dev` doesn't send anything. It prints each
email (headers and plain text) to the terminal and saves the finished HTML to
a file in your system's temp folder, printing its path so you can open it in a
browser. A key alone sends for real. To force printing even with a key set,
use `MAIL_TRANSPORT=log` (development only). In production a missing key is
never a silent print: sending fails with `not-configured`, and
`MAIL_TRANSPORT=log` is treated as not set up.

## How the email looks

Every email uses one layout: your logo (or the site title as text when there's
no logo), linked to the site; the message in a white card; then a footer with
the reason line the extension gives (why the reader got this) and your site
address. Text and link colours, the background and the fonts come from your
theme. Custom font files aren't embedded, since most mail apps ignore them, so
the theme's font name is followed by a safe fallback (Georgia for a serif
heading font, otherwise the system sans-serif). The HTML is table-based with
inline styles and a 600 px maximum width, so Gmail, Outlook and Apple Mail
render it alike.
