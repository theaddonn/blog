// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Hosted at theaddonn.dev on Cloudflare. Set these to host somewhere else, e.g. BASE_PATH=/blog for a GitHub Pages project site. See the README.
  site: process.env.SITE_URL ?? 'https://theaddonn.dev',
  base: process.env.BASE_PATH ?? '/',
  devToolbar: { enabled: false },
  integrations: [react(), mdx(), sitemap()],
  vite: {
    plugins: [tailwindcss()],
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
