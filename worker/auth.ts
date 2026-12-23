/**
 * Signing in with GitHub or Discord (OAuth, in a popup). The result is a session cookie pointing at
 * a row in `sessions`.
 */

import { Discord, GitHub } from 'arctic';
import { avatarPath } from './avatars';
import { cookie, getCookie, HttpError, json, randomToken, safeReturn, sha256 } from './http';

export type Role = 'user' | 'trusted' | 'admin' | 'banned';

export interface User {
  id: string;
  name: string;
  avatar: string | null;
  github_login: string | null;
  role: Role;
}

const SESSION_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;
/** Accounts younger than this have their comments approved by hand until one has been approved. */
const TRUSTED_ACCOUNT_AGE = 30 * DAY;

// ------------------------------------------------------------------ sessions

export async function currentUser(request: Request, env: Env): Promise<User | null> {
  const token = getCookie(request, 'sid');
  if (!token) return null;
  return env.DB.prepare(
    `SELECT u.id, u.name, u.avatar, u.github_login, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ? AND s.expires_at > ?`,
  )
    .bind(await sha256(token), Date.now())
    .first<User>();
}

async function startSession(env: Env, userId: string) {
  const token = randomToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), userId, Date.now() + SESSION_DAYS * DAY),
  ]);
  return cookie('sid', token, SESSION_DAYS * 24 * 60 * 60);
}

export async function signOut(request: Request, env: Env) {
  const token = getCookie(request, 'sid');
  if (token) await env.DB.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha256(token)).run();
  return json({ ok: true }, { headers: { 'set-cookie': cookie('sid', '', 0) } });
}

/** What the page may know about the person signed in. */
export const publicUser = (user: User) => ({
  id: user.id,
  name: user.name,
  avatar: avatarPath(user.id, user.avatar),
  github: user.github_login,
  admin: user.role === 'admin',
  banned: user.role === 'banned',
  /** May vote on other people's comments: not a new account before one of its own has been approved (voteComment). */
  trusted: user.role === 'trusted' || user.role === 'admin',
});

// ------------------------------------------------------------- pending state

/** Keeps a value for one later request (the OAuth state), keyed by a cookie. */
async function remember(env: Env, data: unknown) {
  const id = randomToken(18);
  await env.DB.batch([
    env.DB.prepare('DELETE FROM pending WHERE expires_at < ?').bind(Date.now()),
    env.DB.prepare('INSERT INTO pending (id, data, expires_at) VALUES (?, ?, ?)').bind(id, JSON.stringify(data), Date.now() + 10 * 60 * 1000),
  ]);
  return id;
}

async function recall<T>(env: Env, id: string | undefined): Promise<T> {
  const row = id ? await env.DB.prepare('DELETE FROM pending WHERE id = ? RETURNING data, expires_at').bind(id).first<{ data: string; expires_at: number }>() : null;
  if (!row || row.expires_at < Date.now()) throw new HttpError(400, 'That took too long. Try again.');
  return JSON.parse(row.data) as T;
}

// ---------------------------------------------------------------------- OAuth

/** What we keep from a GitHub or Discord profile. */
interface Profile {
  /** The column that identifies them, and its value. */
  column: 'github_id' | 'discord_id';
  id: string;
  name: string;
  login: string | null;
  avatar: string | null;
  createdAt: number;
}

interface Provider {
  ready(env: Env): boolean;
  url(env: Env, state: string): URL;
  profile(env: Env, code: string): Promise<Profile>;
}

const callback = (env: Env, provider: string) => `${env.SITE_ORIGIN}/api/auth/${provider}/callback`;
const github = (env: Env) => new GitHub(env.GITHUB_CLIENT_ID, env.GITHUB_CLIENT_SECRET, callback(env, 'github'));
const discord = (env: Env) => new Discord(env.DISCORD_CLIENT_ID, env.DISCORD_CLIENT_SECRET, callback(env, 'discord'));

async function getJson<T>(url: string, token: string): Promise<T> {
  const response = await fetch(url, { headers: { authorization: `Bearer ${token}`, 'user-agent': 'theaddonn.dev comments', accept: 'application/json' } });
  if (!response.ok) throw new HttpError(502, "Couldn't reach the sign-in service. Try again?");
  return response.json() as Promise<T>;
}

