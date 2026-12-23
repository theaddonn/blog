/**
 * Looks over the built site (dist/) for what no type-check sees, and fails if something is off:
 * links, headings, files and share cards that aren't there, pictures without a description or a
 * size, anything loaded from another site, code the content policy would stop, and pages that run
 * more than they should. `pnpm check`, after a build. Every pull request and every deploy runs it,
 * and what fails here isn't published: the site stays as it was.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { hashOf } from '../src/lib/csp.mjs';

const DIST = 'dist';
/**
 * Most that a page may run before anyone touches it, in gzipped kB. A post has votes and comments,
 * so it has React: 90 kB, and up to 17 more for its figures so far. Any other page is plain, about
 * 10 kB, and React alone would put it far over. What draws comments (75 kB) is fetched only where
 * there are some, so it isn't counted.
 */
const LIMITS = { post: 120, page: 20 };
/** Answered by the Worker, so not in dist/. */
const WORKER = /^\/api\//;
/** The kinds of <link> a browser fetches, or gets ready to. */
const FETCHED = /(^|\s)(stylesheet|preload|modulepreload|prefetch|preconnect|dns-prefetch|icon|apple-touch-icon|manifest)(\s|$)/i;
/** The kinds of <script> a browser runs, or takes orders from. Anything else is data, like JSON-LD. */
const RUNS = /^(|module|importmap|speculationrules|(text|application)\/(x-)?(java|ecma)script)$/i;

/** What is wrong, and the pages it is wrong on: a mistake in the header is one mistake. */
const problems = new Map();
const wrong = (page, what) => problems.set(what, (problems.get(what) ?? new Set()).add(page));

const ENTITIES = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };
const plain = (text) => text.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|quot|apos|lt|gt));/gi, (_, decimal, hex, name) => (name ? ENTITIES[name.toLowerCase()] : String.fromCodePoint(decimal ?? parseInt(hex, 16))));

/**
 * The tags of a page in order, read by the rules a browser goes by: attributes with any quotes or
 * none, a `>` inside quotes is text, and so is everything in a comment, a script or a style.
 */
