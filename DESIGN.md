# Design

How this site is meant to look and why. Read it before changing the look of anything; it is short on purpose.

## The idea

A quiet page with one drawing on it. Everything except the drawing is plain: small type, a neutral background, one accent colour. The drawing is where the colour and the movement live.

The drawing is a pile of slabs made of dots, one slab per area of work, pale gold at the top down to indigo at the bottom. One area is open at a time. Its slab separates from the pile and its entry in the list beside it unfolds.

## Rules

- **Lucy and theaddonn are two names, used in different places.** "theaddonn" is the site name (header, page titles, feed). "Lucy" is the person (the heading on the home page, the prose). Never set them side by side as a lockup, and never write "theaddonn" in capitals.
- **Software engineer, not a job title.** No employers, no roles. The work is described by what it is (protocols, compilers, rendering, formats), not by the game some of it targets.
- **The drawing has no name on the page.** Do not caption it or call it "the stack".
- **Copy is casual and short**, the way the posts are written. No slogans, no three-part lists for rhythm, no punchlines after a colon. If a sentence sounds like an advert, cut it.
- **The header is opaque.** No translucency or blur: coloured dots scrolling underneath showed through as soft blobs, most visibly for a few frames during a page change.
- **Nothing edge to edge.** Content sits in a centred column (`.container-page`, 78rem). No full-bleed colour bands.
- **Posts read at README width.** Post text, figures, the hero and comments run to `--reading-width` (56rem, about a GitHub README) at 16px. The contents list sits beside them from 80rem screens up.
- **No giant type.** The largest text on the site is the name on the home page at about 2.9rem.
- **One typeface for text**, Hanken Grotesk, and IBM Plex Mono for data only (dates, languages, star counts, repository names, code). No serif.
- **Colour means an area.** The nine area colours appear as small dots next to an area's name and in the drawing. They are not used for decoration. Links and the current nav item use the single accent (violet): links inside sentences get a violet underline (`.prose a`, `.text-link`), links that are page furniture (footer, post footer) a grey one (`.link`). Areas are named by their short name, in lower case, wherever they label something (post meta, the writing index, search previews); the full name is for headings.
- **The profile picture is small.** It sits to the right of the name on the home page as a circle about the height of the lowercase letters, with a hairline ring so it holds its edge in dark mode. It is `src/assets/avatar.jpg`; replace that file to change it.
- **Icons are rare.** Brand marks for the contact links, small arrows on links, the theme toggle. Nothing decorative.
- **Search looks like a search field.** The header has a real field ("search", with its shortcut) that opens the menu; on phones it shrinks to the icon. The menu (`CommandMenu.tsx`) searches the full text of posts by section, with projects and areas, from `/search.json`, which is built with the site and fetched when the page is idle. `/` or Ctrl/⌘ K opens it, Tab switches the filter.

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

Area colours, top of the drawing to the bottom. They are set twice and must match: `domains` in `src/data/domains.ts` (for the canvas) and the `[data-domain]` rules in `global.css` (for dots and borders).

| Area | Colour |
| --- | --- |
| Documentation | `#f5d679` |
| AI | `#f3bb4c` |
| Automation | `#f19a38` |
| Games & modding | `#ec773d` |
| Security & reverse engineering | `#e2574f` |
| Networking | `#cc4273` |
| Languages & runtimes | `#a03e95` |
| Operating systems | `#6946a9` |
| Embedded | `#3c3f96` |

Put `data-domain="networking"` (or any area id) on an element and `.swatch` inside it takes that colour.

## Type

One scale, defined in the `@theme` block of `src/styles/global.css`. It overrides Tailwind's own size names, so markup uses `text-xs` … `text-4xl` and CSS uses `var(--text-xs)`. Every font size on the site is one of these; no `text-[…]` values.

| Step | Size | Role |
| --- | --- | --- |
| `2xs` | 0.75rem | Data in mono: dates, languages, star counts, keys |
| `xs` | 0.8125rem | Labels and meta: captions, counts, group headings |
| `sm` | 0.875rem | Secondary text: navigation, footer, chips, small links, listing text |
| `base` | 1rem | Interface text and post text: row titles, menus, posts and comments |
| `lg` | 1.0625rem | Ledes: the home intro, page descriptions |
| `xl` | 1.25rem | Small headings: h3 in posts |
| `2xl` | 1.5rem | Section headings: Work, Writing, h2 in posts, stat numbers |
| `3xl` | 2.25rem | Page titles |
| `4xl` | 2.75rem | The name on the home page |

