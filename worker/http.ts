/** Small helpers for requests, responses, cookies and hashing. */

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (data: unknown, init?: ResponseInit) => Response.json(data, init);

export async function readJson<T>(request: Request): Promise<T> {
  if (!request.headers.get('content-type')?.startsWith('application/json')) throw new HttpError(415, 'Expected JSON.');
  try {
    return (await request.json()) as T;
  } catch {
    throw new HttpError(400, 'That JSON is broken.');
  }
}

export function getCookie(request: Request, name: string): string | undefined {
  for (const part of request.headers.get('cookie')?.split(';') ?? []) {
    const [key, ...value] = part.trim().split('=');
    if (key === name) return safeDecode(value.join('='));
  }
}

/** decodeURIComponent that gives up quietly on broken escapes instead of throwing. */
export function safeDecode(text: string) {
  try {
    return decodeURIComponent(text);
  } catch {
    return undefined;
  }
}

/** A cookie only the server can read, sent back on top-level navigations from other sites (for OAuth). */
export function cookie(name: string, value: string, maxAgeSeconds: number) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function randomToken(bytes = 32) {
  return base64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

function base64url(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

const hex = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, '0')).join('');

export async function sha256(text: string) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
}

export async function hmac(secret: string, text: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(text)));
}

/**
 * Who's asking, for rate limits and anonymous votes. An IPv6 address counts by its /64, as one
 * machine usually has a whole /64 to pick addresses from.
 */
export function clientIp(request: Request) {
  const ip = request.headers.get('cf-connecting-ip') ?? '127.0.0.1';
  if (!ip.includes(':')) return ip;
  // Expand "::" into the zero groups it stands for, then keep the first four groups.
  const [head, tail] = ip.split('::').map((part) => (part ? part.split(':') : []));
  const groups = tail ? [...head, ...Array(8 - head.length - tail.length).fill('0'), ...tail] : head;
  return `${groups.slice(0, 4).join(':')}::/64`;
}

/**
 * A path on this site to go back to, never somewhere else: only plain path characters, so no
 * `//host`, no backslashes, no tabs or newlines (which browsers drop, turning `/\t/x` into `//x`).
 */
export function safeReturn(path: string | null | undefined) {
  return path && /^\/(?![/\\])[A-Za-z0-9/_.~#-]*$/.test(path) ? path : '/';
}
