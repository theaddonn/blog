# Design

How this site is meant to look and why. Read it before changing the look of anything; it is short on purpose.

## The idea

A quiet site drawn with one thing: dots. Everything else is plain: small type, a neutral background, one accent colour. The dots are where the colour and the movement live.

The home page opens with a field of them in every area colour, pale gold in the full top left corner to indigo where it thins out at the bottom right, with the name standing in its bottom left corner. The same dots come back small: as a strip under each area of work, as one long strip under "About", as the picture of a post that has none, and as the avatars in comments.

The dots sit straight on the page. They have no panel, card or ground of their own in either theme: a dark box on the light page read as a screenshot of the dark theme pasted in, and any box read as a stock hero card.

## Rules

- **Lucy and theaddonn are two names, used in different places.** "theaddonn" is the site name (header, page titles, feed). "Lucy" is the person (the heading on the home page, the prose). Never set them side by side as a lockup, and never write "theaddonn" in capitals.
- **Software engineer, not a job title.** No employers, no roles. The work is described by what it is (protocols, compilers, rendering, formats), not by the game some of it targets.
- **The dots have no caption and no box.** Nothing names them, frames them or sits behind them.
- **A strip sits under its heading.** In the work list each area's strip of dots is on its own line under the area's name, as long as the area has projects. It is not moved beside the name to save height: the stripes under the names are the point of the list.
- **Copy is casual and short**, the way the posts are written. No slogans, no three-part lists for rhythm, no punchlines after a colon. If a sentence sounds like an advert, cut it.
- **The header is opaque.** No translucency or blur: coloured dots scrolling underneath showed through as soft blobs, most visibly for a few frames during a page change.
- **Nothing edge to edge.** Content sits in a centred column (`.container-page`, 78rem). No full-bleed colour bands.
- **Posts read at README width.** Post text, figures, the hero and comments run to `--reading-width` (56rem, about a GitHub README) at 16px. The contents list sits beside them from 80rem screens up, starting level with the title. It lists the sections (`##`) and, a step in and a size down, the headings under each (`###`); the one being read is in the accent, and its section in ink. A list taller than the screen scrolls by itself to keep that one in sight and fades at the cut edge, with no scrollbar. A heading that was gone to stays the marked one until it leaves the upper half of the screen. The writing index runs the full page width.
- **One piece of giant type.** The name on the home page is sized by the picture it stands in (about an eighth of the column's width on a desktop, more on a phone). Nothing else is big: the next largest text is a page title.
- **One typeface for text**, Hanken Grotesk, and IBM Plex Mono for data only (dates, languages, star counts, repository names, code). No serif.
- **Colour means an area.** The nine area colours appear as small dots next to an area's name, as the strips in the work list, and all together, in their order, at the top of the home page and under "About". They are not used for decoration. Links, the current nav item and the current section in a post's contents use the single accent (violet), and nothing else does (votes and badges are ink or grey): links inside sentences get a violet underline (`.prose a`, `.text-link`), links that are page furniture (footer, post footer) a grey one (`.link`). Areas are named by their short name in lower case everywhere (the home list, post meta, the writing index, search); the full name only helps search find them. Interface words are lower case too (buttons, menus, search headings); titles of posts and pages keep their case.
- **The profile picture is not on the pages.** It is `src/assets/avatar.jpg` and appears on the share cards, next to the site's name; replace that file to change it.
- **Icons are rare.** Brand marks for the contact links, small arrows on links, the theme toggle. Nothing decorative.
- **Search looks like a search field.** The header has a real field ("search", with its shortcut) that opens the menu; on phones it shrinks to the icon. The menu (`CommandMenu.tsx`) searches the full text of posts by section, with projects and areas, from `/search.json`, which is built with the site. The menu and the index are fetched when someone reaches for the field or presses the shortcut (`client:wanted`), so a visit without a search goes without them. `/` or Ctrl/⌘ K opens it, Tab switches the filter.

## Colour

Defined in `src/styles/global.css`.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--paper` | `#fcfcfb` | `#101012` | Page background |
| `--sunken` | `#f1f1ef` | `#19191c` | Code, card fill |
| `--ink` | `#131315` | `#eeeeef` | Headings, names |
| `--body` | `#3c3c41` | `#b5b5bb` | Text |
| `--mute` | `#5f5f67` | `#9a9aa2` | Secondary text |
| `--line` | `#e4e4e2` | `#27272b` | Hairlines, card borders |
| `--accent` | `#6a45a8` | `#b9a2f5` | Links, current nav item |

Area colours, pale gold to indigo. The two palest wash out on the light page and the two darkest all but vanish on the dark one, so each of those four has a second value for the page it struggles on. They are set twice and must match: `domains` in `src/data/domains.ts` (`color`, `onLight`, `onDark`; for the canvas and the share cards) and the `[data-domain]` rules in `global.css` (for everything drawn with `--fill`).

| Area | Colour | On the light page | On the dark page |
| --- | --- | --- | --- |
| Documentation | `#f5d679` | `#e8c35a` | |
| AI | `#f3bb4c` | `#ecb043` | |
| Automation | `#f19a38` | | |
| Games & modding | `#ec773d` | | |
| Reverse engineering & security | `#e2574f` | | |
| Networking | `#cc4273` | | |
| Languages & runtimes | `#a03e95` | | |
| Operating systems | `#6946a9` | | `#8466c9` |
| Embedded | `#3c3f96` | | `#6c70cf` |

Put `data-domain="networking"` (or any area id) on an element and `.swatch` inside it takes that colour.

Two settings of the reader's system change the colours, both at the end of `global.css`:

- **More contrast** (`prefers-contrast: more`): the greys move towards ink, the accent is deeper on the light page, and nothing is faded. Text is at least 7:1 on `--paper` and on `--sunken`, lines at least 3:1. The area and series colours stay, so text on a series colour keeps its 4.5:1. Code blocks keep their colours too.
- **The reader's own colours** (`forced-colors`, Windows' contrast themes): all text, lines and backgrounds are theirs, in figures too. Only the dots and a figure's series colours are still the site's. Greys and tinted backgrounds are gone there, so nothing may be told by one alone: what is picked (a row in search, a menu item, a figure's view) takes the reader's selection colours, and what is current (the page in the header, the section in the contents) is underlined.

## Type

One scale, defined in the `@theme` block of `src/styles/global.css`. It overrides Tailwind's own size names, so markup uses `text-xs` … `text-3xl` and CSS uses `var(--text-xs)`. Every font size on the site is one of these; no `text-[…]` values. The two exceptions: the name on the home page, sized by its picture, and page titles on a phone (1.95rem).

| Step | Size | Role |
| --- | --- | --- |
| `2xs` | 0.75rem | Data in mono: dates, languages, star counts, keys |
| `xs` | 0.8125rem | Labels and meta: captions, counts, group headings |
| `sm` | 0.875rem | Secondary text: navigation, footer, chips, small links, listing text |
| `base` | 1rem | Interface text and post text: row titles, menus, posts and comments |
| `lg` | 1.0625rem | Ledes: the home intro, page descriptions |
| `xl` | 1.25rem | Small headings: h3 in posts |
| `2xl` | 1.5rem | Section headings: h2 in posts, stat numbers |
| `3xl` | 2.25rem | Page titles, and Work and Writing on the home page |

Headings use `tracking-tight` (-0.02em); the two largest sizes use `tracking-tighter` (-0.03em). Weights are 400 for text and 600 for headings and names. Navigation, chips and small labels are lower case.

Shared shapes and timing live next to the colours: `--radius-box` (10px) for cards, figures, code and images, `--radius-key` for inline code and keys, `--radius-pill` for chips, and `--hover-duration` (150ms) for every hover.

## Shapes

The home page is set on twelve columns with a 2rem gap (`--page-gap`), and three lines hold it together: the column's left edge, its right edge, and its middle. On a wide screen the numbers beside the intro, every project's blurb and the rows of posts all start on the middle line.

Below the dots everything is a list, not a grid of cards. Work (`src/components/home/WorkArea.astro`) is an index by area, strongest public work first: the area's name with its strip of dots under it on the left, its projects on the right, a hairline between areas. A project is one line at the page's full width (name, blurb, language and stars in mono, right-aligned) and two lines below that. Project blurbs are one short sentence so every row is the same height; check with a wide and a narrow window after editing them. Writing (`src/components/home/Latest.astro`) is the newest post with its picture on the left half and the three before it as rows on the right: title, the first sentence of the summary, and a post's own line of data. On a small tablet the newest post's picture and words sit side by side with the rows under them; on a phone everything is one column.

A strip of dots (`src/components/AreaStrip.astro`) is three rows of the home page's dots, as long as what its heading holds: four columns per project under an area, and under "About" every area end to end in its colour. On the not-found page the strip thins out to nothing.

The writing index is a gallery instead (`.writing-item`), led by pictures: each post is its hero with its title and one line of data (kind, date, minutes) under it, two to a row. The first post showing is the lead, with a wide 12:5 picture and its summary beside the title; which post leads follows the filter and the sort. No area tags, summaries or counts on the other posts: the picture and the title carry them. A post without a hero gets the dotted placeholder in its area's colour (`Stipple.astro`, `src/lib/stipple.ts`), here, at the top of the post (except a note, which is short and gets no banner) and on its share card. In dark mode the placeholder's tile is the neutral sunken grey. Scores come from `/api/posts` after load and only drive the new / top sort; they aren't shown.

Figures inside posts have a 1px `--line` border and a 10px radius. They are all built from the kit in `src/components/react/widget/`, so every post's figures look like one family: a frame with title, subtitle and caption, a set of standard diagrams (byte layouts, listings, sequences, charts, pictures and more), and the parts they are drawn with (the cell, the bar, the bracket, the arrow, the legend). `src/components/react/widget/README.md` says which diagram is for what and how to build a new one; the draft post at `/writing/figure-kit/` (dev server only) shows an example of each. A post's own figures live in `src/components/react/posts/<post id>/`. A figure only shows what its post says: no invented numbers.

Things in a figure that need telling apart take the series colours (`series(n)`, the `--series-*` tokens): five of the area colours, indigo, orange, pink, violet and gold, the two ends of the palette first so two things are as far apart as the palette goes. The gold is the deeper of the palette's two on the light page (the palest washes out as a filled cell there), and the pale one's light-page value on the dark page. A figure with one kind of thing is indigo. Text on one gets its colour from the kit (`Cell`, `Bar`, `inkOn`): white on indigo, pink and violet and black on orange and gold on the light page, black on all five on the dark page; nothing else in a figure is coloured. The first four also colour the dot avatars in comments, whose few, big dots grow in one of eight directions so two people of one colour differ. A byte field, like a batch in the bone batcher, has its offset above, a bracket under its bytes, and under that its name in sans with its type or range in mono on a second line.

An aside in a post's text (a caveat, a warning before a risky step, an update added later) is a `Note` (`src/components/Note.astro`): a rule down its left like a quote's, a small label in ink, then ordinary text. No box, no icon, no colour; a warning's rule is ink. At most two in a post.

Keep figures plain. One idea each, drawn with solid colour squares and bars like the bone batcher, and only where a picture says it better than the text (a byte layout, an ASCII diagram, a calculation). Most should be static diagrams; make one interactive only when trying it teaches something. No checklists, chip clouds or boxes inside boxes in a figure, and nothing that repeats the paragraph next to it. Code goes in a figure only when the figure points at it (an annotated listing, a diff, a terminal session); otherwise it is a code block in the text. Mono is for data only (dates, counts, lengths, bytes, types); labels in figures, field names included, are sans. The filters on the writing index (all / posts / notes / references) are text toggles like the sorts, not pills. Signed out, the comment box is a grey panel with no border, so it doesn't look like a field, with the sign-in buttons right after the words. Task boxes in comments are drawn, ink when ticked. A trailing "(Verified …)" on a heading is left out of the contents list. Posts with a hero whose crop doesn't suit the list's box can give a `thumb`. Sorts (new / top, on the writing index and in comments) are underlined text, in ink: the accent is for links. The "read more" on a long comment is a button, so it is ink too. There are no drop shadows except under the command menu, which only fades in. Search matches are marked in heavier ink, not a colour. Hex is lower case. Dashes in post text are em dashes without spaces (—), never a hyphen: in this typeface a spaced en dash looks like a hyphen. Nested list levels get disc, circle, square. Headings and list titles use `text-wrap: pretty`, and the home tagline only breaks between its parts, dropping the "·" there. The sans has its real italic loaded, and its regular file is preloaded so text doesn't repaint.

## Share cards

A link to the site shows a card (`src/lib/og/`). Every card is the same: the title at the top left in the site's type, "theaddonn" at the bottom left, and a picture on the right, on the site's page colour. The picture is the post's hero in a frame, or else the site's dots: the post's own pattern in its area's colour, or every colour for pages that aren't posts. A page's name is set big, like the name on the home page; a post's title at a tenth of the card's height, which is what stays readable at the size a chat shows it. No labels, dates or avatars: they can't be read at that size, and the chat prints the facts itself.

No app says which theme its reader uses, so there are three versions. Light, like the site by default, for everywhere. Dark for Discord, where nearly everyone reads on a dark ground and a light card glares: Discord says who it is when it fetches a page, and the Worker points it at the dark card. Dark without the site's name for X, which lays its own title label over that corner and prints the domain under the card; X reads its own tag, so that one needs no guessing.

## Comments

The bar under a post's title (its votes, the comment count, share) comes back at the end of the post as the comments' header: the votes again, "7 comments" as the heading, the sort, and share for a link to the comments. One bar, not a bar and then a heading. The box for a new comment is one line with your picture in it; it opens when clicked into, and "sign out" is at its foot. For the site's author, comments waiting for approval are a line under that box, not a second box.

Nothing a comment says about an action stays on the page. Why a vote is off, that a link was copied, that something failed: a short notice at the bottom of the window (`src/lib/notice.ts`), the main button's ink on paper turned round, gone after a few seconds. Only what is true for as long as it shows stays in place: "pending", a question waiting for yes or no, an error about the text in a box.

A vote never moves a comment: the order is set when the comments load and when the sort is changed. A comment just written goes first among its siblings and is tinted for a moment, and so is one arrived at by its link (`#comment-<id>`: the time next to its author, or "copy link" in its menu). Replies it is under unfold, and a chain too deep to show in place opens on its own.

A vote that won't count is never shown and then taken back: the page knows who may vote (a new account can't vote on other people's comments until one of its own has been approved) and says why before anything changes. Questions (delete, remove, ban) are asked in place with yes and no, in the thread and in the author's waiting list alike, never in a browser dialog. A table in a comment keeps its words whole and scrolls sideways when it doesn't fit.

One reply or edit box is open at a time. What is typed is kept as a draft until it is sent, so closing a box, a reload or signing in loses nothing, and Escape only closes a box with nothing new in it. Folding a thread (its line, or "hide replies" in the menu) hides the replies, not the comment.

## Motion

- Moving between pages is a plain cross-fade. Nothing slides or flies, the header does not animate, and no element is given a shared `transition:name` (titles used to morph between the list and the post, which read as text moving around).
- The dots at the top of the home page move like a slow tide: the bands slide a little one way and back over about a minute, and dots near the pointer swell. The tide follows the clock, not the visit: every window shows the same picture at the same moment, and loading the page again doesn't start it over. A dot the tide brings or takes grows or shrinks over about a second, so the edge of a band never twinkles. It runs only while it is on screen, at a low frame rate while the pointer is away, and not at all on a touch screen (a finger there is the start of a scroll).
- The first time the front page is opened in a visit the dots come in: each grows from nothing where it stands, the gold corner first and the indigo one last, in about a second. The name and the text are there from the start. Coming back to the page later in the visit, the dots are simply there. It is CSS on the still picture, so it needs no scripts.
- The server draws the dots as a still picture, and the canvas takes over from exactly that picture and eases to where the clock has the tide, so nothing jumps when scripts start. Between the widths the still pictures were measured at, the few dots the picture left out near the type grow in.
- An area picked in search scrolls to that area in the work list and tints it for a moment. "work" in the header jumps to the Work heading; it is a part of the home page, so it is never marked as the current page.
- Images in posts show a placeholder of their final size with a soft sweep until they load, so the text never jumps.
- Everything else is a colour or underline change of 150ms (`--hover-duration`); cards to other posts firm up their border, they don't lift.
- Switching theme, the new theme spreads out from the theme button in about half a second, and the front of it is dots: big, then smaller, then small. Dots over the whole window at once was too much; a plain fade said nothing. Where the browser can't do it, and with reduced motion, the theme simply changes.
- With `prefers-reduced-motion`, the dots stay still and ignore the pointer.

## Changing the dots

`src/lib/halftone.ts` is the grid and the colour run. `src/lib/poster.ts` is the picture at the top of the home page: its three shapes (`WIDE`, `MID`, `TALL`, each so many dots across and so many rows, an odd number so the corners are full), the field (`swell`: a slope, the bands and a crossing wave) and how it falls away around the type (`ebb`). `src/components/home/Poster.astro` draws the still pictures and sets the type; `src/components/home/poster-dots.ts` moves the dots (`TIDE`, `DRIFT`, `PULL`, `APPEAR` at its top).

The name is sized in `cqw` so it is the same part of the picture at every width; the line under it is in rem. Each still picture assumes where that type is (`calm`, in the picture's units), measured at the narrow end of the widths it is shown at. After changing the name's size, the line under it or a shape, measure again: with scripts off, no dot may sit under the type at any width, and at 360, 480, 768 and from 1280px the still picture and the canvas must be the same picture.

Adding an area means adding it to `DOMAIN_IDS`, `SPECTRUM_ORDER` and `domains` in `src/data/domains.ts` and a `[data-domain]` rule in `global.css`.

## Paper

A post prints, or saves as a PDF, in the light page's colours whatever theme is on (`src/styles/print.css`): the text, its figures and where it is from. No header, votes, comments or cards, and no buttons that only change a figure's view. A heading stays with what follows it. A figure, a picture, a table row or a short block of code is never cut in half. Long lines of code wrap, a table is a table even when printed from a phone, and a link out says its address instead of being underlined. The other pages print plainly: their text and lists, the home page without its field of dots. Print from both Chrome and Firefox after changing it: they break pages differently.

## Phones

Everything a thumb taps is at least 40px tall on a touch screen, without changing how it looks: small text links and buttons get `.tap` (padding with a matching negative margin, only under `pointer: coarse`), and controls like votes grow a little. Nothing depends on hover: a vote that's off says why when tapped, heading `#` links stay faintly visible, and the thread line doesn't fold threads. Long posts get a folding contents list above the text where the side list doesn't fit: the sections numbered, the headings under each in line with its title and without a number. Code and tables that scroll sideways show a line on their cut edge, in comments too; in a post table the first column and code values never break (a table that then doesn't fit a phone is stacked). Comment threads open on their own after three levels instead of five, so replies keep a readable width. Search filters wrap rather than run off the panel, and the search has a close button. A post table too wide for a phone is laid out a row at a time, each value after its column's name. Short inline code never breaks; long names break at `.`, `/` and `::` first, then at `_` and camelCase, and the box is left open at the break so the halves read as one name. A hyphenated word in a heading or contents entry (FNV-1a) stays whole, and a heading's `#` is tied to its last word so it never wraps alone. Short words like "x" get an invisible 40px box (`::after` on `.tap` and `.hit`).
