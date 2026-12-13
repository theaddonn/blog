/**
 * Numbers fetched at build time (stars, downloads). Each one has a hand-kept fallback in `src/data/`, used in
 * dev so the dev server never waits on the network, and whenever a fetch fails so a flaky API can't break a build.
 */

const TIMEOUT_MS = 6000;
const USER_AGENT = 'astro-build (personal site)';

/** The live value at build time, or `fallback` in dev and when `fetchLive` throws. */
export async function liveOr<T>(fallback: T, fetchLive: () => Promise<T>): Promise<T> {
  if (import.meta.env.DEV) return fallback;
  try {
    return await fetchLive();
  } catch {
    return fallback;
  }
}

/** GETs a JSON API and throws on anything but a 2xx, so callers only handle the happy path. */
export async function fetchJson<T>(url: string, headers: Record<string, string> = {}): Promise<T> {
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, ...headers },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return (await res.json()) as T;
}

/** Same, for the GitHub REST API. Without a token GitHub allows 60 requests an hour, so CI should set one. */
export function fetchGitHub<T>(path: string): Promise<T> {
  const token = process.env.GITHUB_TOKEN;
  return fetchJson<T>(`https://api.github.com${path}`, {
    Accept: 'application/vnd.github+json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });
}
