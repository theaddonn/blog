/** What GET /api/stats answers with (worker/stats.ts), and the dashboard draws (src/components/react/stats/). */

/** A post as the statistics know it, from the build (src/lib/stats/posts.ts). */
export interface PostInfo {
  id: string;
  title: string;
  /** 2026-12-12 */
  date: string;
  /** How long it takes to read: in whole minutes as written on the post, and in seconds. */
  minutes: number;
  seconds: number;
  /** The post's h2 headings in order, to name the sections readers spent time in. */
  headings: { slug: string; text: string }[];
}

/** A row of a breakdown: how many page views, by how many different people. */
export interface Share {
  label: string;
  views: number;
  visitors: number;
}

/**
 * A state or province pages were opened from. `region` is its ISO 3166-2 code without the country
 * ("SN" of DE-SN) and `name` its name in English, where one is known.
 */
export interface RegionShare {
  country: string;
  region: string;
  name: string | null;
  views: number;
  visitors: number;
}

/**
 * The likes of one post, and the accounts behind them. Thumbs up only: who voted a post down is not
 * listed anywhere.
 */
export interface PostLikes {
  post: string;
  /** All its likes, since counting began (not only this range). */
  likes: number;
  /** Of those: made without an account, or by one since removed. They have no name. */
  unnamed: number;
  /**
   * Newest first. `name` is the account's username on GitHub or Discord, `day` the UTC day the vote
   * was first made (never the time, so a like can't be matched to a view), `own` the author's own.
   */
  people: { name: string; via: 'github' | 'discord'; day: string; own: boolean }[];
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
  /**
   * The middle reading's seconds on the page (half stayed longer, half shorter), and the mean of the
   * same readings. A few long stays pull the mean up, not the median. `seconds` above is another
   * count: over every view that stayed at all, reloads included.
   */
  median: number;
  mean: number;
  /**
   * Readings that reached the end and spent at least half the post's reading time in its text: read,
   * rather than scrolled through. Null when the post's length isn't known (it is no longer on the site).
   */
  through: number | null;
  /** Times someone went from this post to another page of the site, from any view of it. */
  onward: number;
  /** Views on a phone. */
  phone: number;
  /** From the build: the title, the day it was published, and its reading time in seconds. Null for a post no longer on the site. */
  title: string | null;
  published: string | null;
  toRead: number | null;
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

/** How one group's readings of posts went (a device, a way of arriving). */
export interface Reading {
  label: string;
  /** Post views that began a reading. */
  reads: number;
  /** The middle reading's seconds on the page, and the mean of the same readings. */
  median: number;
  mean: number;
  /** Reached the end of the text. */
  finished: number;
  /**
   * Reached the end and spent at least half the post's reading time in its text, out of `sized`:
   * the readings of posts whose length is known (all of them, unless a post has left the site).
   * Null when that is none of them.
   */
  through: number | null;
  sized: number;
  /** Ended within 10 seconds. */
  glances: number;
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
    /**
     * Of those: opened more than one different page. With one post picked, both this and `returning`
     * look at the whole site: its visitors who were seen on another day, and who opened another page too.
     */
    multi: number;
    postViews: number;
    /** Post views that began a reading (not a reload or a step back): what `finished`, `glances` and `depth` are counted over. */
    postReads: number;
    /** Readings that reached the end of the text, by reading on rather than jumping there. */
    finished: number;
    /** Readings that ended within 10 seconds. */
    glances: number;
    /**
     * The middle reading's seconds on a post, and the mean of the same readings; and the readings
     * that reached the end having spent at least half the post's reading time in its text, out of
     * `sized` (readings of posts whose length is known).
     */
    median: number;
    mean: number;
    through: number | null;
    sized: number;
    /** Average seconds on a post, of the views that stayed at all; and all seconds read, added up. */
    seconds: number;
    secondsTotal: number;
    depth: number;
    /** Fetches by crawlers, previews, feed readers and tools. */
    machines: number;
    /** Requests for pages that don't exist. */
    missing: number;
    /** Views with a known region, which the regions' shares are of. None from before 2026-12-20. */
    placed: number;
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
  /** Only the views that have a region: see `totals.placed`. */
  regions: RegionShare[];
  languages: Share[];
  themes: Share[];
  widths: Share[];
  /** How long post views lasted, in fixed buckets. */
  durations: { label: string; views: number }[];
  /** Views in each hour of the week, UTC, starting Sunday 00:00: 168 numbers. */
  week: number[];
  /** How readings of posts went, by device, and by how the visit arrived (for readings that were the visit's first page). */
  reading: { devices: Reading[]; sources: (Reading & { source: string; referrer: string })[] };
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
    /** The state or province, without its country: "SN". */
    region: string | null;
    seconds: number;
    depth: number;
    own: number;
  }[];
  /**
   * Who liked a post, by account name, most liked post first; with one post picked, that post alone.
   * Only sent to the author's signed-in session: a program reading with the token never gets it.
   */
  likes?: PostLikes[];
  /** Only when one post is picked. */
  detail?: {
    /** Readings that got at least this far: 0%, 10%, … 100% of the text (11 numbers). The first is all the readings looked at. */
    reached: number[];
    /**
     * Per section, in the post's order: views that spent time there, and their average seconds.
     * `_intro` is the text before the first heading and `_after` what follows the text (the
     * comments). `title` is null, and the row comes last, for an id the post no longer has.
     */
    sections: { id: string; title: string | null; views: number; seconds: number }[];
    /** Where people went from this post, inside the site, from any view of it. */
    next: { path: string; count: number }[];
  };
}
