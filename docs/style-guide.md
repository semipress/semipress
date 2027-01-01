# Semipress style guide

How Semipress itself looks and sounds: semipress.ink, its docs and the Studio. It isn't about the
sites writers publish, which take their fonts and colours from their own `site.yml` (see
[Site settings and theme](guide/site-settings-and-theme.md)).

The code is the source of truth: `site/src/styles/marketing.css` (the landing page, Setup and Help),
`site/src/styles/theme.css` (the docs), `web/app/globals.css` and `studio/app/globals.css` (the
Studio). If you change a colour or a font there, change it here too.

Semipress has one brand and three surfaces. **The site** is loud: big headings and solid blocks of
colour. **The Studio** is quiet: it looks like a native app and lets the writing lead. **The docs**
look like the Studio. Teal is the colour all three share.

## Colours

### The site

| Name | Colour | Use | Paragraph text on it |
| --- | --- | --- | --- |
| Teal (`--teal`) | `#00576c` | Whole sections, and links on light grounds | `#d5e9ec` |
| Gold (`--gold`) | `#ffc24b` | The main button, the logo tile, highlights on dark | `#33290f` |
| Ink (`--ink`) | `#0b1a20` | Text, the menu, the footer and dark sections | `#c3d2d6` |
| Aqua (`--aqua`) | `#cfeaec` | Calm sections, and the backing behind pictures | `#28434a` |
| Paper (`--paper`) | `#f6f8f7` | The page background | `#3d4d53` |

- Gold is for the one thing to click. Its text is always ink: white on gold can't be read.
- Don't use gold for text or lines on paper or white.
- The old way of working is grey and dashed (`#e1e6e6`, `#8a989c`); Semipress is solid and bright.

### The Studio and the docs

| Name | Colour | Use |
| --- | --- | --- |
| Paper (`paper`) | `#fdfcfa` | Background |
| Ink (`ink`) | `#1a1a1a` | Text; lines and hovers use it at 4–15% strength |
| Muted (`muted`) | `#6b6b6b` | Hints, details and small headings |
| Accent (`accent`) | `#00576c` | Buttons, links and focus rings |

- One solid accent button in each bar or dialog. Everything else is plain text or an outline.
- No gold, aqua or coloured sections in the Studio. Green means published, amber means have a look,
  red means an error or something being removed, and a word always goes with the colour.
- The docs also have a dark mode, set in `theme.css`.

Text needs a contrast of at least 4.5 to 1 with its background.

## Typography

| Where | Headings | Text |
| --- | --- | --- |
| The site | Bricolage Grotesque | Inter |
| The Studio | The computer's own system font | The same system font |
| Post, page and series titles in the Studio | The writer's heading font (Source Serif 4 by default) | |
| The docs | Source Serif 4 | The system font |

- On the site, the bigger the type, the lighter it is: 500 for the page headline, 600 for section
  headings, 700 for card headings. Main paragraphs never go below 16px on a phone.
- The Studio's text is 14px, with 12–13px for hints and details.
- Use sentence case everywhere. Only the Studio's small section headings and labels are in capitals.

## Logo

The mark is a dark semicolon on a gold tile: `site/public/favicon.svg`. Keep the tile, and don't
recolour, stretch or outline it. The name is always "Semipress": capital S, one word. The Studio
shows "Semipress Studio" in words, with no mark. The name and logo aren't covered by the MIT licence
(see the [README](../README.md)).

## Shape and movement

- Round corners on the site: 12px on buttons, 18px on cards, 24px on large panels. Tighter in the
  Studio: 6px on buttons and fields, 8px on lists and messages, 12px on dialogs.
- The site is flat. Only pictures of the product get a shadow.
- Movement has to explain something. When someone has asked their computer to reduce motion, nothing
  moves and nothing is missing.

## Words

- Plain language, outcomes first. Talk to the writer as "you".
- Say what AI does, keep the writer in control, and never imply that it writes for them.
- Name Substack alongside other platforms, unless something only works with Substack.
- Curly quotes and apostrophes on the site. No emoji.
