/**
 * Tells the site's own statistics (worker/stats.ts) what is read: that a page was opened and how it
 * was reached, then how long it was in use, how far down it was read, the time under each heading
 * of a post, and what was done on it. Nothing is stored in the browser for this and nothing here
 * identifies it; /privacy says what is kept, and has the switch that turns this off.
 */

/**
 * How long without a scroll, a key or the pointer before the page counts as left alone: a minute,
 * or on a post as long as the text on the screen takes to read slowly, up to five. A desktop screen
 * holds 300 to 400 words of a post, and reading those takes longer than a minute.
 */
const IDLE_AFTER = 60_000;
const IDLE_AT_MOST = 300_000;
const SLOW_WORDS_PER_MINUTE = 150;
/** Reports while the page is still open (seconds in use), so a tab that is never closed still counts. */
const REPORT_AT = [15, 60, 180, 600, 1800];
/** The server takes 60 reports for one view. The first few go out whenever there is news; after that at most one a minute. */
const FREE_REPORTS = 15;
const MAX_REPORTS = 55;
/** Link tags that say where a visit came from. Read once, then taken off the address. */
const TAGS = ['s', 'utm_source', 'ref'];

interface View {
  id: string;
  path: string;
  /** Settles when the server has the view, so what is added to it arrives after it. */
  known: Promise<unknown>;
  seconds: number;
  depth: number;
  /** The words of the post's text, counted when first needed. */
  words?: number;
  sections: Record<string, number>;
  events: [name: string, detail: string | null][];
  figures: Set<Element>;
  sent: string;
  sentAt: number;
  reports: number;
}

let view: View | undefined;
/** A page change is waiting to be counted (set at the start, and whenever the page is swapped). */
let arriving = true;
/** The page before this one, on this site. */
let before: string | undefined;
/** The page change under way is a step back or forward in the history. */
let stepping = false;
let active = 0;
let soon = 0;
let frame = 0;
/** Until when a jump inside the page (a link to a heading, to the comments) is under way. */
let jumping = 0;

/** Switched off for this browser: by the switch on /privacy, or by the browser's own "don't track me" signal. */
export function statsOff() {
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl) return true;
  try {
    return localStorage.getItem('no-stats') === '1';
  } catch {
    return false;
  }
}

