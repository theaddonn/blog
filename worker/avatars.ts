/**
 * Commenters' pictures, passed on. They live at GitHub and Discord, and a page that points there
 * hands both of them the address of everyone who reads the comments; a Discord picture's address
 * also has its owner's account number in it. So the page asks here, by our own id for the person,
 * and the picture is fetched on the way and kept at the edge.
 */

import { HttpError } from './http';

/** The only places a picture is fetched from, whatever is stored. */
const HOSTS = new Set(['avatars.githubusercontent.com', 'cdn.discordapp.com']);
const KEEP_SECONDS = 7 * 24 * 60 * 60;
/** A 64px picture is a few kB. */
const MAX_BYTES = 256 * 1024;

/** A short mark of the picture's real address: a new picture is a new address here, so no old one is kept. */
function mark(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return (value >>> 0).toString(36);
}

/** What the page is told: where to ask for this person's picture, or null if they have none. */
export const avatarPath = (userId: string, avatar: string | null) => (avatar ? `/api/avatar/${encodeURIComponent(userId)}?v=${mark(avatar)}` : null);

export async function avatar(request: Request, env: Env, ctx: ExecutionContext, userId: string): Promise<Response> {
  const { origin, pathname, searchParams } = new URL(request.url);
  const asked = searchParams.get('v') ?? '';
  // Kept under what names the picture and nothing else, so `&n=1`, `&n=2`… don't each fetch it again.
  const key = new Request(`${origin}${pathname}?v=${encodeURIComponent(asked)}`);
  const cache = caches.default;
  const had = await cache.match(key);
  // A cached answer can't be added to, and the router adds to every one.
  if (had) return new Response(had.body, had);

  const row = await env.DB.prepare('SELECT avatar FROM users WHERE id = ?').bind(userId).first<{ avatar: string | null }>();
  // Only its current picture has an address, so made-up ones aren't fetched and kept again and again.
  if (!row?.avatar || asked !== mark(row.avatar)) throw new HttpError(404, 'No picture.');
  const from = new URL(row.avatar);
  if (from.protocol !== 'https:' || !HOSTS.has(from.host)) throw new HttpError(404, 'No picture.');

  // Nothing of the reader's goes along: no cookie, no address, no browser.
  const answer = await fetch(from, { headers: { accept: 'image/webp,image/png,image/jpeg,image/gif' }, redirect: 'manual' }).catch(() => undefined);
  const type = answer?.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
  // A picture and nothing else: an SVG could carry a script, and this is served from the site's own address.
  if (!answer?.ok || !/^image\/(png|jpeg|gif|webp|avif)$/.test(type)) throw new HttpError(404, 'No picture.');
  const picture = await answer.arrayBuffer();
  if (picture.byteLength > MAX_BYTES) throw new HttpError(404, 'No picture.');

  const response = new Response(picture, { headers: { 'content-type': type, 'cache-control': `public, max-age=${KEEP_SECONDS}`, 'content-security-policy': "default-src 'none'" } });
  ctx.waitUntil(cache.put(key, response.clone()));
  return response;
}
