/**
 * Commenters' pictures, passed on. They live at GitHub and Discord, and a page that points there
 * hands both of them the address of everyone who reads the comments; a Discord picture's address
 * also has its owner's account number in it. So the page asks here, by our own id for the person,
 * and the picture is fetched on the way and kept at the edge. /privacy tells readers so.
 */

import { HttpError, json } from './http';

const GITHUB = 'avatars.githubusercontent.com';
/** The only places a picture is fetched from, whatever is stored. */
const HOSTS = new Set([GITHUB, 'cdn.discordapp.com']);
const KEEP_SECONDS = 7 * 24 * 60 * 60;
/** One that didn't come is left alone for a while, not asked for again by every reader. */
const MISSING_SECONDS = 10 * 60;
/** A 64px picture is a few kB. */
const MAX_BYTES = 256 * 1024;
const MAX_WAIT = 5000;

/** A short mark of the picture's real address: only someone's current picture has an address here. */
function mark(text: string) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
  return (value >>> 0).toString(36);
}

const pathOf = (userId: string, v: string) => `/api/avatar/${encodeURIComponent(userId)}?v=${encodeURIComponent(v)}`;

/** What the page is told: where to ask for this person's picture, or null if they have none. */
export const avatarPath = (userId: string, avatar: string | null) => (avatar ? pathOf(userId, mark(avatar)) : null);

/** The picture at an address, or nothing: it isn't there, isn't a picture, is too big or takes too long. */
async function fetchPicture(address: string) {
  try {
    const from = new URL(address);
    if (from.protocol !== 'https:' || !HOSTS.has(from.host)) return;
    // Nothing of the reader's goes along: no cookie, no browser, no address. Cloudflare adds the name of
    // this site and of the data centre, and puts an address of its own in CF-Connecting-IP for a site
    // that is on Cloudflare, as Discord is. What others get there it leaves to the Worker, so GitHub is
    // told the same one. (Not Discord: Cloudflare may turn away a request that brings that header.)
    const headers = new Headers({ accept: 'image/webp,image/png,image/jpeg,image/gif' });
    if (from.host === GITHUB) headers.set('cf-connecting-ip', '2a06:98c0:3600::103');
    const answer = await fetch(from, { headers, redirect: 'manual', signal: AbortSignal.timeout(MAX_WAIT) });
    const type = answer.headers.get('content-type')?.split(';')[0]?.trim() ?? '';
    // A picture and nothing else: an SVG could carry a script, and this is served from the site's own address.
    if (!answer.ok || !answer.body || !/^image\/(png|jpeg|gif|webp)$/.test(type)) return;
    // Measured as it comes in, so one without an end is dropped at the limit.
    const parts: Uint8Array[] = [];
    let size = 0;
    for await (const part of answer.body) {
      size += part.byteLength;
      if (size > MAX_BYTES) return;
      parts.push(part);
    }
    return new Blob(parts, { type });
  } catch {
    return;
  }
}

export async function avatar(request: Request, env: Env, ctx: ExecutionContext, userId: string): Promise<Response> {
  const { origin, searchParams } = new URL(request.url);
  const asked = searchParams.get('v') ?? '';
  // Kept under what names the picture and nothing else, so neither `&n=1`, `&n=2`… nor another way
  // of writing the same id fetches it again.
  const key = origin + pathOf(userId, asked);
  const cache = caches.default;
  const had = await cache.match(key);
  // A cached answer can't be added to, and the router adds to every one.
  if (had) return new Response(had.body, had);

  const row = await env.DB.prepare("SELECT avatar FROM users WHERE id = ? AND role != 'banned'").bind(userId).first<{ avatar: string | null }>();
  // The same answer whether there is no such person, they have no picture or it is another one now.
  if (!row?.avatar || asked !== mark(row.avatar)) throw new HttpError(404, 'No picture.');

  const picture = await fetchPicture(row.avatar);
  const response = picture
    ? new Response(picture, { headers: { 'content-type': picture.type, 'cache-control': `public, max-age=${KEEP_SECONDS}`, 'content-security-policy': "default-src 'none'" } })
    : json({ error: 'No picture.' }, { status: 404, headers: { 'cache-control': `public, max-age=${MISSING_SECONDS}` } });
  ctx.waitUntil(cache.put(key, response.clone()));
  return response;
}
