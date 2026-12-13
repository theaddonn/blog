Maybe this is my blog era...

¯\\\_(ツ)\_/¯

## Running it

The site is built with [Astro](https://astro.build), React for the interactive parts, and Tailwind.

```sh
pnpm install
pnpm dev       # http://localhost:4321
pnpm build     # static site in dist/
pnpm preview   # serve the build
```

## Where things live

| Path | What it is |
| --- | --- |
| `src/content/writing/` | Posts, notes and reference docs, as Markdown or MDX. One file or folder each. |
| `src/data/projects.ts` | The projects listed on the home page. |
| `src/data/domains.ts` | The areas of work, their order and their colours. |
| `src/data/site.ts` | Name, handle, email and links. |
| `src/lib/strata.ts`, `src/components/react/Stack.tsx` | The drawing on the home page. |
| `src/styles/global.css` | Colours, type and shared styles. `DESIGN.md` explains the choices. |
| `worker/` | The Cloudflare Worker behind comments, votes and sign-in. See `worker/README.md`. |

## Writing a post

Add `src/content/writing/my-post.md` (or `my-post/index.mdx` if it has images or components):

```md
---
title: The title
description: One or two sentences for the list and the top of the page.
date: 2026-12-12
kind: post          # post, note or reference
domain: networking  # an id from src/data/domains.ts
tags: [rust]
---

The post.
```

Figures for a post go in `src/components/react/posts/<post id>/`, built from the kit in `src/components/react/widget/`, and are imported in the MDX (`client:visible` if they're interactive, nothing if they're static).

Optional fields: `updated`, `testedOn`, `draft: true`, `source: { label, url }` for things first published somewhere else, and `extends: <post id>` for a short follow-up to another post (the two then link to each other).

A post can have a hero: a picture from the work, shown at the top of the post and on its share card. Put the image next to the post (make the post a folder with an `index.mdx`) and add:

```yaml
hero:
  image: ./hero.jpg
  alt: What's in the picture.
  href: https://x.com/...   # optional: where it was first posted, the hero links there
  position: 50% 40%         # optional: which part to keep when it's cropped (CSS object-position)
```

A post without a hero gets a generated cover instead: a small dotted pile of slabs in its area's colour, picked from its id (`src/lib/cover.ts`, built to `/covers/` by `src/pages/covers/[...cover].webp.ts`). The writing index shows every post by its cover.

## Share cards

Every page gets a 1200×630 image for link previews (Discord, X, iMessage and so on), rendered at build time by `src/pages/og/[...card].png.ts`: the page's title next to a framed picture, which is a post's hero, else its cover, else (pages that aren't posts) the whole pile from the home page. After changing how cards look, bump `CARD_VERSION` in `src/lib/og/cards.ts` so Discord and X fetch them again. The layout is in `src/lib/og/CardLayout.tsx`, what each page's card says in `src/lib/og/cards.ts`.

## Deploying

The site runs on Cloudflare at https://theaddonn.dev: the static build, plus a Worker for comments and sign-in (`wrangler.jsonc`, `worker/`).

Pushing to `main` deploys it: `.github/workflows/site.yml` type-checks, builds, applies any new database migrations and deploys. It also runs once a night so star and download counts stay fresh, and checks every pull request without deploying. It needs one repository secret, `CLOUDFLARE_API_TOKEN`: a Cloudflare API token from the "Edit Cloudflare Workers" template with "D1: Edit" added.

Mail for the domain goes through Cloudflare Email Routing: a catch-all rule forwards every address at theaddonn.dev (the site shows `contact@`) to a private inbox. Change it with `wrangler email routing rules update theaddonn.dev catch-all ...`.

To deploy by hand instead:

```sh
GITHUB_TOKEN=$(gh auth token) pnpm run deploy
```

`worker/README.md` has the secrets the Worker needs and how to run comments locally.

To host the static part somewhere else, two environment variables control where it expects to live:

- `SITE_URL`: the full origin. Defaults to `https://theaddonn.dev`. Used for the RSS feed, the sitemap, canonical links and share cards.
- `BASE_PATH`: the path the site is served under. Leave it unset for a domain root; set it to `/blog` for a GitHub Pages project site.

Star counts and download numbers are fetched at build time (`src/lib/live.ts`). In dev, or when a fetch fails, the numbers in `src/data/` are used instead. Set `GITHUB_TOKEN` in CI, as GitHub only allows 60 requests an hour without one.

"users reached" on the home page adds up stars, release downloads (GitHub, crates.io, PyPI) and Marketplace sales estimated from the rating count (`src/lib/reach.ts`). The fallback numbers and the hand-counted Marketplace ratings live in `src/data/reach.ts`.
