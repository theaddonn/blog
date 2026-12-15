import type { APIRoute } from 'astro';

/**
 * Everything may be crawled, by search engines and by AI crawlers alike (the content signals say so
 * in the form Cloudflare and others read), except the comments API. Points at the sitemap.
 */
export const GET: APIRoute = ({ site }) =>
  new Response(
    ['User-agent: *', 'Content-Signal: search=yes, ai-input=yes, ai-train=yes', 'Allow: /', 'Disallow: /api/', '', `Sitemap: ${new URL('/sitemap-index.xml', site).href}`, ''].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
