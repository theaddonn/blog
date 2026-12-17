/**
 * Talking to the site's Worker (worker/ in the repo root), and the state the post's thumbs and its
 * comments share. They're two islands on one page, so the state lives here, at module level.
 */

import { useEffect, useSyncExternalStore } from 'react';
import { notice } from '@/lib/notice';
import { statsOff } from '@/lib/stats/track';

export interface Me {
  id: string;
  name: string;
  avatar: string | null;
  github: string | null;
  admin: boolean;
  banned: boolean;
  /** May vote on other people's comments: not a new account before one of its own has been approved. */
  trusted: boolean;
}

export interface Author {
  id: string;
  name: string;
  avatar: string | null;
  github: string | null;
  /** The person who writes this site. */
  owner: boolean;
}

export interface CommentData {
  id: string;
  parent: string | null;
  status: 'visible' | 'held' | 'deleted' | 'removed';
  body: string;
  author: Author | null;
  score: number;
  mine: number;
  own: boolean;
  reports?: number;
  createdAt: number;
  editedAt: number | null;
}

export interface Votes {
  score: number;
  mine: number;
  /** The split, only for the author of the site. */
  up?: number;
  down?: number;
}

/** Comments that count: shown, not deleted or waiting. */
export const shownCount = (comments: CommentData[]) => comments.filter((comment) => comment.status === 'visible').length;

interface PostData {
  me: Me | null;
  votes: Votes;
  /** Readers so far, each counted once a day. */
  views: number;
  comments: CommentData[];
}

export class ApiError extends Error {}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: init.body === undefined ? undefined : { 'content-type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError("Couldn't reach the server. Are you offline?");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError((data as { error?: string }).error ?? 'Something went wrong.');
  return data as T;
}

// ---------------------------------------------------------------- the store

interface State {
  status: 'loading' | 'ready' | 'error';
  post?: string;
  data?: PostData;
  /** Which sign-ins are set up. */
  config?: { github: boolean; discord: boolean };
}

const INITIAL: State = { status: 'loading' };
let state: State = INITIAL;
const listeners = new Set<() => void>();
let loading: { post: string; done: Promise<void> } | undefined;

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function useDiscussion(post: string) {
  const snapshot = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
    // Hydration has to start from what the server rendered (loading), even if another island
    // on the page has already fetched the data.
    () => INITIAL,
  );
  useEffect(() => {
    if (state.post !== post) void load(post);
  }, [post]);
  return snapshot.post === post ? snapshot : ({ status: 'loading' } as State);
}

/** Fetches (again) everything for the post. Both islands ask; only one request goes out. */
export function load(post: string) {
  if (loading?.post === post) return loading.done;
  // A request for the post before this one may still be out; its answer is then no longer wanted.
  const mine: NonNullable<typeof loading> = {
    post,
    done: fetchPost(post, () => loading === mine).finally(() => {
      if (loading === mine) loading = undefined;
    }),
  };
  loading = mine;
  return mine.done;
}

async function fetchPost(post: string, wanted: () => boolean) {
  try {
    const [data, config, seen] = await Promise.all([
      api<PostData>(`posts/${post}`),
      state.config ? Promise.resolve(state.config) : api<State['config']>('me'),
      // Arriving at a post is a view (a refresh of what's shown is not). Its answer is the count with this one in it.
      // Not from a browser that has asked not to be counted (the switch on /privacy).
      state.post === post || statsOff() ? undefined : api<{ views: number }>(`posts/${post}/view`, { method: 'POST' }).catch(() => undefined),
    ]);
    if (wanted()) set({ status: 'ready', post, data: seen ? { ...data, views: seen.views } : data, config });
  } catch {
    if (!wanted()) return;
    // What is already on the page stays, with whatever is being typed into it.
    if (state.status === 'ready' && state.post === post) notice("couldn't refresh the comments");
    else set({ status: 'error', post });
  }
}

/** Changes the loaded data in place, for answers that come back from a write. */
export function update(change: (data: PostData) => PostData) {
  if (state.data) set({ data: change(state.data) });
}

/** The loaded data as it is this instant, for code that runs between a change and the next render. */
export const loaded = () => state.data;

// ---------------------------------------------------------------- drafts

/**
 * What someone has typed and not sent, by where they typed it, kept for the visit: closing a reply
 * box, a reload or signing in doesn't lose it.
 */
const DRAFTS = 'comment-drafts';
let kept: Record<string, string> | undefined;
function all() {
  if (kept) return kept;
  try {
    kept = JSON.parse(sessionStorage.getItem(DRAFTS) ?? '{}') as Record<string, string>;
  } catch {
    kept = {};
  }
  return kept;
}
export const drafts = {
  get: (key: string) => all()[key] ?? '',
  set(key: string, text: string) {
    const drafts = all();
    if (text) drafts[key] = text;
    else delete drafts[key];
    try {
      sessionStorage.setItem(DRAFTS, JSON.stringify(drafts));
    } catch {
      // Storage can be blocked; then a draft only lasts until the page is left.
    }
  },
};

// Signing in happens in a popup, which says so over this channel; then reload what we show.
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  new BroadcastChannel('auth').addEventListener('message', () => {
    if (state.post) void load(state.post);
  });
}
