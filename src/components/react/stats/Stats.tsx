/**
 * The author's stats page (src/pages/stats.astro). A short overview that is always open (headline
 * numbers, the days, the top of the posts, sources and machines), then everything else in folds
 * that open in place and are remembered in this browser. Every string from the API can be chosen by
 * whoever sent the request, so it is only ever shown as text; the one kind of link built here is to
 * a post, from the slugs the site was built with.
 */

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { brandPaths } from '@/lib/brands';
import { localTime } from './format';
import { loadedInFull } from './page';
import { Days, Headline, Tops } from './Overview';
import { PostDetail } from './PostDetail';
import { AllNumbers, Audience, Engagement, Interactions, Likes, Machines, Missing, Paths, PostsTable, Recent } from './sections';
import { RANGES, readQuery, useOpenFolds, useStats, type Query } from './useStats';
import type { PostInfo } from '@/lib/stats/types';

export type { PostInfo };

interface Props {
  posts: PostInfo[];
  /** The site's address without a trailing slash, for the share links. */
  origin: string;
  /** The base path ("/"), for links to posts on this site. */
  base: string;
}

/** Nothing is drawn or fetched in a document swapped in by the router: it is about to load again in full (page.ts). */
export default function Stats(props: Props) {
  const [ok] = useState(loadedInFull);
  return ok ? <StatsPage {...props} /> : null;
}

function StatsPage({ posts, origin, base }: Props) {
  const known = useMemo(() => new Map(posts.map((post) => [post.id, post])), [posts]);
  const [initial] = useState(() => readQuery(new Set(known.keys())));
  const { query, setQuery, status, data, busy, loadedAt, reload } = useStats(initial);

  if (status.kind === 'signed-out') return <SignedOut />;
  if (status.kind === 'forbidden') {
    return <p className="stats-message">You’re signed in, but this page is only for the site’s author.</p>;
  }

  return (
    <div>
      <Controls query={query} setQuery={setQuery} posts={posts} busy={busy} loadedAt={loadedAt} reload={reload} />
      {status.kind === 'error' ? (
        <div className="stats-message" role="alert">
          <p>Couldn’t load the stats: {status.message}</p>
          <button type="button" className="btn btn-quiet mt-3" onClick={reload}>
            try again
          </button>
        </div>
      ) : !data ? (
        <p className="stats-message" role="status">
          loading…
        </p>
      ) : (
        <div className="stats-body" data-busy={busy || undefined} aria-busy={busy}>
          <Content data={data} query={query} posts={known} origin={origin} base={base} pick={(post) => setQuery({ post })} />
        </div>
      )}
    </div>
  );
}

function SignedOut() {
  function signIn() {
    const url = `/api/auth/github?back=${encodeURIComponent('/stats/')}`;
    // Without a popup (blocked, or a phone that opens a tab anyway) it comes back to this page.
    if (!window.open(url, 'sign-in', 'popup,width=520,height=760')) location.href = url;
  }
  return (
    <div className="stats-signin">
      <p className="text-sm text-body">This page is for the site’s author.</p>
      <button type="button" className="btn btn-quiet bg-paper" onClick={signIn}>
        <svg width={15} height={15} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={brandPaths.github} />
        </svg>
        sign in with github
      </button>
    </div>
  );
}

interface ControlsProps {
  query: Query;
  setQuery: (change: Partial<Query>) => void;
  posts: PostInfo[];
  busy: boolean;
  loadedAt: number | null;
  reload: () => void;
}

/** One row above everything it scopes: the range, the post, own visits, and refresh. */
function Controls({ query, setQuery, posts, busy, loadedAt, reload }: ControlsProps) {
  return (
    <div className="stats-controls">
      <div className="stats-range" role="group" aria-label="Range">
        <span className="text-mute">last</span>
        {RANGES.map((days) => (
          <button
            key={days}
            type="button"
            className="sort-btn mono"
            aria-pressed={query.days === days}
            aria-label={`last ${days} days`}
            onClick={() => setQuery({ days })}
          >
            {days}
          </button>
        ))}
        <span className="text-mute">days</span>
      </div>

      <label className="stats-select">
        <span className="sr-only">post</span>
        <select value={query.post ?? ''} onChange={(event) => setQuery({ post: event.target.value || null })}>
          <option value="">all posts</option>
          {posts.map((post) => (
            <option key={post.id} value={post.id}>
              {post.title}
            </option>
          ))}
        </select>
      </label>

      <label className="stats-check">
        <input type="checkbox" checked={query.own} onChange={(event) => setQuery({ own: event.target.checked })} />
        include my own visits
      </label>

      <div className="stats-refresh">
        <button type="button" className="btn btn-quiet" onClick={reload} disabled={busy}>
          refresh
        </button>
        <span className="mono text-mute" role="status">
          {busy ? 'loading…' : loadedAt ? `as of ${localTime(loadedAt)}` : ''}
        </span>
      </div>
    </div>
  );
}

