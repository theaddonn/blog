# The Worker

The site is static, but a few things need a server: signing in, comments, votes and view counts. They live in a Cloudflare Worker, configured in `wrangler.jsonc` at the root of the repo. `/api/*` runs the Worker. Pages pass through it too, for three reasons: when Discord fetches a page, it is pointed at the dark version of that page's share card; a crawler or link preview fetching a post is counted as a view; and a program that asks for Markdown (`Accept: text/markdown`) gets the post's Markdown at the post's own address, and `llms.txt` at `/` and `/writing/`. Everything else is served straight from `dist/`.

| File | What it is |
| --- | --- |
| `index.ts` | Routes, the origin check on writes and the per-IP rate limit. |
| `avatars.ts` | Commenters' pictures, fetched from GitHub and Discord and passed on, so readers' browsers never ask there. |
| `auth.ts` | GitHub and Discord sign-in (OAuth in a popup) and sessions. |
| `comments.ts` | Comments, replies, votes, views, reports and moderation, with the spam rules. |
| `markdown.ts` | Which pages have a Markdown version, and who is given it. |
| `stats.ts` | Statistics for the author: what was opened, by whom, from where, and how far it was read. |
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

## Commenters' pictures

`GET /api/avatar/<user>?v=<mark>` passes on the picture whose address was stored when its owner signed in, so a reader's browser never asks GitHub or Discord for it. `/privacy` promises that, so keep the two in step.

- The request to them is a new one, with nothing of the reader's in it: no address, cookie or browser. Cloudflare adds the site's name (`CF-Worker`) and the data centre (`Cf-Ray`).
- Only someone's current picture has an address here, so a made-up one is neither fetched nor kept. A picture comes from the two picture hosts or not at all: no redirects, bitmaps only, at most 256 kB and 5 seconds.
- Each data centre keeps a picture for up to a week, and remembers for ten minutes that one didn't come. The page then draws the disc of dots.
- A new Discord picture has a new address, which the site learns when its owner signs in again. A GitHub picture's address never changes, so a new one shows by itself, but only once the kept copies have run out, within a week or two.
- A banned account's picture isn't fetched any more. Copies already kept run out within the week.

## Statistics

The author's dashboard is at `/stats`. It is there for the GitHub account in `ADMIN_GITHUB_ID`, signed in (on any post, in the comments), and for nobody else: to anyone else the page and `/api/stats` answer as addresses that don't exist. Signed in, the author is sent a link to it in the header and the footer, and on each post a link to that post's numbers; the Worker adds them on the way out (`forAuthor` in `index.ts`), so nothing about the page is in what everyone else is sent. The same numbers are at `GET /api/stats?days=30`, as JSON or, with `&format=md`, as a page of Markdown; `&post=<slug>` narrows them to one post and adds how far its readers got, the time in each of its sections and where its readers went next, and `&own=1` includes the author's own visits. A program reads them with `Authorization: Bearer $STATS_TOKEN`.

Where the rows come from:

- A browser reports its own page view from the page's script (`src/lib/stats/track.ts`, `POST /api/hit`), then adds to it (`POST /api/hit/<id>`): seconds in use, how far down the text it got, seconds under each heading of a post, and what was done (a share, a link followed out, a figure used, a card to another post followed, what was typed into the site's search and whether it led anywhere).
- What only fetches (a crawler, a link preview, a feed reader, a script) is logged by the Worker when it fetches a page, the feed, a post's Markdown or `llms.txt`, under its class (`ai`, `search`, `preview`, `feed`, `seo`, `monitor`, `tool`, `automated`, `bot`) and its name.
- A link can say where it was posted: `?s=discord` (or `utm_source`, `ref`). The page reads the tag and takes it off its address. The share button adds `?s=share`.

What is kept, and what isn't (`/privacy` tells readers the same):