function* tagsIn(html) {
  const start = /<!--(?:-?>|[\s\S]*?-->)|<(\/?[a-z][^\s/>]*)/gi;
  const attribute = /[\s/]*(?:(>)|([^\s/>][^\s/>=]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?)/y;
  for (let found; (found = start.exec(html)); ) {
    if (!found[1]) continue;
    const tag = { name: found[1].toLowerCase(), has: {}, text: '' };
    attribute.lastIndex = start.lastIndex;
    for (let part; (part = attribute.exec(html)) && !part[1]; ) tag.has[part[2].toLowerCase()] ??= plain(part[3] ?? part[4] ?? part[5] ?? '');
    start.lastIndex = attribute.lastIndex || html.length;
    if (/^(script|style|textarea|title)$/.test(tag.name)) {
      const end = new RegExp(`</${tag.name}|$`, 'gi');
      end.lastIndex = start.lastIndex;
      tag.text = html.slice(start.lastIndex, end.exec(html).index);
      start.lastIndex += tag.text.length;
    }
    yield tag;
  }
}

const entries = existsSync(DIST) ? readdirSync(DIST, { recursive: true, withFileTypes: true }) : [];
const files = new Set(entries.filter((entry) => entry.isFile()).map((entry) => relative(DIST, join(entry.parentPath, entry.name)).replaceAll('\\', '/')));

const read = (file) => (files.has(file) ? readFileSync(join(DIST, file), 'utf8') : '');
const pages = new Map([...files].filter((file) => file.endsWith('.html')).sort().map((file) => [file, [...tagsIn(read(file))]]));
/** What a link into a page can point at. */
const targets = new Map([...pages].map(([page, tags]) => [page, new Set(tags.flatMap(({ name, has }) => [has.id, name === 'a' && has.name]))]));
/** Where the site will be, path included (BASE_PATH, SITE_URL): the front page says so itself. */
const home = pages.get('index.html')?.find(({ has }) => has.rel === 'canonical')?.has.href;
if (!home) {
  console.log('There is no built site in dist/, or its front page has no <link rel="canonical"> to say where it will be. Run `pnpm build` first.');
  process.exit(1);
}
const HOME = new URL(home.replace(/\/*$/, '/'));

const decoded = (text) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};
/** An address as the browser would complete it on that page, or null if it can't. */
const complete = (address, page) => URL.parse(address, new URL(page.replace(/(^|\/)index\.html$/, '$1'), HOME));
/** The file an address is answered with, if it is one of this site's. */
function fileFor(url) {
  if (url?.host !== HOME.host || !`${url.pathname}/`.startsWith(HOME.pathname)) return undefined;
  const name = decoded(url.pathname.slice(HOME.pathname.length)).replace(/\/+$/, '');
  return [posix.join(name, 'index.html'), `${name}.html`, name].find((file) => files.has(file));
}
const missing = (url) => !url || (url.host === HOME.host && !WORKER.test(url.pathname) && !fileFor(url));

/** Something the page brings along: it has to be here, and from here. */
function loads(page, address) {
  const url = complete(address, page);
  if (missing(url)) wrong(page, `loads ${address}, which isn't there. Correct the address, or put the file in public/`);
  else if (/^https?:$/.test(url.protocol) && url.host !== HOME.host) wrong(page, `loads ${address} from another site. The content policy stops that, and it would tell that site who reads here: keep a copy in src/ or public/`);
}
/** The addresses in a piece of CSS. `url(#x)` is a part of the page itself. */
const inStyles = (css) => [...css.matchAll(/(?:url\(\s*|@import\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'()#][^\s"'()]*)\s*\))/gi)].map((match) => match[1] ?? match[2] ?? match[3]).filter((address) => !address.startsWith('#'));

const policy = read('_headers').match(/^\s+Content-Security-Policy:.*?script-src ([^;\n]*)/m)?.[1];
if (!policy) wrong('_headers', 'has no content policy that says which scripts may run. It is in public/_headers, and src/lib/csp.mjs fills it in');

// What a script brings along: everything it imports before it runs. `import()` is left out, as that is fetched when it is needed.
const scripts = new Map();
function weigh(file, seen) {
  if (seen.has(file) || !files.has(file)) return;
  if (!scripts.has(file)) {
    const code = read(file);
    scripts.set(file, { size: gzipSync(code).length / 1024, imports: [...code.matchAll(/(?:\bfrom|\bimport)\s*["'](\.{1,2}\/[^"']+\.js)["']/g)].map((match) => posix.join(posix.dirname(file), match[1])) });
  }
  seen.set(file, scripts.get(file).size);
  for (const next of scripts.get(file).imports) weigh(next, seen);
}

const report = [];
for (const [page, tags] of pages) {
  const starts = [];
  /** How many <div>s deep into the text of a post: 0 is outside it. */
  let prose = 0;
  for (const { name, has, text } of tags) {
    if (prose || /(^|\s)prose(\s|$)/.test(has.class)) prose += { div: 1, '/div': -1 }[name] ?? 0;

    if ((name === 'a' || name === 'area') && has.href !== undefined) {
      const url = complete(has.href, page);
      const there = targets.get(fileFor(url));
      const hash = decoded(url?.hash.slice(1).replace(/:~:.*/, '') ?? '');
      if (missing(url)) wrong(page, `links to ${has.href}, which isn't there. Correct the address, or publish what it points at: a draft isn't in the build`);
      else if (url.protocol === 'javascript:') wrong(page, `links to ${has.href}. The content policy stops code in an address: use a <button> and a <script>`);
      else if (hash && hash !== 'top' && there && !there.has(hash)) wrong(page, `links to ${has.href}, but nothing there is called "${hash}". A heading's address follows its words: copy it from the contents list`);
    }

    if (name === 'img') {
      const picture = `a picture (${has.src})`;
      if (has.alt === undefined) wrong(page, `${picture} has no alt. Say what it shows, or alt="" if the words beside it do`);
      else if (prose && !has.alt.trim() && has['aria-hidden'] !== 'true') wrong(page, `${picture} in the text has no description. Say what it shows: ![here](picture.png), or aria-hidden="true" if it only decorates`);
      if (!has.width || !has.height) wrong(page, `${picture} has no width and height, so the text jumps when it comes. Give it both, or let Astro do it: ![what it shows](./picture.png)`);
    }

    for (const key of ['src', 'poster', 'component-url', 'renderer-url']) if (has[key]) loads(page, has[key]);
    for (const [, address] of (has.srcset ?? '').matchAll(/([^\s,]\S*)(?:\s+[^\s,]+)?\s*(?:,|$)/g)) loads(page, address);
    for (const address of inStyles(name === 'style' ? text : (has.style ?? ''))) loads(page, address);
    if (name === 'link' && has.href) {
      if (FETCHED.test(has.rel)) loads(page, has.href);
      else if (missing(complete(has.href, page))) wrong(page, `names ${has.href} in its head (${has.rel}), which isn't there. src/layouts/Base.astro writes the head`);
    }
    // The statistics page has no card: nobody but the author can open it.
    if (/^(og:image|twitter:image)$/.test(has.property ?? has.name) && page !== 'stats/index.html' && missing(complete(has.content, page))) wrong(page, `has no share card: ${has.content} isn't there. Every page is listed in src/lib/og/cards.ts`);

    const runs = name === 'script' && RUNS.test(has.type ?? '');
    if (runs && has.src) starts.push(has.src);
    else if (runs && text.trim() && policy && !policy.includes(hashOf(text))) wrong(page, `the content policy would stop a script written into the page: ${text.trim().slice(0, 60)}… Build again; if it stays, src/lib/csp.mjs missed it`);
    for (const key in has) if (/^on[a-z]+$/.test(key)) wrong(page, `the content policy would stop ${key}="${has[key].slice(0, 60)}" on a <${name}>. Use addEventListener in a <script>`);

    // The search menu waits until it is wanted; every other island comes with the page or as it is scrolled to.
    if (name === 'astro-island' && has.client !== 'wanted') starts.push(has['component-url'], has['renderer-url']);
  }

  const seen = new Map();
  for (const start of starts) weigh(fileFor(complete(start, page)), seen);
  const weight = [...seen.values()].reduce((sum, size) => sum + size, 0);
  const limit = /^(writing\/.+|stats)\/index\.html$/.test(page) ? LIMITS.post : LIMITS.page;
  report.push(`${weight.toFixed(1).padStart(6)} kB of ${String(limit).padStart(3)}  ${page}`);
  if (weight > limit) {
    const heaviest = [...seen].sort(([, a], [, b]) => b - a).slice(0, 5).map(([file, size]) => `${posix.basename(file).split('.')[0]} ${size.toFixed(1)}`);
    wrong(page, `runs ${weight.toFixed(1)} kB of scripts before anyone touches it, and ${limit} is the most it should. The heaviest ("client" is React): ${heaviest.join(', ')}. Fetch what can wait with import(), or if it is worth its weight, raise LIMITS in scripts/check-site.mjs`);
  }
}
for (const file of files) if (file.endsWith('.css')) for (const address of inStyles(read(file))) loads(file, address);

console.log(`scripts, gzipped\n${report.join('\n')}\n`);
if (problems.size) {
  // On GitHub each one is also shown at the top of the run, so nobody has to look for it in the log.
  const say = (line) => console.log(process.env.GITHUB_ACTIONS ? `::error::${line.replaceAll('%', '%25')}` : `  ${line}`);
  console.log(`${problems.size} problem${problems.size === 1 ? '' : 's'}, so this build shouldn't be published`);
  for (const [what, [first, ...others]] of problems) say(`${first}${others.length ? ` and ${others.length} more` : ''}: ${what}`.replace(/\s+/g, ' '));
  process.exit(1);
}
console.log(`${pages.size} pages looked over, nothing wrong`);
