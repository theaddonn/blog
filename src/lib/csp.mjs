/**
 * Fills in `public/_headers` once the site is built: the policy there lets the page run the site's
 * own files and nothing else, and the few scripts that are written into the pages themselves are
 * named by their hash. Worked out from the built pages, so a script that changes is never forgotten
 * and one that isn't ours never runs.
 */
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const PLACE = '{inline-scripts}';
/** Cloudflare ignores a line in _headers that is longer. */
const LONGEST_LINE = 2000;

/** Attributes, with whatever is in their quotes; `>` too. */
const ATTRIBUTES = `(?:"[^"]*"|'[^']*'|[^"'>])*`;
/** A comment, a script or any other tag, each taken whole: the word `<script>` in a comment or a description isn't one. */
const PIECES = new RegExp(`<!--[\\s\\S]*?-->|<script\\b(${ATTRIBUTES})>([\\s\\S]*?)</script\\b|<[a-z]${ATTRIBUTES}>`, 'gi');

/** The scripts written into a page. Not JSON (what the page is, for search engines): a browser doesn't run it, so nothing has to allow it. */
export function inlineScripts(html) {
  return [...html.matchAll(PIECES)]
    .filter(([, attributes, code]) => code && !/\ssrc\s*=/i.test(attributes) && !/\stype\s*=\s*["']?application\/(ld\+)?json\b/i.test(attributes))
    .map(([, , code]) => code);
}

export const hashOf = (code) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`;

/** @returns {import('astro').AstroIntegration} */
export const contentPolicy = () => ({
  name: 'content-policy',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const pages = (await readdir(root, { recursive: true })).filter((file) => file.endsWith('.html'));
      const hashes = new Set();
      for (const page of pages) for (const code of inlineScripts(await readFile(`${root}/${page}`, 'utf8'))) hashes.add(hashOf(code));
      const file = `${root}/_headers`;
      const template = await readFile(file, 'utf8');
      // Better no build than a site whose own scripts are stopped, or one that goes out with no policy at all.
      if (!template.includes(PLACE)) throw new Error(`_headers: ${PLACE} is gone from it, so the policy would stop every script written into a page`);
      const headers = template.replaceAll(PLACE, [...hashes].sort().join(' '));
      const long = headers.split('\n').find((line) => line.length > LONGEST_LINE);
      if (long) throw new Error(`_headers: a line is ${long.length} characters, and Cloudflare leaves out any over ${LONGEST_LINE}. ${hashes.size} scripts are named in it: make some of them files. ${long.trim().slice(0, 60)}…`);
      await writeFile(file, headers);
      logger.info(`${hashes.size} inline scripts allowed by their hash`);
    },
  },
});
