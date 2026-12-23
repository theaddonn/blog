import type { APIRoute } from 'astro';
import { site } from '@/data/site';
import { href } from '@/lib/site';

const YEAR = 365 * 24 * 60 * 60 * 1000;

/** Where to report a hole in the site (RFC 9116). It has to say until when it holds: a year from the last build, and there is one every night. */
export const GET: APIRoute = (context) => {
  const at = (path: string) => new URL(href(path), context.site).href;
  return new Response(
    [`Contact: mailto:${site.email}`, `Expires: ${new Date(Date.now() + YEAR).toISOString()}`, 'Preferred-Languages: en', `Canonical: ${at('/.well-known/security.txt')}`, ''].join('\n'),
    { headers: { 'content-type': 'text/plain; charset=utf-8' } },
  );
};
