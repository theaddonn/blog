/**
 * Looks over the built site (dist/) for what no type-check sees, and fails if something is off:
 * links and headings that go nowhere, pictures without a description or a size, anything loaded from
 * another site, a script the content policy would stop, and pages that have grown heavier than they
 * should. `pnpm check`, after a build; CI runs it before anything is deployed.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { gzipSync } from 'node:zlib';
import { hashOf, inlineScripts } from '../src/lib/csp.mjs';

const DIST = 'dist';
const BASE = (process.env.BASE_PATH ?? '/').replace(/\/$/, '');
/** Most that a page may run before anyone touches it, in gzipped kB. A post has votes and comments, so it has React. */
const LIMITS = { post: 120, page: 20 };
/** Served by the Worker or only there for the author: not in dist/. */
const ELSEWHERE = /^\/(api|stats)(\/|$)/;

const problems = [];
const wrong = (page, what) => problems.push(`${page}: ${what}`);
const pages = readdirSync(DIST, { recursive: true }).filter((file) => file.endsWith('.html')).map((file) => file.replaceAll('\\', '/'));
const html = new Map(pages.map((page) => [page, readFileSync(join(DIST, page), 'utf8')]));
const ids = new Map([...html].map(([page, text]) => [page, new Set([...text.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]))]));
const plain = (text) => text.replaceAll('&amp;', '&').replaceAll('&#38;', '&');
const attribute = (tag, name) => plain(tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1] ?? '');

/** The file an address on this site is answered with. */
function fileFor(path) {
  const inside = decodeURIComponent(path).slice(BASE.length) || '/';
  return [inside, `${inside}/index.html`, `${inside}.html`].map((name) => posix.normalize(`/${name}`).slice(1)).find((name) => name && existsSync(join(DIST, name)) && statSync(join(DIST, name)).isFile());
}

// What a script brings along: everything it imports before it runs. `import()` is left out, as that is fetched when it is needed.
const sizes = new Map();
const imports = new Map();
function weigh(file, seen) {
  if (seen.has(file) || !existsSync(join(DIST, file))) return 0;
  seen.add(file);
  if (!sizes.has(file)) {
    const code = readFileSync(join(DIST, file), 'utf8');
    sizes.set(file, gzipSync(code).length);
    imports.set(file, [...code.matchAll(/(?:\bfrom|\bimport)\s*["'](\.{1,2}\/[^"']+\.js)["']/g)].map((match) => posix.join(dirname(file), match[1])));
  }
  return sizes.get(file) + imports.get(file).reduce((sum, next) => sum + weigh(next, seen), 0);
}

const policy = readFileSync(join(DIST, '_headers'), 'utf8');
const report = [];

for (const [page, text] of html) {
  // The code examples in a post are text, not markup: their tags are escaped, so what is left here is real.
  for (const [tag] of text.matchAll(/<a\s[^>]*>/g)) {
    const to = attribute(tag, 'href');
    if (!to || /^(mailto:|https?:|\/\/)/.test(to)) continue;
    const [path, hash] = to.split('#');
    if (ELSEWHERE.test(path.slice(BASE.length))) continue;
    const file = path ? fileFor(path.split('?')[0]) : page;
    if (!file) wrong(page, `links to ${to}, which isn't there`);
    else if (hash && file.endsWith('.html') && !ids.get(file)?.has(decodeURIComponent(hash))) wrong(page, `links to ${to}, but there is no "${hash}" on it`);
  }
  for (const [tag] of text.matchAll(/<img\s[^>]*>/g)) {
    if (!/\salt(=|\s|>)/.test(tag)) wrong(page, `a picture has no alt: ${attribute(tag, 'src')}`);
    if (!/\swidth=/.test(tag) || !/\sheight=/.test(tag)) wrong(page, `a picture has no size, so the page jumps when it comes: ${attribute(tag, 'src')}`);
  }
  for (const [tag] of text.matchAll(/<(?:img|script|iframe|video|source|audio|link(?=[^>]*rel="(?:stylesheet|preload|modulepreload|icon|manifest)"))\s[^>]*>/g)) {
    const from = attribute(tag, 'src') || attribute(tag, 'href');
    if (/^(https?:)?\/\//.test(from)) wrong(page, `loads ${from} from another site`);
    else if (from.startsWith('/') && !fileFor(from.split('?')[0])) wrong(page, `loads ${from}, which isn't there`);
  }
  for (const code of inlineScripts(text)) if (!policy.includes(hashOf(code))) wrong(page, `the content policy would stop a script in the page: ${code.trim().slice(0, 60)}…`);

  const seen = new Set();
  const starts = [...text.matchAll(/<script\s[^>]*type="module"[^>]*src="([^"]+)"/g)].map((match) => match[1]);
  // The search menu waits until it is wanted; every other island comes with the page or as it is scrolled to.
  for (const [island] of text.matchAll(/<astro-island\s[^>]*>/g)) if (!/client="wanted"/.test(island)) starts.push(attribute(island, 'component-url'), attribute(island, 'renderer-url'));
  const weight = starts.filter(Boolean).reduce((sum, start) => sum + weigh(start.slice(BASE.length + 1), seen), 0) / 1024;
  const limit = /^writing\/.+\/index\.html$/.test(page) || page.startsWith('stats') ? LIMITS.post : LIMITS.page;
  report.push(`${weight.toFixed(1).padStart(6)} kB of ${String(limit).padStart(3)}  ${page}`);
  if (weight > limit) wrong(page, `runs ${weight.toFixed(1)} kB of scripts, and ${limit} is the most it should`);
}

console.log(`scripts, gzipped\n${report.join('\n')}\n`);
if (problems.length) {
  console.error(`${problems.length} problem${problems.length === 1 ? '' : 's'}\n${problems.map((problem) => `  ${problem}`).join('\n')}`);
  process.exit(1);
}
console.log(`${pages.length} pages looked over, nothing wrong`);
