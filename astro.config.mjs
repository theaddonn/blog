// @ts-check
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { contentPolicy } from './src/lib/csp.mjs';

// When each post last changed (`updated`, or else `date`, from its frontmatter), for the sitemap.
const WRITING = 'src/content/writing';
const changed = Object.fromEntries(
  readdirSync(WRITING).flatMap((name) => {
    const path = join(WRITING, name);
    const file = statSync(path).isDirectory() ? ['index.mdx', 'index.md'].map((index) => join(path, index)).find((index) => statSync(index, { throwIfNoEntry: false })) : path;
    if (!file || name.startsWith('_')) return [];
    const front = readFileSync(file, 'utf8').split(/^---$/m)[1] ?? '';
    // A draft is never published, so it doesn't count as a change.
    if (/^draft:\s*true/m.test(front)) return [];
    const date = (front.match(/^updated:\s*(\S+)/m) ?? front.match(/^date:\s*(\S+)/m))?.[1];
    return date ? [[name.replace(/\.mdx?$/, ''), new Date(date)]] : [];
  }),
);
const newest = new Date(Math.max(...Object.values(changed).map(Number)));

/** `client:wanted`, for the search menu. @returns {import('astro').AstroIntegration} */
const clientWanted = () => ({
  name: 'client-wanted',
  hooks: {
    'astro:config:setup': ({ addClientDirective }) => addClientDirective({ name: 'wanted', entrypoint: './src/lib/search/client-wanted.ts' }),
  },
});

export default defineConfig({
  // Hosted at theaddonn.dev on Cloudflare. Set these to host somewhere else, e.g. BASE_PATH=/blog for a GitHub Pages project site. See the README.
  site: process.env.SITE_URL ?? 'https://theaddonn.dev',
  base: process.env.BASE_PATH ?? '/',
  devToolbar: { enabled: false },
  integrations: [
    react(),
    clientWanted(),
    mdx(),
    sitemap({
      // The statistics page is the author's own; search engines have no use for it.
      filter: (page) => !new URL(page).pathname.startsWith('/stats'),
      // A post says when it last changed; the home page and the writing index change with the newest.
      serialize(item) {
        const path = new URL(item.url).pathname;
        const post = path.match(/\/writing\/([^/]+)\/$/)?.[1];
        const lastmod = post ? changed[post] : /^\/(writing\/)?$/.test(path) ? newest : undefined;
        return lastmod ? { ...item, lastmod: lastmod.toISOString() } : item;
      },
    }),
    contentPolicy(),
  ],
  vite: {
    plugins: [tailwindcss()],
    // Small files are written into what uses them, but not these. Fonts: the smallest are Cyrillic, which
    // hardly any page has, and would be sent to everyone with the stylesheet. Scripts: to wait for one that is
    // in the page, Astro's router loads an empty script from a data: address, which the content policy stops.
    build: { assetsInlineLimit: (file) => (/\.(woff2?|js)$/.test(file) ? false : undefined) },
    // Comments and sign-in are served by the Worker (`pnpm dev:api`); in dev, Astro passes /api on to it.
    server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  },
  // Images in posts are served at several widths, so a phone does not download a 5000px screenshot.
  image: { layout: 'constrained' },
  markdown: {
    shikiConfig: {
      themes: { light: 'github-light', dark: 'github-dark-dimmed' },
      // Emit both themes as CSS variables; global.css picks one for light or dark mode.
      defaultColor: false,
    },
  },
});
