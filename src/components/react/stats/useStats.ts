/** Loading the numbers, and keeping what is asked for (range, post, own visits) in the address. */

import { useCallback, useEffect, useState } from 'react';
import type { Stats } from '@/lib/stats/types';

export const RANGES = [7, 30, 90, 365] as const;

export interface Query {
  days: number;
  post: string | null;
  own: boolean;
}

export type Status =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'signed-out' }
  | { kind: 'forbidden' }
  | { kind: 'error'; message: string };

/** What the address asks for. A post that isn't one of the site's is ignored. */
export function readQuery(posts: Set<string>): Query {
  const params = new URLSearchParams(location.search);
  const days = Number(params.get('days'));
  const post = params.get('post');
  return {
    days: (RANGES as readonly number[]).includes(days) ? days : 30,
    post: post && posts.has(post) ? post : null,
    own: params.get('own') === '1',
  };
}

function writeQuery({ days, post, own }: Query) {
  const url = new URL(location.href);
  const set = (key: string, value: string | null) => (value === null ? url.searchParams.delete(key) : url.searchParams.set(key, value));
  set('days', days === 30 ? null : String(days));
  set('post', post);
  set('own', own ? '1' : null);
  // The page router keeps its own state in history; replace the address, not that.
  history.replaceState(history.state, '', url);
}

export function useStats(initial: Query) {
  const [query, setQueryState] = useState(initial);
  const [status, setStatus] = useState<Status>({ kind: 'loading' });
  // The last answer stays on screen while the next loads, so nothing jumps.
  const [data, setData] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(true);
  const [loadedAt, setLoadedAt] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  const setQuery = useCallback((change: Partial<Query>) => {
    setQueryState((current) => {
      const next = { ...current, ...change };
      writeQuery(next);
      return next;
    });
  }, []);

  const reload = useCallback(() => setRound((n) => n + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ days: String(query.days) });
    if (query.post) params.set('post', query.post);
    if (query.own) params.set('own', '1');
    setBusy(true);

    fetch(`/api/stats?${params}`, { signal: controller.signal, headers: { accept: 'application/json' } })
      .then(async (response) => {
        // To anyone but the author the numbers answer as an address that doesn't exist: the sign-in has run out.
        if (response.status === 404 || response.status === 401) return setStatus({ kind: 'signed-out' });
        if (response.status === 403) return setStatus({ kind: 'forbidden' });
        if (response.status === 429) throw new Error('too many requests this minute. wait a moment, then try again.');
        if (!response.ok) throw new Error(`the server answered ${response.status}.`);
        setData((await response.json()) as Stats);
        setLoadedAt(Date.now());
        setStatus({ kind: 'ready' });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error && !(error instanceof TypeError) ? error.message : 'the stats could not be reached.';
        setStatus({ kind: 'error', message });
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });

    return () => controller.abort();
  }, [query.days, query.post, query.own, round]);

  // Signing in happens in a popup, which says when it's done (worker/auth.ts).
  useEffect(() => {
    if (!('BroadcastChannel' in window)) return;
    const channel = new BroadcastChannel('auth');
    channel.addEventListener('message', reload);
    return () => channel.close();
  }, [reload]);

  return { query, setQuery, status, data, busy, loadedAt, reload };
}

/** Which folds are open, kept in this browser so a reload opens the same ones. */
export function useOpenFolds(key: string) {
  const [open, setOpen] = useState<Set<string>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown;
      return new Set(Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []);
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify([...open]));
    } catch {
      // Private windows and blocked storage: the folds just won't be remembered.
    }
  }, [key, open]);

  /** Opens or closes one fold. A no-op when it's already that way, which the `toggle` event relies on. */
  const set = useCallback((id: string, isOpen: boolean) => {
    setOpen((current) => {
      if (current.has(id) === isOpen) return current;
      const next = new Set(current);
      if (isOpen) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const setAll = useCallback((ids: string[]) => setOpen(new Set(ids)), []);

  return { open, set, setAll };
}
