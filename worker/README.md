# The Worker

The site is static, but a few things need a server: signing in, comments, votes and view counts. They live in a Cloudflare Worker, configured in `wrangler.jsonc` at the root of the repo. `/api/*` runs the Worker. Pages pass through it too, for two reasons: when Discord fetches a page, it is pointed at the dark version of that page's share card, and a crawler or link preview fetching a post is counted as a view. Everything else is served straight from `dist/`.

| File | What it is |
| --- | --- |
| `index.ts` | Routes, the origin check on writes and the per-IP rate limit. |
| `auth.ts` | GitHub and Discord sign-in (OAuth in a popup) and sessions. |
| `comments.ts` | Comments, replies, votes, views, reports and moderation, with the spam rules. |
| `migrations/` | The D1 database schema. Add a new numbered file to change it. Never edit one that has been applied. |

The comment UI is in `src/components/react/discussion/`. Type-check the Worker with `pnpm types && tsc -p worker` (the first part generates the binding types from `wrangler.jsonc`).

## Spam and moderation

- Commenting and voting on comments need a GitHub or Discord account.
- Comments from accounts younger than 30 days wait for approval. Once one of someone's comments has been approved, their later ones show straight away.
- Comments with more than 3 links wait for approval too.
- Reports from 3 established accounts hide a comment until it's looked at.
- Each account can post 5 comments per 10 minutes and 40 per day. Each IP can make 20 writes a minute.
- A comment starts with its author's upvote, like Reddit, and the author can take it back or change it. New accounts can vote on other people's comments once one of their own has been approved.
- Votes on posts work without signing in: once per account, or once per IP (per /64 on IPv6) for people who aren't signed in. IPs are stored only as a salted hash. Posts and comments both show a score (ups minus downs). The author also sees the split, on hover.
- A post's views count each reader (an IP and a browser) again 12 hours after their last counted view. A browser is counted when the page's script asks; crawlers and apps that fetch a link to preview it (Discord, Slack) are counted when they fetch the page. Views don't use up the per-IP write limit. The hash that remembers a reader covers one post and is deleted 12 hours after its view.
- Comments are capped at 4000 characters and 80 lines. Long ones are folded with "Read more".

The GitHub account in `ADMIN_GITHUB_ID` is the site author. Signed in as that account, every post shows the comments waiting for approval, with approve, remove and ban buttons on each comment.

## Running it locally

```sh
pnpm dev:api       # the Worker on :8787, with a local database
pnpm dev           # the site on :4321, which passes /api to the Worker
```

Open http://localhost:4321, not 127.0.0.1: the Worker only takes writes from `SITE_ORIGIN`. Local settings and secrets go in `.dev.vars`, which isn't committed:

```sh
SITE_ORIGIN=http://localhost:4321
IP_SALT=anything
SKIP_POST_CHECK=1        # dist/ may be older than the posts in dev
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
DISCORD_CLIENT_ID=...
DISCORD_CLIENT_SECRET=...
```

Sign-in only works locally if the OAuth app allows `http://localhost:4321/api/auth/<github|discord>/callback`. A GitHub OAuth app takes only one callback URL, so local testing needs a second GitHub app.

## Deploying

```sh
pnpm run deploy   # build, apply new migrations to the live database, deploy
```

Secrets are set once with `wrangler secret put <NAME>`: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` and `IP_SALT` (any long random string; changing it resets who has voted).

Look at the live database with `wrangler d1 execute theaddonn-site --remote --command "SELECT ..."`.
