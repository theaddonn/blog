# theaddonn.dev

Maybe this is my blog era... ¯\\\_(ツ)\_/¯

What I work on and what I write. [Astro](https://astro.build), React for the interactive parts, Tailwind, hosted on Cloudflare.

## Run it

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # the static site, in dist/
pnpm preview   # serve the build
pnpm check     # look over the build: links, pictures, share cards, the content policy, script weight
```

Comments and sign-in need the Worker as well: `pnpm dev:api` in a second terminal. See [`worker/README.md`](worker/README.md).

## Where things live

| Path | What it is |
| --- | --- |
| `src/content/writing/` | Posts, notes and reference docs, as Markdown or MDX. One file or folder each. |
| `src/data/projects.ts` | The projects on the home page. |
| `src/data/domains.ts` | The areas of work, their order and their colours. |
| `src/data/site.ts` | Name, handle, tagline, intro, email and links. |
| `src/pages/` | One file per page, plus the files that are generated (see below). |
| `src/components/home/` | The home page: the dots at the top, the work list, the latest writing. |
| `src/lib/halftone.ts`, `src/lib/poster.ts` | The dots. |
| `src/styles/global.css` | Colours, type and shared styles. |
| `worker/` | The Cloudflare Worker behind comments, votes and sign-in. |
| [`DESIGN.md`](DESIGN.md) | How the site is meant to look, and why. Read it before changing the look of anything. |

## Write a post

Add `src/content/writing/my-post.md`, or `my-post/index.mdx` if it has pictures or figures:

```md
---
title: The title
description: One or two sentences. Shown in lists, in search results and in link previews.
date: 2026-12-12
kind: post          # post, note or reference
domain: networking  # an id from src/data/domains.ts
tags: [rust]
---

The post.
```

That is all a post needs. Everything under "What builds itself" follows from it.

Optional fields:

| Field | What it does |
| --- | --- |
| `updated: 2026-12-20` | Shown next to the date; used as the page's last change. |
| `draft: true` | Shows in dev, left out of the build. |
| `source: { label, url }` | Where it was first published, if somewhere else. |
| `extends: <post id>` | A short follow-up to another post. The two link to each other. |
| `testedOn: ...` | The version the findings were checked against. A note to self; not shown. |
| `hero: { image, alt }` | A picture from the work, at the top of the post, in lists and on its share card. |

A hero lives next to the post:

```yaml
hero:
  image: ./hero.jpg
  alt: What's in the picture.
  href: https://x.com/...   # optional: where it was first posted; the hero links there
  position: 50% 40%         # optional: which part to keep when it's cropped (CSS object-position)
  thumb: ./thumb.jpg        # optional: a tighter crop for lists
```

A post without one gets dots in its area's colour.

What a post shows has to be in the repo. A picture, video or embed from another site is stopped by the content policy (`public/_headers`) once the site is live, though it shows in `pnpm dev`.

Figures come from the kit in `src/components/react/widget/`: its [README](src/components/react/widget/README.md) says which one to use for what, and `/writing/figure-kit/` on the dev server shows them all. A figure only one post needs goes in `src/components/react/posts/<post id>/`. Add `client:visible` to an interactive one.

## What builds itself

Nothing here is written by hand. It all comes from the posts, `projects.ts` and `site.ts` at build time.

| Address | What it is | Made by |
| --- | --- | --- |
| `/og/<page>.png` | The share card for every page (1200×630), in three versions: light, dark for Discord (`/og/dark/`), dark without the site's name for X (`/og/x/`). | `src/lib/og/`, `worker/index.ts` |
| `/rss.xml` | The feed, with each post's full text. | `src/pages/rss.xml.ts` |
| `/sitemap-index.xml` | Every page, with the date it last changed. | `astro.config.mjs` |
| `/robots.txt` | Everything may be crawled, by search engines and AI crawlers; points at the sitemap. | `src/pages/robots.txt.ts` |
| `/llms.txt`, `/llms-full.txt` | The site described for language models, and all writing in one file. | `src/pages/llms*.txt.ts` |
| `/`, `/writing/`, `/writing/<post>/` as Markdown | For a program that asks with `Accept: text/markdown`: `llms.txt`, or the post's Markdown. Browsers get the page. | `worker/markdown.ts` |
| `/writing/<post>.md` | Every post as plain Markdown. | `src/lib/markdown.ts` |
| `/.well-known/security.txt` | Where to report a hole in the site. | `src/pages/.well-known/security.txt.ts` |
| Structured data in each page | Who the site belongs to, the projects, each article's dates and author (schema.org). | `src/lib/seo.ts` |
| `/search.json` | The search menu's index: every post's text by section. | `src/pages/search.json.ts` |
| Stars and "users reached" | Fetched from GitHub, crates.io and PyPI. | `src/lib/live.ts`, `src/lib/reach.ts` |

Two things to know:

- After changing how share cards look, raise `CARD_VERSION` in `src/lib/og/cards.ts`. Discord and X keep a card for days; a new address makes them fetch it again.
- When a fetch fails, or in dev, the numbers in `src/data/` are used. "Users reached" adds stars, release downloads, and Marketplace sales estimated from the hand-counted ratings in `src/data/reach.ts`.

## Commits

Commit messages and pull request titles follow [Conventional Commits](https://www.conventionalcommits.org): `type(scope): summary`, such as `fix(comments): keep a draft when the box closes` or `docs: explain the share cards`. The types in use are `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `ci` and `chore`; the scope is optional.

## Deploy

Push to `main`. [`.github/workflows/site.yml`](.github/workflows/site.yml) type-checks, builds, looks over the result, applies new database migrations and deploys to https://theaddonn.dev. It also runs every night to refresh the numbers, and checks every pull request without deploying.

Looking over the result is `scripts/check-site.mjs`: a link that goes nowhere, a picture nobody described or a page that got too heavy stops the deploy, and the site stays as it was. What is wrong, and what to do about it, is listed on the run's page on GitHub, which can also mail you when a run fails, nightly ones included (Settings, Notifications, Actions).

It needs one repository secret, `CLOUDFLARE_API_TOKEN`: a Cloudflare API token from the "Edit Cloudflare Workers" template with "D1: Edit" added.

By hand:

```sh
GITHUB_TOKEN=$(gh auth token) pnpm run deploy
```

`GITHUB_TOKEN` is for the star counts: GitHub allows 60 requests an hour without one.

To host it somewhere else:

| Variable | Default | What it is |
| --- | --- | --- |
| `SITE_URL` | `https://theaddonn.dev` | The full origin. Used in the feed, the sitemap, canonical links and share cards. |
| `BASE_PATH` | `/` | The path the site is served under, such as `/blog` for a GitHub Pages project site. |

Mail for the domain goes through Cloudflare Email Routing: a catch-all rule forwards every address at theaddonn.dev to a private inbox. The site shows `contact@`. Change it with `wrangler email routing rules update theaddonn.dev catch-all ...`.