interface ContentProps {
  data: NonNullable<ReturnType<typeof useStats>['data']>;
  query: Query;
  posts: Map<string, PostInfo>;
  origin: string;
  base: string;
  pick: (post: string | null) => void;
}

function Content({ data, query, posts, origin, base, pick }: ContentProps) {
  const folds = useOpenFolds('stats:open');
  const post = query.post ? posts.get(query.post) : undefined;

  // A post just picked opens its detail.
  useEffect(() => {
    if (query.post) folds.set('post', true);
  }, [query.post, folds.set]);

  if (data.totals.views === 0 && data.totals.machines === 0 && data.totals.missing === 0) {
    return (
      <p className="stats-message">
        Nothing counted {post ? `for “${post.title}” ` : ''}in the last {data.range.days} days yet.
      </p>
    );
  }

  const choose = (slug: string) => {
    pick(slug);
    // The detail opens at the top of the folds; take the reader there.
    requestAnimationFrame(() => document.getElementById('fold-post')?.scrollIntoView({ block: 'start' }));
  };

  const sections: { id: string; title: string; hint: string; body: () => ReactNode }[] = [
    ...(post
      ? [
          {
            id: 'post',
            title: post.title,
            hint: 'how far readers got, time per section, where they went next, links to share',
            body: () => <PostDetail data={data} post={post} origin={origin} />,
          },
        ]
      : []),
    { id: 'numbers', title: 'every number', hint: 'all the totals, with what they count', body: () => <AllNumbers data={data} /> },
    { id: 'posts', title: 'posts in full', hint: 'every column, sortable', body: () => <PostsTable data={data} posts={posts} onPick={choose} /> },
    { id: 'audience', title: 'audience', hint: 'countries, regions, devices, systems, browsers, screens, theme, languages', body: () => <Audience data={data} /> },
    { id: 'engagement', title: 'engagement', hint: 'how long views lasted, reading by device and by source, when in the week', body: () => <Engagement data={data} /> },
    { id: 'interactions', title: 'interactions', hint: 'shares, links out, copies, figures, contents', body: () => <Interactions data={data} /> },
    // Only when the names were sent: to the author signed in, which is the only way this page is ever shown.
    ...(data.likes ? [{ id: 'likes', title: 'likes', hint: 'who liked a post, by account name', body: () => <Likes data={data} posts={posts} /> }] : []),
    { id: 'paths', title: 'paths', hint: 'every page, and page to page', body: () => <Paths data={data} /> },
    { id: 'machines', title: 'machines in full', hint: 'every crawler by kind, and what they fetched', body: () => <Machines data={data} /> },
    { id: 'missing', title: 'missing pages', hint: `${data.missing.length} broken links and probes`, body: () => <Missing data={data} /> },
    { id: 'recent', title: 'recent', hint: `the latest ${data.recent.length} requests`, body: () => <Recent data={data} /> },
  ];
  const allOpen = sections.every((section) => folds.open.has(section.id));

  return (
    <>
      <Headline data={data} />
      <Days data={data} />
      <Tops data={data} posts={posts} onPick={choose} />

      <div className="stats-folds">
        <div className="stats-folds-head">
          <h2 className="stats-heading">more</h2>
          <button
            type="button"
            className="sort-btn"
            onClick={() => folds.setAll(allOpen ? [] : sections.map((section) => section.id))}
          >
            {allOpen ? 'close everything' : 'open everything'}
          </button>
        </div>
        {sections.map((section) => (
          <Fold
            key={section.id}
            id={section.id}
            title={section.title}
            hint={section.hint}
            open={folds.open.has(section.id)}
            onToggle={folds.set}
            extra={
              section.id === 'post' && post ? (
                <span className="stats-fold-links">
                  <a className="link tap" href={`${base}writing/${post.id}/`}>
                    open the post
                  </a>
                  <button type="button" className="sort-btn" onClick={() => pick(null)}>
                    back to all posts
                  </button>
                </span>
              ) : undefined
            }
          >
            {section.body()}
          </Fold>
        ))}
      </div>
    </>
  );
}

interface FoldProps {
  id: string;
  title: string;
  hint: string;
  open: boolean;
  onToggle: (id: string, open: boolean) => void;
  /** Links shown inside the open fold, above its content. */
  extra?: ReactNode;
  children: ReactNode;
}

/** A section that opens in place, like the folded contents list on a post. Its content is only drawn while open. */
function Fold({ id, title, hint, open, onToggle, extra, children }: FoldProps) {
  return (
    <details id={`fold-${id}`} className="stats-fold" open={open} onToggle={(event) => onToggle(id, event.currentTarget.open)}>
      <summary>
        <span className="stats-fold-title">{title}</span>
        <span className="stats-fold-hint">{hint}</span>
      </summary>
      {open && (
        <div className="stats-fold-body">
          {extra}
          {children}
        </div>
      )}
    </details>
  );
}