- No IP address and no user-agent string. From them only: country and, for a page opened in a browser, the region within it (a state or province, as Cloudflare places the address: `US-WA`, `DE-SN`), device type, operating system and browser family. Nothing finer than the region is read: no city, postcode or coordinates. The window's width is kept to the nearest 50 pixels.
- To count different people, a hash of IP and browser with a random salt. The salt changes every 30 days and the old one is deleted, so a hash can't be tied to an address afterwards, or to the same person in the next period.
- No cookie and nothing in the browser's storage. `localStorage['no-stats'] = '1'` (the switch on `/privacy`) turns the reporting off for that browser, and the public view count with it; so does a browser's Global Privacy Control signal.
- Rows are deleted after 400 days.
- Who liked a post, by account name (`likes` in the answer, "likes" on the dashboard), is only sent to the author's signed-in session. A program reading with `STATS_TOKEN` never gets it, and the Markdown report never carries it. It lists thumbs up only (who voted a post down is listed nowhere), names only likes made with an account, and gives the day and not the time, so a name can't be put to a row of the visit statistics.

Everything a browser or a crawler sends is checked and cut to size before it is stored, and it is only ever shown as text (in the Markdown report, as `code`, so it can't be markup or pass for an instruction). An event has to be one of a fixed set of names with a detail of the right shape (`EVENTS` in `stats.ts`); a view takes 40 events and 60 reports. Reports have their own per-IP limit (`STATS_LIMIT`), so reading can't use up the limit for votes and comments, and there is a ceiling on the rows a day may add, so a flood can't use up the database's writes.

How some numbers are counted:

- A visitor's id is the same for 30 days at most, and all ids start over on fixed 30-day boundaries. Returning visitors are therefore undercounted, and so are people behind one address with identical phones.
- Seconds are counted while the page is showing and something has moved lately: in the last minute, or on a post in the time the text on the screen takes to read at 150 words a minute, up to five minutes. Until 2026-12-18 it was a minute everywhere, which cut short anyone reading a full desktop screen (300 to 400 words) without touching anything, so times on desktop run low for views from before then.
- Depth is how far down the text someone got by reading on a screen at a time. A jump to the comments, or a reload that comes back up at the end, doesn't count as having read it.
- "Read to the end", "left within 10 seconds" and average depth are counted over views that began a reading: not reloads, and not steps back to a page.
- "Read through" is a reading that reached the end and spent at least half the time the post takes to read in its text. That is the reading time written on the post (`src/lib/reading.ts`): the words of its running text and its code as they are on the built page, at 200 a minute, with tables and figures left out. Every view, old or new, is held against the reading time the post has now, so the share moves for past views too when a post or the way it is measured changes. Reaching the end alone can be a scroll; this is the share that read. It is out of the readings of posts whose length is known, which is all of them unless a post has left the site.
- The median time is the middle reading's, and the mean beside it is of the same readings. A few long stays pull the mean up, so the median says more about what was read. The dashboard's "time on a post" is a third count, as before: the average over every view that stayed at all.
- Time in a post's sections counts under the heading the middle of the screen is under: `_intro` before the first heading, and `_after` once the text has ended above the middle and its start has left the screen (the comments, the cards to other posts). Until 2026-12-18 that last part was counted under the post's last heading, and as time in the text, so read through runs a little high for views from before then.
- Regions are kept since 2026-12-20, and not every address has one. Their shares are of the views that do, and the dashboard says how many that is. In a few small countries a region is as small as a town.
- "Went on" is someone going from a post to another page of the site, from any view of it; where to is in a post's own numbers.

The Worker reads the posts' titles, reading times and headings from the build (`/stats/posts.json`, made by `src/pages/stats/posts.json.ts`), to name and order what it reports. Like the dashboard, that file is only sent to the author.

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
STATS_TOKEN=...            # any long random string, to read /api/stats without signing in
```

Sign-in only works locally if the OAuth app allows `http://localhost:4321/api/auth/<github|discord>/callback`. A GitHub OAuth app takes only one callback URL, so local testing needs a second GitHub app.

## Deploying

```sh
pnpm run deploy   # build, apply new migrations to the live database, deploy
```

Secrets are set once with `wrangler secret put <NAME>`: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `IP_SALT` (any long random string; changing it resets who has voted) and `STATS_TOKEN` (any long random string; lets a program read the statistics).

Look at the live database with `wrangler d1 execute theaddonn-site --remote --command "SELECT ..."`.
