/** What GET /api/stats answers with (worker/stats.ts), and the dashboard draws (src/components/react/stats/). */

/** A row of a breakdown: how many page views, by how many different people. */
export interface Share {
  label: string;
  views: number;
  visitors: number;
}

export interface PostStats {
  post: string;
  views: number;
  /** Views that began a reading: not a reload, and not a step back to the page. What `depth`, `finished` and `glances` are counted over. */
  reads: number;
  visitors: number;
  /** Arrivals from outside that landed on this post. */
  entries: number;
  /** Average seconds, of the views that stayed at all. */
  seconds: number;
  /** Average furthest point of the text reached, 0 to 100. */
  depth: number;
  /** Views that reached the end of the text. */
  finished: number;
  /** Readings that ended within 10 seconds. */
  glances: number;
  shares: number;
  /** Links followed out of the post. */
  out: number;
  copies: number;
  /** The public numbers, since counting began (not only this range). */
  counter: number;
  score: number;
  comments: number;
  /** Fetches by things that aren't people, in this range. */
  previews: number;
  ai: number;
  search: number;
  markdown: number;
  machines: number;
}

export interface Stats {
  /** `since` is when counting began (the oldest row), or null when there is nothing yet. */
  range: { from: number; to: number; days: number; since: number | null };
  filter: { post: string | null; own: boolean };
  totals: {
    /** Pages opened by people. */
    views: number;
    /** Arrivals from outside the site. */
    visits: number;
    /** Different people. An id lasts 30 days, so over a longer range one person can count twice. */
    visitors: number;
    /** Of those: seen on two or more different days. All ids start over on fixed 30-day boundaries, so this undercounts. */
    returning: number;
    /** Of those: opened more than one different page. */
    multi: number;
    postViews: number;
    /** Post views that began a reading (not a reload or a step back): what `finished`, `glances` and `depth` are counted over. */
    postReads: number;
    /** Readings that reached the end of the text, by reading on rather than jumping there. */
    finished: number;
    /** Readings that ended within 10 seconds. */
    glances: number;
    /** Average seconds on a post, of the views that stayed at all; and all seconds read, added up. */
    seconds: number;
    secondsTotal: number;
    depth: number;
    /** Fetches by crawlers, previews, feed readers and tools. */
    machines: number;
    /** Requests for pages that don't exist. */
    missing: number;
  };
  /** The same numbers for the range just before this one, of the same length. All zero unless counting had begun by the start of that range. */
  previous: { views: number; visits: number; visitors: number; postReads: number; finished: number };
  days: { day: string; views: number; visits: number; visitors: number; machines: number }[];
  posts: PostStats[];
  pages: { path: string; views: number; visitors: number; entries: number; seconds: number }[];
  /** Who fetched without being a person, by class, with the names inside each. */
  machines: { class: string; fetches: number; agents: { agent: string; fetches: number }[] }[];
  /** What the machines fetched: page, markdown, feed, llms. */
  kinds: { kind: string; fetches: number }[];
  /** How visits arrived: the link's tag, the referring site, or neither. */
  sources: { source: string; referrer: string; visits: number; visitors: number }[];
  devices: Share[];
  os: Share[];
  browsers: Share[];
  countries: Share[];
  languages: Share[];
  themes: Share[];
  widths: Share[];
  /** How long post views lasted, in fixed buckets. */
  durations: { label: string; views: number }[];
  /** Views in each hour of the week, UTC, starting Sunday 00:00: 168 numbers. */
  week: number[];
  events: { name: string; detail: string; count: number }[];
  /** Page to page, inside the site. */
  flows: { from: string; to: string; count: number }[];
  missing: { path: string; count: number; people: number }[];
  recent: {
    at: number;
    path: string;
    kind: string;
    class: string;
    agent: string | null;
    nav: string | null;
    source: string | null;
    referrer: string | null;
    device: string | null;
    os: string | null;
    browser: string | null;
    country: string | null;
    seconds: number;
    depth: number;
    own: number;
  }[];
  /** Only when one post is picked. */
  detail?: {
    /** Readings that got at least this far: 0%, 10%, … 100% of the text (11 numbers). The first is all the readings looked at. */
    reached: number[];
    /** Per heading, in the order first seen: views that spent time there, and their average seconds. */
    sections: { id: string; views: number; seconds: number }[];
  };
}