export const providers: Record<'github' | 'discord', Provider> = {
  github: {
    ready: (env) => Boolean(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET),
    // No scopes: the public profile is all we read.
    url: (env, state) => github(env).createAuthorizationURL(state, []),
    async profile(env, code) {
      const tokens = await github(env).validateAuthorizationCode(code);
      const user = await getJson<{ id: number; login: string; avatar_url: string; created_at: string }>('https://api.github.com/user', tokens.accessToken());
      return {
        column: 'github_id',
        id: String(user.id),
        name: user.login,
        login: user.login,
        avatar: `${user.avatar_url}${user.avatar_url.includes('?') ? '&' : '?'}s=64`,
        createdAt: Date.parse(user.created_at),
      };
    },
  },
  discord: {
    ready: (env) => Boolean(env.DISCORD_CLIENT_ID && env.DISCORD_CLIENT_SECRET),
    url: (env, state) => discord(env).createAuthorizationURL(state, null, ['identify']),
    async profile(env, code) {
      const tokens = await discord(env).validateAuthorizationCode(code, null);
      const user = await getJson<{ id: string; username: string; avatar: string | null }>('https://discord.com/api/users/@me', tokens.accessToken());
      return {
        column: 'discord_id',
        id: user.id,
        // The unique username, not the display name, which anyone can set to anything.
        name: user.username,
        login: null,
        avatar: user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=64` : null,
        // Discord ids carry the time they were made.
        createdAt: Number((BigInt(user.id) >> 22n) + 1420070400000n),
      };
    },
  },
};

export async function oauthStart(provider: Provider, url: URL, env: Env) {
  if (!provider.ready(env)) return new Response("That sign-in isn't set up yet.", { status: 503 });
  const id = await remember(env, { back: safeReturn(url.searchParams.get('back')) });
  // The state is both the key to what we remembered and proof it was this browser that started.
  return new Response(null, { status: 302, headers: { location: provider.url(env, id).toString(), 'set-cookie': cookie('oauth', id, 600) } });
}

export async function oauthCallback(provider: Provider, request: Request, url: URL, env: Env) {
  const state = url.searchParams.get('state');
  const code = url.searchParams.get('code');
  // Cancelled on GitHub's or Discord's side: just go back.
  if (url.searchParams.get('error')) return closePage('/');
  if (!state || !code || state !== getCookie(request, 'oauth')) throw new HttpError(400, 'Sign-in got mixed up. Try again.');
  const { back } = await recall<{ back: string }>(env, state);
  const profile = await provider.profile(env, code).catch((error) => {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, 'Sign-in got mixed up. Try again.');
  });

  const isAdmin = profile.column === 'github_id' && profile.id === env.ADMIN_GITHUB_ID;
  const role: Role = isAdmin ? 'admin' : Date.now() - profile.createdAt > TRUSTED_ACCOUNT_AGE ? 'trusted' : 'user';
  const existing = await env.DB.prepare(`SELECT id, role FROM users WHERE ${profile.column} = ?`).bind(profile.id).first<{ id: string; role: Role }>();
  let userId: string;
  if (existing) {
    userId = existing.id;
    // Names and pictures follow the account. A role only ever goes up here; bans stay.
    const keep = existing.role === 'banned' || existing.role === 'admin' || role === 'user';
    await env.DB.prepare('UPDATE users SET name = ?, github_login = ?, avatar = ?, role = ? WHERE id = ?')
      .bind(profile.name, profile.login, profile.avatar, keep ? existing.role : role, userId)
      .run();
  } else {
    userId = crypto.randomUUID();
    await env.DB.prepare(`INSERT INTO users (id, name, avatar, ${profile.column}, github_login, role, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .bind(userId, profile.name, profile.avatar, profile.id, profile.login, role, Date.now())
      .run();
  }

  const page = closePage(back);
  page.headers.append('set-cookie', await startSession(env, userId));
  page.headers.append('set-cookie', cookie('oauth', '', 0));
  return page;
}

/**
 * The last page of the popup: tells the page that opened it (over a BroadcastChannel, which still
 * works after GitHub's or Discord's pages cut `window.opener`) and closes. Opened without a popup,
 * it goes back to `back`, which safeReturn has already limited to a plain path on this site. It's
 * escaped anyway, and a CSP lets only this one script run.
 */
function closePage(back: string) {
  const nonce = randomToken(16);
  const target = JSON.stringify(back).replace(/[<>&\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);
  const html = `<!doctype html><meta charset="utf-8"><title>Signed in</title><meta name="color-scheme" content="light dark">
<p style="font:16px system-ui;margin:2rem">Signed in. You can close this window.</p>
<script nonce="${nonce}">
  new BroadcastChannel('auth').postMessage('signed-in');
  window.close();
  setTimeout(() => location.replace(${target}), 300);
</script>`;
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      'x-content-type-options': 'nosniff',
    },
  });
}
