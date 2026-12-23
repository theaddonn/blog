/**
 * The comments under a post: threaded like Reddit, with up and down votes on each comment. Talks to
 * the Worker in worker/; the rules (who may do what, spam) live there.
 *
 * Their header is the bar that closes the post: the post's votes again, how many comments there
 * are (the heading), the sort, and share for a link to the comments. One bar, not a bar and then
 * a heading.
 *
 * What is true of the whole thread lives here: the order, which replies are folded, the one reply
 * or edit box that is open, and the comment being pointed at (just written, or linked to as
 * `#comment-<id>`).
 */

import { track } from '@/lib/stats/track';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { notice } from '@/lib/notice';
import { api, load, loaded, shownCount, update, useDiscussion, type CommentData, type Me } from './api';
import type { Comment as CommentItem, Thread } from './Comment';
import { Composer } from './Composer';
import { SignIn } from './SignIn';
import { Avatar } from './Avatar';
import { Boundary } from './Boundary';
import { BAR, PostVotes, ShareButton } from './PostBar';
import { pageUrl } from './share';
import { useMaxDepth } from './useMaxDepth';

// Only the site's author has this list.
const Moderation = lazy(() => import('./Moderation').then((module) => ({ default: module.Moderation })));

type Sort = 'top' | 'new';

/**
 * Where each comment stands in the order. Worked out when the comments load and when the sort is
 * changed, then left alone: a vote never moves a comment from under the pointer. A comment written
 * since has no place yet and goes first among its siblings, where its writer can see it.
 */
function useOrder(comments: CommentData[] | undefined, sort: Sort) {
  const order = useRef<{ sort: Sort; place: Map<string, number> } | null>(null);
  if (comments && order.current?.sort !== sort) {
    const compare = sort === 'new' ? (a: CommentData, b: CommentData) => b.createdAt - a.createdAt : (a: CommentData, b: CommentData) => b.score - a.score || a.createdAt - b.createdAt;
    order.current = { sort, place: new Map([...comments].sort(compare).map((comment, index) => [comment.id, index])) };
  }
  const place = order.current?.place;
  return (a: CommentData, b: CommentData) => (place?.get(a.id) ?? -a.createdAt) - (place?.get(b.id) ?? -b.createdAt);
}

/**
 * What draws a comment: its Markdown, its menu. More than half of what the comments weigh, so it is
 * fetched once there is a comment to draw. Not `lazy`: the thread has to know when it is there, to
 * scroll to a comment someone followed a link to.
 */
function useCommentItem(needed: boolean) {
  const [Item, setItem] = useState<typeof CommentItem | null>(null);
  const [failed, setFailed] = useState(false);
  const fetchItem = () => {
    setFailed(false);
    import('./Comment').then((module) => setItem(() => module.Comment), () => setFailed(true));
  };
  useEffect(() => {
    if (needed && !Item) fetchItem();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needed]);
  return { Item, failed, fetchItem };
}

