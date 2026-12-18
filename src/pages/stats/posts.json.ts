import type { APIRoute } from 'astro';
import { postInfos } from '@/lib/stats/posts';

/**
 * The posts as the statistics know them, for the Worker (worker/stats.ts): it reads this file from
 * the build to put a post's sections in order and to know how long a post takes to read. Like the
 * rest of /stats, it is only ever sent to the site's author.
 */
export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await postInfos()), { headers: { 'content-type': 'application/json' } });