function send(path: string, body: unknown, withCookie = false) {
  // keepalive lets it finish after the page is gone.
  return fetch(`/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
    credentials: withCookie ? 'same-origin' : 'omit',
  }).catch(() => {});
}

/** The text being read: a post's, or else the page's. */
const reading = () => document.querySelector<HTMLElement>('article .prose') ?? document.querySelector<HTMLElement>('main') ?? document.body;

/**
 * How far down the text the reading has got. The bottom of the screen counts when it is within a
 * screen and a half of what was reached before: scrolling on, however fast. A jump (the link to
 * the comments, a reload that comes back up at the end) doesn't make the post read, and what comes
 * after a jump only counts again once the reader is back where they had got to.
 */
function measure(current: View) {
  if (Date.now() < jumping) return;
  const box = reading().getBoundingClientRect();
  const height = Math.max(1, box.height);
  const bottom = Math.min(1, Math.max(0, (innerHeight - box.top) / height)) * 100;
  const screen = (innerHeight / height) * 100;
  if (bottom <= current.depth + screen * 1.5) current.depth = Math.max(current.depth, Math.round(bottom));
}

/**
 * The part of a post the middle of the screen is in: under one of its headings, `_intro` before
 * the first, and `_after` once the text has ended above it and its start has left the screen. From
 * there on it is the comments and what follows that are being read, not the last section. A short
 * note that fits on the screen whole is still being read, wherever its end is.
 */
function section() {
  const prose = document.querySelector<HTMLElement>('article .prose');
  if (!prose) return undefined;
  const middle = innerHeight * 0.5;
  const box = prose.getBoundingClientRect();
  if (box.bottom < middle && box.top < 0) return '_after';
  const headings = prose.querySelectorAll<HTMLElement>('h2[id]');
  if (headings.length === 0) return undefined;
  let current = '_intro';
  for (const heading of headings) if (heading.getBoundingClientRect().top <= middle) current = heading.id;
  return current;
}

/** How long this view may go without a sign of life before its clock stops: see IDLE_AFTER. */
function patience(current: View) {
  const prose = document.querySelector<HTMLElement>('article .prose');
  if (!prose) return IDLE_AFTER;
  current.words ??= prose.innerText.split(/\s+/).filter(Boolean).length;
  const box = prose.getBoundingClientRect();
  const shown = Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0)) / Math.max(1, box.height);
  return Math.min(IDLE_AT_MOST, Math.max(IDLE_AFTER, ((current.words * shown) / SLOW_WORDS_PER_MINUTE) * 60_000));
}

function begin() {
  if (!arriving) return;
  arriving = false;
  const path = location.pathname;
  // A link to another part of the same page is still the same view.
  if (view?.path === path) return;
  const first = before === undefined;
  const cameFrom = before;
  before = path;

  // The tag is read, then taken off: a link copied from the address bar later isn't tagged with how this visit arrived.
  const url = new URL(location.href);
  const tag = TAGS.map((key) => url.searchParams.get(key)).find(Boolean) ?? null;
  const tagged = [...url.searchParams.keys()].filter((key) => TAGS.includes(key) || key.startsWith('utm_'));
  if (tagged.length) {
    for (const key of tagged) url.searchParams.delete(key);
    history.replaceState(history.state, '', url);
  }

  // A page can ask not to be counted (the author's own pages).
  if (statsOff() || document.querySelector('[data-untracked]')) {
    view = undefined;
    return;
  }

  let nav = stepping ? 'back' : 'in';
  stepping = false;
  let referrer = '';
  let via = cameFrom;
  if (first) {
    let fromHere: URL | undefined;
    try {
      const from = new URL(document.referrer);
      if (from.host === location.host) fromHere = from;
    } catch {
      // No referrer, or not an address.
    }
    const how = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type;
    nav = how === 'reload' ? 'reload' : how === 'back_forward' ? 'back' : fromHere ? 'in' : 'new';
    referrer = fromHere ? '' : document.referrer;
    via = fromHere?.pathname;
  }

  const id = crypto.randomUUID();
  view = {
    id,
    path,
    known: send(
      'hit',
      {
        id,
        p: path,
        n: nav,
        r: referrer,
        v: via,
        s: tag,
        w: innerWidth,
        th: document.documentElement.dataset.theme,
        l: navigator.language.split('-')[0],
        c: matchMedia('(pointer: coarse)').matches ? 1 : 0,
        a: navigator.webdriver ? 1 : 0,
        m: document.querySelector('[data-missing]') ? 1 : 0,
      },
      // With the sign-in cookie, so the author's own reading can be told apart.
      true,
    ),
    seconds: 0,
    depth: 0,
    sections: {},
    events: [],
    figures: new Set(),
    sent: '',
    sentAt: 0,
    reports: 0,
  };
  active = Date.now();
  measure(view);
}

/** Sends what has changed since the last report. `last` is the page going away: that one always goes out. */
function report(last = false) {
  clearTimeout(soon);
  const current = view;
  if (!current || current.reports >= MAX_REPORTS) return;
  // A tab flicked to and fro all afternoon mustn't use up the reports before the reading is over.
  if (!last && current.reports >= FREE_REPORTS && current.seconds - current.sentAt < 60) return;
  // Switched off while the page was open: nothing more goes out.
  if (statsOff()) {
    view = undefined;
    return;
  }
  measure(current);
  const events = current.events.splice(0, 20);
  const state = `${current.seconds}|${current.depth}`;
  if (state === current.sent && events.length === 0) return;
  current.sent = state;
  current.sentAt = current.seconds;
  current.reports++;
  const body = { t: current.seconds, d: current.depth, sec: current.sections, ev: events };
  void current.known.then(() => send(`hit/${current.id}`, body));
}

/** Something done on the page: a share, a link followed out, a figure used. */
export function track(name: string, detail: string | null = null) {
  if (!view) return;
  view.events.push([name, detail]);
  clearTimeout(soon);
  soon = window.setTimeout(() => report(), 1500);
}

function tick() {
  if (!view || arriving || document.visibilityState !== 'visible') return;
  const still = Date.now() - active;
  if (still > IDLE_AFTER && still > patience(view)) return;
  view.seconds++;
  measure(view);
  const under = section();
  if (under) view.sections[under] = (view.sections[under] ?? 0) + 1;
  if (REPORT_AT.includes(view.seconds)) report();
}

function onClick(event: MouseEvent) {
  if (!view || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[href]');
  // A link to somewhere else on this page moves the screen there, perhaps smoothly: that isn't reading the way.
  if (link?.hash && link.host === location.host && link.pathname === location.pathname) jumping = Date.now() + 1500;
  if (link) {
    if (link.protocol === 'mailto:') track('mail');
    // Where it leads, without the query: the site and the page, as they are written in the post.
    else if (/^https?:$/.test(link.protocol) && link.host !== location.host) track('out', `${link.host.replace(/^www\./, '')}${link.pathname}`.replace(/\/$/, '').slice(0, 120));
    // A card to another post: the older or newer one, the write-up a note extends, its short version.
    else if (link.dataset.next) track('next', link.dataset.next);
    else if (link.matches('[data-toc-link], .contents-fold a')) track('toc', link.hash.slice(1, 80));
    else if (link.matches('.heading-anchor')) track('anchor', link.hash.slice(1, 80));
    else if (link.pathname.endsWith('/rss.xml')) track('rss');
  }
  if (event.target.closest('[data-theme-toggle]')) track('theme', document.documentElement.dataset.theme === 'dark' ? 'to light' : 'to dark');
  // A figure that was touched, once for each figure: which of a post's figures get used.
  const figure = event.target.closest<HTMLElement>('.prose .widget');
  if (figure && !view.figures.has(figure)) {
    view.figures.add(figure);
    const place = [...document.querySelectorAll('.prose .widget')].indexOf(figure) + 1;
    // The caption in plain characters, which is all the server takes.
    const caption = (figure.querySelector('figcaption')?.textContent ?? '').replace(/[^\p{L}\p{N} .,:;'’()\-–/+#%&]/gu, ' ').replace(/\s+/g, ' ').trim();
    track('figure', `${place} ${caption.slice(0, 80)}`.trim());
  }
}

function onCopy() {
  const node = getSelection()?.anchorNode;
  const from = node instanceof Element ? node : node?.parentElement;
  if (from?.closest('.prose')) track('copy', from.closest('pre, code') ? 'code' : 'text');
}

if (typeof document !== 'undefined') {
  const stir = () => (active = Date.now());
  for (const kind of ['scroll', 'pointerdown', 'pointermove', 'keydown', 'touchstart', 'wheel']) addEventListener(kind, stir, { passive: true, capture: true });
  // Depth is followed as the page scrolls, a frame at a time, so a quick flick is still one unbroken way down.
  addEventListener(
    'scroll',
    () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        if (view && !arriving) measure(view);
      });
    },
    { passive: true },
  );
  addEventListener('hashchange', () => (jumping = Date.now() + 1500));
  setInterval(tick, 1000);
  document.addEventListener('click', onClick, { capture: true });
  document.addEventListener('copy', onCopy);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') report();
    else stir();
  });
  addEventListener('pagehide', () => report(true));
  // Brought back whole from the browser's own store of pages (the back button): that is a view too.
  addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    view = undefined;
    arriving = true;
    stepping = true;
    begin();
  });
  document.addEventListener('astro:before-preparation', (event) => {
    stepping = (event as Event & { navigationType?: string }).navigationType === 'traverse';
  });
  // Moving to another page of the site: the old page's numbers go out while it is still there to measure.
  document.addEventListener('astro:before-swap', () => {
    report(true);
    arriving = true;
  });
  document.addEventListener('astro:page-load', begin);
  // The page may already be loaded by the time this runs.
  if (document.readyState === 'complete') begin();
}
