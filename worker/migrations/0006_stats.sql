-- Statistics for the site's author: one row for each page someone opened or something fetched.
-- No IP address and no user-agent string is kept; see worker/README.md, "Statistics".
CREATE TABLE stat_hits (
  -- Random, made by the page that reports the view, so it can add time and scroll depth to it later.
  id TEXT PRIMARY KEY,
  at INTEGER NOT NULL,
  path TEXT NOT NULL,
  -- The post's slug, when the path is a post.
  post TEXT,
  -- What was fetched: 'page', 'missing' (a 404), 'markdown' (a post's .md), 'feed' (rss.xml) or 'llms' (llms.txt).
  kind TEXT NOT NULL DEFAULT 'page',
  -- Who: 'person', or 'ai', 'search', 'preview', 'feed', 'seo', 'monitor', 'tool', 'automated', 'bot'.
  class TEXT NOT NULL,
  -- The crawler's or app's name. Empty for people.
  agent TEXT,
  -- A person, for 30 days: a hash of IP and browser with a salt that is thrown away after that (stat_salts).
  visitor TEXT,
  -- The site's author, signed in.
  own INTEGER NOT NULL DEFAULT 0,
  -- How they arrived: 'new' (from outside), 'in' (a link on the site), 'reload' or 'back'.
  nav TEXT,
  -- The tag on the link they followed (?s=discord), the site they came from (host only), the page on this site before.
  source TEXT,
  referrer TEXT,
  via TEXT,
  device TEXT,
  os TEXT,
  browser TEXT,
  country TEXT,
  lang TEXT,
  theme TEXT,
  -- The window's width, to the nearest 50.
  width INTEGER,
  -- Seconds the page was open and in use, and the furthest point of the text reached (0 to 100).
  seconds INTEGER NOT NULL DEFAULT 0,
  depth INTEGER NOT NULL DEFAULT 0,
  -- JSON: seconds spent under each heading of a post, by the heading's id.
  sections TEXT,
  -- How many reports the page has added, and how many events they carried: both have a ceiling.
  updates INTEGER NOT NULL DEFAULT 0,
  events INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX stat_hits_at ON stat_hits(at);

-- Things done on a page: a share, a vote, a link followed out, a figure used.
CREATE TABLE stat_events (
  hit TEXT NOT NULL,
  at INTEGER NOT NULL,
  name TEXT NOT NULL,
  detail TEXT
);
CREATE INDEX stat_events_at ON stat_events(at);

-- The salt for each 30-day period's visitor hashes. Deleted when the period ends, after which
-- nothing can tie a hash back to an address.
CREATE TABLE stat_salts (
  period INTEGER PRIMARY KEY,
  salt TEXT NOT NULL
);