export default function Comments({ post }: { post: string }) {
  const discussion = useDiscussion(post);
  const { data, config } = discussion;
  const { Item, failed, fetchItem } = useCommentItem(Boolean(data?.comments.length));
  const [sort, setSort] = useState<Sort>('top');
  // Deep threads open on their own ("continue this thread").
  const [focus, setFocus] = useState<string | null>(null);
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const [active, setActive] = useState<Thread['active']>(null);
  const [marked, setMarked] = useState<string | null>(null);
  const maxDepth = useMaxDepth();
  const inOrder = useOrder(data?.comments, sort);
  /** A comment to bring into view once it is on the page. */
  const toShow = useRef<{ id: string; block: ScrollLogicalPosition } | null>(null);

  const childrenOf = useMemo(() => {
    const children = new Map<string | null, CommentData[]>();
    for (const comment of data?.comments ?? []) children.set(comment.parent, [...(children.get(comment.parent) ?? []), comment]);
    children.forEach((list) => list.sort(inOrder));
    return children;
    // The order changes with the sort, and then holds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, sort]);

  /**
   * Brings a comment into view and marks it: unfolds what it is under, and opens its chain on its
   * own if it is too deep to show in place. False if there is no such comment.
   */
  function arrive(id: string, block: ScrollLogicalPosition = 'nearest') {
    // Straight from the store: this runs right after a comment is added, before the next render.
    const byId = new Map((loaded()?.comments ?? []).map((comment) => [comment.id, comment]));
    const target = byId.get(id);
    if (!target) return false;
    const above: CommentData[] = [];
    for (let parent = target.parent ? byId.get(target.parent) : undefined; parent; parent = parent.parent ? byId.get(parent.parent) : undefined) above.unshift(parent);
    setFolded((before) => new Set([...before].filter((other) => !above.some((comment) => comment.id === other))));
    setFocus(above.length >= maxDepth ? above.at(-1)!.id : null);
    setMarked(id);
    toShow.current = { id, block };
    return true;
  }
  const arriveNow = useRef(arrive);
  arriveNow.current = arrive;

  useEffect(() => {
    const show = toShow.current;
    const element = show && document.getElementById(`comment-${show.id}`);
    // The very first comment is written before what draws it has arrived; it is shown when it has.
    if (!element) return;
    toShow.current = null;
    element.scrollIntoView({ block: show.block });
  });

  // A link to one comment (`#comment-<id>`): followed once the comments are here, and whenever the address changes.
  const ready = discussion.status === 'ready';
  useEffect(() => {
    if (!ready) return;
    const follow = () => {
      const id = location.hash.match(/^#comment-(.+)$/)?.[1];
      if (!id || arriveNow.current(id, 'start')) return;
      notice("that comment isn't here any more");
      document.getElementById('comments')?.scrollIntoView();
    };
    follow();
    window.addEventListener('hashchange', follow);
    return () => window.removeEventListener('hashchange', follow);
  }, [ready]);

  const thread: Thread = {
    children: (id) => childrenOf.get(id) ?? [],
    me: data?.me ?? null,
    post,
    maxDepth,
    focus(id) {
      setFocus(id);
      requestAnimationFrame(() => document.getElementById('comments')?.scrollIntoView());
    },
    folded: (id) => folded.has(id),
    fold: (id, away) => setFolded((before) => new Set(away ? [...before, id] : [...before].filter((other) => other !== id))),
    active,
    open: setActive,
    marked,
    arrive,
  };

  const count = data ? shownCount(data.comments) : 0;
  // The heading counts what everyone can see; "no comments yet" only when there is nothing at all.
  const heading = !data || (count === 0 && data.comments.length > 0) ? 'comments' : count === 0 ? 'no comments yet' : `${count} comment${count === 1 ? '' : 's'}`;
  // A chain opened on its own, while its first comment is still there.
  const focused = focus ? data?.comments.find((comment) => comment.id === focus) : undefined;
  const top = focused ? [focused] : thread.children(null);

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mt-4">
      <div className={`${BAR} border-t border-line`}>
        <PostVotes post={post} />
        <h2 id="comments-heading" className="text-sm">
          {heading}
        </h2>
        <div className="ml-auto flex items-center gap-5">
          {count > 1 && (
            <div className="flex items-center gap-3 text-sm" role="group" aria-label="Sort comments">
              {(['new', 'top'] as const).map((option) => (
                <button key={option} type="button" className="sort-btn" aria-pressed={sort === option} onClick={() => setSort(option)}>
                  {option}
                </button>
              ))}
            </div>
          )}
          <ShareButton url={() => `${pageUrl()}#comments`} label="Share the comments" />
        </div>
      </div>

      <div className="mt-2.5">
        {discussion.status === 'loading' && <p className="text-sm text-mute">Loading comments…</p>}
        {discussion.status === 'error' && (
          <p className="text-sm text-mute">
            Comments didn't load.{' '}
            <button type="button" className="link" onClick={() => load(post)}>
              Try again
            </button>
          </p>
        )}
        {discussion.status === 'ready' && data && config && (
          <>
            {data.me ? <NewComment post={post} me={data.me} onSent={arrive} /> : <SignIn {...config} />}
            {data.me?.admin && (
              <Boundary instead={<p className="mt-3 text-xs text-mute">The waiting list didn't load.</p>}>
                <Suspense>
                  <Moderation post={post} comments={data.comments} />
                </Suspense>
              </Boundary>
            )}
            {focused && (
              <button
                type="button"
                className="link mt-8 text-sm"
                onClick={() => {
                  // Back to the whole thread, at the comment that was open on its own.
                  setFocus(null);
                  toShow.current = { id: focused.id, block: 'center' };
                }}
              >
                ← all comments
              </button>
            )}
            {top.length > 0 && !Item && (
              <p className="mt-8 text-sm text-mute">
                {failed ? "Comments didn't load. " : 'Loading comments…'}
                {failed && (
                  <button type="button" className="link" onClick={fetchItem}>
                    Try again
                  </button>
                )}
              </p>
            )}
            {top.length > 0 && Item && (
              <ul className="mt-8 grid gap-7">
                {top.map((comment) => (
                  <Item key={comment.id} comment={comment} thread={thread} depth={0} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function NewComment({ post, me, onSent }: { post: string; me: Me; onSent: (id: string) => void }) {
  if (me.banned) return <p className="text-sm text-mute">You can't comment here any more.</p>;

  async function send(body: string) {
    const comment = await api<CommentData>(`posts/${post}/comments`, { body: { body } });
    track('comment', 'new');
    update((data) => ({ ...data, comments: [...data.comments, comment] }));
    onSent(comment.id);
  }

  async function signOut() {
    await api('auth/signout', { body: {} });
    new BroadcastChannel('auth').postMessage('signed-out');
    void load(post);
  }

  return (
    <Composer
      compact
      draftKey={`${post}:new`}
      placeholder="what are your thoughts?"
      submitLabel="comment"
      onSubmit={send}
      avatar={<Avatar id={me.id} src={me.avatar} size={24} />}
      foot={
        <button type="button" className="sort-btn" onClick={signOut} title={`Signed in as ${me.name}`}>
          sign out
        </button>
      }
    />
  );
}
