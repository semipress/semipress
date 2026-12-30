# Site settings and theme

*Every `site.yml` field, with its type, is listed in the [site.yml reference](../reference/site-yml.md).*

Your site's settings live in one file, `site.yml`, in your content folder. You can change all of them in the Studio's **Site** tab, which is easier and checks your entries, or edit the file with any text editor. Either way, **a change isn't live until you choose Update site**.

## What's in it

| Setting | What it does |
| --- | --- |
| `site_title` | Your publication's name, shown in the menu, the browser tab and link previews. Required. |
| `hero.headline` | The large line at the top of your home page. Required. |
| `hero.subheadline` | A line or two about your publication, under the headline. |
| `creator_bio` | A short bio about you, in Markdown, under that description. (Its old name, `bio`, still works.) |
| `nav` | Links in the menu, after the Home link. The menu itself always shows. An address starting with `/` is a page on your site; one starting with `https://` is another site and opens in a new tab. |
| `home_label` | What the first menu link says. "Home" if you leave it out. |
| `footer` | A copyright name and a list of links (pages on your site or other sites, as in the menu). The year is added for you. |
| `description` | What search engines and link previews show for your home page. |
| `author` | The name shown as the author of your posts. |
| `subscribe_url` | Where the Subscribe button sends readers: your newsletter's own signup page. With none, the button is hidden. |
| `site_url` | Your site's public address, for example `https://yourname.com`. Used for links in newsletter copies and your sitemap. |
| `previous_site_url` | Where your writing lived before. See [Links to a previous site](publishing-and-addresses.md#links-to-a-previous-site). |
| `redirects` | Old addresses you want to send somewhere on purpose. See [Your own redirects list](publishing-and-addresses.md#your-own-redirects-list). |
| `empty_state` | What the home page says before you've published a post. |
| `analytics` | Counts visits with a cookieless tool you sign up for. See [Reader analytics](#reader-analytics). |
| `email` | The sender and reply address for emails sent by extensions. See [Email](email.md). |
| `images` | Your logo, icon, favicon, link-preview image and diagram watermark. |
| `theme` | Fonts and colours. See below. |
| `extensions` | Extensions you've turned on. See [Using extensions](using-extensions.md). |

Run `semi schema` for the full list with every detail.

## Images

The paths under `images` are relative to your content folder and must stay inside it. By convention they live in `assets/`.

- **Logo, icon and favicon** can be PNG, JPG, WebP, SVG or ICO (the icon and favicon can be ICO). Publishing uploads each one under a name that includes a fingerprint of its contents, so a changed image always gets a new address and nobody sees a stale copy.
- **Watermark** (PNG, JPG, WebP or SVG) is never uploaded. It's stamped onto your diagrams when they're turned into pictures, so swapping it redraws all your diagrams on the next publish. With no watermark, diagrams have none.
- **A dry run** checks that every image exists and has a supported type.

## Reader analytics

To see which posts get read and where readers come from, you can turn on a cookieless analytics tool. Semipress doesn't count visits itself: you sign up with one of the tools below (each has its own terms and price, so read them first), and Semipress adds that tool's script to every page.

```yaml
analytics:
  provider: plausible   # plausible, umami, fathom, simple-analytics or cloudflare
  id: yourname.com      # your id in that tool
```

| Tool | `id` |
| --- | --- |
| `plausible` | The site's domain, as you added it in Plausible. |
| `umami` | The website ID from Umami. |
| `fathom` | The site ID from Fathom. |
| `simple-analytics` | None needed. Add your domain in Simple Analytics. |
| `cloudflare` | The beacon token from Cloudflare Web Analytics. |

If you run Plausible or Umami yourself, add `script_url: https://stats.yourname.com/script.js` with the address of the script on your server.

- The script loads only on the live site, so your own visits while you work on it aren't counted. After you add the setting, publish, and then update your live site.
- Semipress never writes script code from `site.yml`; it builds the tag from the provider and the id, so an id with anything odd in it is refused.
- Your privacy policy must say you use the tool. The generated template says the site stores no personal information, so add a sentence naming the tool and what it counts.
- Readers with an ad blocker won't be counted, so treat the numbers as a floor.
- Check your tool's own instructions if its script address changes.

## Theme

The `theme` section sets your site's fonts and colours. Every part is optional, and anything you leave out keeps the default (Source Serif 4 for headings, Inter for text, and the colours below).

```yaml
theme:
  fonts:
    heading:              # titles and headings
      name: Fraunces      # the font's family name
      files: [assets/fonts/fraunces.woff2, assets/fonts/fraunces-italic.woff2]
    body:                 # post text and everything else
      name: Inter
      files: [assets/fonts/inter.woff2]
  colors:                 # hex colours
    text: "#1a1a1a"
    background: "#fdfcfa"
    accent: "#1a6f9e"     # links, quote borders, new diagrams
    muted: "#6b6b6b"      # captions, dates, secondary text
```

- **Your site starts with two fonts**: Source Serif 4 for titles and Inter for text. There's no menu of other fonts: to use another, you add its font files, then choose them in the Studio's **Site** tab under **Theme**, **Fonts**.
- **Font files** are `.woff2`, `.woff`, `.ttf` or `.otf` files inside your content folder. One variable font file covers every weight; static fonts need a file for each weight and style. Semipress reads each file's weight and style itself. Fonts from Google Fonts work: download them into `assets/fonts/`.

  **To try a font quickly**, ask Claude Code: "I'd like to use the Lora font for my titles." It fetches the files from Fontsource's copy of Google's open fonts (for example `https://cdn.jsdelivr.net/fontsource/fonts/lora@latest/latin-400-normal.woff2`, and `latin-700-normal` for bold) into `assets/fonts/`. Then in the Studio, under **Theme**, **Fonts**, type the font's family name exactly (`Lora`) in the **Heading font** or **Body font** box and tick its files. The **Sample** beside it shows the result, and the Studio warns if you haven't chosen a bold file. Those downloads are the Latin letters, which suits English and most European languages; for other alphabets Fontsource has `cyrillic`, `greek`, `vietnamese` and `latin-ext` versions of each file. A paid font needs a licence that allows use on a website, which is your responsibility.
- **If something is wrong**, publishing (and a dry run) fails and names the field: a colour that isn't a hex colour, or a font file that is missing, outside the folder, the wrong type or unreadable.
- **If a font doesn't load**, the site falls back cleanly: your font first, then the built-in font, then the reader's system fonts.
- **Diagrams:** the theme also sets the text colour, accent and font of *new* diagrams (see [Diagrams](diagrams.md)). Diagrams you've already made keep the colours in their files.

### Making a theme change live

1. **Save** in the Studio's Site tab, or edit `site.yml` yourself. This changes only the file on your computer.
2. **Update site** in the Studio. This uploads any new font files and stores the theme in your database. If you have unsaved theme edits, Update site offers to save them first.
3. **Push**, so your backup on GitHub matches what's live. (Update site commits your files; Push sends them.)
4. **Wait up to five minutes.** The site refreshes each page every five minutes, so your new fonts and colours appear on the next refresh.

Your deployed site must be running a version of Semipress that includes the theme. If your host deploys automatically when your code changes, it already is. Otherwise, deploy first.

## Good to know

- **A little raw HTML is fine, and it's cleaned.** You can put some HTML in a post or page (`<kbd>`, `<sup>`, `<details>`, tables, links, images) and it stays. Scripts, embedded frames (iframes), styles, forms, event handlers such as `onclick` and `javascript:` links are removed when the site is built, so a post can't run code on your site. Publishing and the Studio's preview both tell you what was removed ("Some raw HTML was removed for safety: `<iframe>`"). Your Markdown file is never changed, only the published copy. To embed a YouTube video, use the `::video` block instead of an iframe. The first publish after this change rebuilds every post and page once.
- **A dry run checks, but sends nothing.** `semi publish --dry-run` catches problems (an unknown series, say) and reports what *would* change, without writing to your database. You can't see a dry run on your site, because the site reads from the database, not from your files.
- **The summary counts everything.** "Done. N item(s) synced, M unchanged" counts every kind of item, not only posts.
- **On your own computer**, refresh the page after publishing to see a change straight away.

For the command itself and the environment setup, see [The semi command](the-semi-command.md).
