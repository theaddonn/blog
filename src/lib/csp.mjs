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

/** The scripts in a page that a browser would run and that have no address: not data, like JSON-LD. */
export function inlineScripts(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes]) => !/\ssrc\s*=/i.test(attributes) && !/\stype\s*=\s*["']?(?!module|text\/javascript)[\w/+.-]+/i.test(attributes))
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
      const headers = (await readFile(file, 'utf8')).replaceAll(PLACE, [...hashes].sort().join(' '));
      const long = headers.split('\n').find((line) => line.length > LONGEST_LINE);
      if (long) throw new Error(`_headers: a line is ${long.length} characters and Cloudflare stops at ${LONGEST_LINE}: ${long.slice(0, 80)}…`);
      await writeFile(file, headers);
      logger.info(`${hashes.size} inline scripts allowed by their hash`);
    },
  },
});
