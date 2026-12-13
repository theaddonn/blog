/**
 * The comments under a post: threaded like Reddit, with up and down votes on each comment. Talks to
 * the Worker in worker/; the rules (who may do what, spam) live there.
 */

import { useMemo, useState } from 'react';
import { api, load, update, useDiscussion, type CommentData, type Me } from './api';
import { Comment, type Thread } from './Comment';
import { Composer } from './Composer';
import { SignIn } from './SignIn';
import { Avatar } from './Avatar';
import { Moderation } from './Moderation';

type Sort = 'top' | 'new';

export default function Comments({ post }: { post: string }) {
  const { status, data, config } = useDiscussion(post);
  const [sort, setSort] = useState<Sort>('top');
  // Deep threads open on their own ("continue this thread").
  const [focus, setFocus] = useState<string | null>(null);

  const thread = useMemo<Thread | undefined>(() => {
    if (!data) return;
    const children = new Map<string | null, CommentData[]>();
    for (const comment of data.comments) children.set(comment.parent, [...(children.get(comment.parent) ?? []), comment]);
    const order = sort === 'new' ? (a: CommentData, b: CommentData) => b.createdAt - a.createdAt : (a: CommentData, b: CommentData) => b.score - a.score || a.createdAt - b.createdAt;
    children.forEach((list) => list.sort(order));
    return { children: (id) => children.get(id) ?? [], me: data.me, post, focus: setFocus };
  }, [data, sort, post]);

  const count = data?.comments.filter((comment) => comment.status === 'visible').length ?? 0;
  const top = focus ? (data?.comments.filter((comment) => comment.id === focus) ?? []) : (thread?.children(null) ?? []);

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mt-14 scroll-mt-20">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-t border-line pt-6">
        <h2 id="comments-heading" className="text-2xl">
          Comments {count > 0 && <span className="mono ml-1 align-middle font-normal tracking-normal text-mute">{count}</span>}
        </h2>
        {count > 1 && (
          <div className="flex gap-2" role="group" aria-label="Sort comments">
            {(['top', 'new'] as const).map((option) => (
              <button key={option} type="button" className="chip" aria-pressed={sort === option} onClick={() => setSort(option)}>
                {option}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6">
        {status === 'loading' && <p className="text-sm text-mute">Loading comments…</p>}
        {status === 'error' && (
          <p className="text-sm text-mute">
            Comments didn't load.{' '}
            <button type="button" className="link" onClick={() => load(post)}>
              Try again
            </button>
          </p>
        )}
        {status === 'ready' && data && config && (
          <>
            {data.me ? <NewComment post={post} me={data.me} /> : <SignIn {...config} />}
            {data.me?.admin && <Moderation post={post} comments={data.comments} />}
            {focus && (
              <button type="button" className="link mt-8 text-sm" onClick={() => setFocus(null)}>
                ← all comments
              </button>
            )}
            {top.length > 0 ? (
              <ul className="mt-8 grid gap-6">
                {top.map((comment) => (
                  <Comment key={comment.id} comment={comment} thread={thread!} depth={0} />
                ))}
              </ul>
            ) : (
              <p className="mt-6 text-sm text-mute">No comments yet.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function NewComment({ post, me }: { post: string; me: Me }) {
  if (me.banned) return <p className="text-sm text-mute">You can't comment here any more.</p>;

  async function send(body: string) {
    const comment = await api<CommentData>(`posts/${post}/comments`, { body: { body } });
    update((data) => ({ ...data, comments: [...data.comments, comment] }));
  }

  async function signOut() {
    await api('auth/signout', { body: {} });
    new BroadcastChannel('auth').postMessage('signed-out');
    void load(post);
  }

  return (
    <Composer
      placeholder="Say something nice, or point out a mistake"
      submitLabel="Comment"
      onSubmit={send}
      footer={
        <>
          <Avatar id={me.id} src={me.avatar} size={18} />
          <span className="truncate">
            as <span className="text-ink">{me.name}</span>
          </span>
          <span aria-hidden>·</span>
          <button type="button" className="hover:text-ink" onClick={signOut}>
            sign out
          </button>
        </>
      }
    />
  );
}