Headings use `tracking-tight` (-0.02em); the two largest sizes use `tracking-tighter` (-0.03em). Weights are 400 for text and 600 for headings and names. Navigation, chips and small labels are lower case.

Shared shapes and timing live next to the colours: `--radius-box` (10px) for cards, figures, code and images, `--radius-key` for inline code and keys, `--radius-pill` for chips, and `--hover-duration` (150ms) for every hover.

## Shapes

Below the top of the home page everything is a list, not a grid of cards. Work and writing on the home page share one table-like layout (`.listing-group`, `.listing-row` in `global.css`): a label column, a title, a line of text, and two right-aligned bits of data, separated by hairlines. Project blurbs are one short sentence so every row is the same height; check with a wide and a narrow window after editing them. Post rows put the summary under the title and cut it at two lines.

The writing index is a feed instead (`.writing-item`): area and kind, title, a two-line summary, then date, minutes, score and comment count in mono, with the post's hero on the right. A post without a hero gets the dotted placeholder in its area's colour (`Stipple.astro`, `src/lib/stipple.ts`), here, at the top of the post and on its share card. Score and comments come from `/api/posts` after load, are hidden at zero, and drive the new / top sort.

Figures inside posts have a 1px `--line` border and a 10px radius. They are all built from the kit in `src/components/react/widget/` (a frame with title, subtitle and caption, a padded body, number tiles, a segmented toggle, a slider, a switch, `SERIES_COLORS` for things that need telling apart, and two static diagrams: `ByteLayout` for byte formats and `Flow` for steps in order), so every post's figures look like one family. A post's own figures live in `src/components/react/posts/<post id>/`. A figure only shows what its post says: no invented numbers.

Keep figures plain. One idea each, drawn with solid colour squares and bars like the bone batcher, and only where a picture says it better than the text (a byte layout, an ASCII diagram, a calculation). Most should be static diagrams; make one interactive only when trying it teaches something. No checklists, chip clouds, code blocks or boxes inside boxes in a figure, and nothing that repeats the paragraph next to it. Mono is for data only. The filter buttons on the writing index are pills. Sorts (new / top, on the writing index and in comments) are underlined text. There are no drop shadows except under the command menu.

## Motion

- Moving between pages is a plain cross-fade. Nothing slides or flies, the header does not animate, and no element is given a shared `transition:name` (titles used to morph between the list and the post, which read as text moving around).
- The drawing piles up once per visit, then floats slightly while it is on screen. It steps through the areas every three seconds until someone hovers, focuses or taps it, and then stays where they put it.
- "show below" on the drawing scrolls to that area in the work list and tints it for a moment.
- Images in posts show a placeholder of their final size with a soft sweep until they load, so the text never jumps.
- Everything else is a colour or underline change of 150ms (`--hover-duration`).
- With `prefers-reduced-motion`, the drawing appears in place and does not float or step.

## Changing the drawing

`src/lib/strata.ts` generates the dots: geometry in `GEO`, density in `DENSITY`, light per face in `LIGHT`. `src/components/react/stack/` draws and animates them: `pose.ts` places each slab every frame (`OPEN_ABOVE` and `OPEN_BELOW` set how far the pile opens), `paint.ts` paints the dots, `useStackDrawing.ts` runs the frame loop. `CYCLE_MS` in `Stack.tsx` sets how fast it steps. Adding an area means adding it to `DOMAIN_IDS`, `STACK_ORDER` and `domains` in `src/data/domains.ts` and a `[data-domain]` rule in `global.css`; check that the pile still fits its square (the bottom slab must stay inside when the pile is open).

## Phones

Everything a thumb taps is at least 40px tall on a touch screen, without changing how it looks: small text links and buttons get `.tap` (padding with a matching negative margin, only under `pointer: coarse`), and controls like votes grow a little. Nothing depends on hover: a vote that's off says why when tapped, heading `#` links stay faintly visible, and the thread line doesn't fold threads. Long posts get a folding contents list above the text where the side list doesn't fit. Code and tables that scroll sideways show a line on their cut edge, in comments too; in a post table the first column and code values never break. Comment threads open on their own after three levels instead of five, so replies keep a readable width. Search filters wrap rather than run off the panel.
