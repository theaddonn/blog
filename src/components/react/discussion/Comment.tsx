/** One comment and the replies under it. */

import { useState } from 'react';
import { ArrowBigDown, ArrowBigUp } from 'lucide-react';
import { api, ApiError, load, update, type CommentData, type Me } from './api';
import { Avatar } from './Avatar';
import { Composer } from './Composer';
import { Markdown } from './Markdown';

export interface Thread {
  children: (id: string | null) => CommentData[];
  me: Me | null;
  post: string;
  /** Opens a deep reply chain on its own. */
  focus: (id: string) => void;
}

/** Past this many levels, replies open on their own instead of squeezing to the right. */
const MAX_DEPTH = 5;

function ago(time: number) {
  const minutes = (Date.now() - time) / 60000;
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${Math.floor(minutes)}m`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h`;
  if (minutes < 60 * 24 * 30) return `${Math.floor(minutes / 60 / 24)}d`;
  return new Date(time).toISOString().slice(0, 10);
}

const count = (thread: Thread, id: string): number => thread.children(id).reduce((sum, child) => sum + 1 + count(thread, child.id), 0);

const replace = (id: string, change: Partial<CommentData>) =>
  update((data) => ({ ...data, comments: data.comments.map((comment) => (comment.id === id ? { ...comment, ...change } : comment)) }));

export function Comment({ comment, thread, depth }: { comment: CommentData; thread: Thread; depth: number }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mode, setMode] = useState<'reading' | 'replying' | 'editing'>('reading');
  const [error, setError] = useState('');
  const { me } = thread;
  const replies = thread.children(comment.id);
  const gone = comment.status === 'deleted' || comment.status === 'removed';
  const held = comment.status === 'held';
  const author = comment.author;

  /** Runs a request, shows its error by the comment, and reloads the thread if asked. */
  async function act(request: () => Promise<unknown>, reload = false) {
    setError('');
    try {
      await request();
      if (reload) await load(thread.post);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Something went wrong.');
    }
  }

  async function vote(value: 1 | -1) {
    const next = comment.mine === value ? 0 : value;
    const before = { score: comment.score, mine: comment.mine };
    replace(comment.id, { mine: next, score: comment.score - comment.mine + next });
    await act(async () => {
      try {
        replace(comment.id, await api<{ score: number; mine: number }>(`comments/${comment.id}/vote`, { body: { value: next } }));
      } catch (caught) {
        replace(comment.id, before);
        throw caught;
      }
    });
  }

  async function reply(body: string) {
    const created = await api<CommentData>(`posts/${thread.post}/comments`, { body: { body, parent: comment.id } });
    update((data) => ({ ...data, comments: [...data.comments, created] }));
    setMode('reading');
  }

  async function edit(body: string) {
    replace(comment.id, await api<CommentData>(`comments/${comment.id}`, { method: 'PATCH', body: { body } }));
    setMode('reading');
  }

  const canVote = me && !me.banned && !comment.own && comment.status === 'visible';
  const actions = [
    me && !me.banned && !gone && !held && { label: 'reply', run: () => setMode('replying') },
    comment.own && !gone && { label: 'edit', run: () => setMode('editing') },
    comment.own && !gone && { label: 'delete', run: () => confirm('Delete your comment?') && act(() => api(`comments/${comment.id}`, { method: 'DELETE' }), true) },
    me && !comment.own && !gone && !me.admin && { label: 'report', run: () => confirm('Report this comment to the author of the site?') && act(() => api(`comments/${comment.id}/report`, { body: {} }).then(() => setError('Reported. Thanks.'))) },
    me?.admin && held && { label: 'approve', run: () => act(() => api(`comments/${comment.id}/approve`, { body: {} }), true) },
    me?.admin && !comment.own && !gone && { label: 'remove', run: () => act(() => api(`comments/${comment.id}`, { method: 'DELETE' }), true) },
    me?.admin && !comment.own && author && !gone && { label: 'ban', run: () => confirm(`Ban ${author.name} and remove all their comments?`) && act(() => api(`comments/${comment.id}/ban`, { body: {} }), true) },
  ].filter((action) => !!action);

  return (
    <li id={`comment-${comment.id}`} className="relative scroll-mt-24">
      <div className="flex min-w-0 items-center gap-2 text-sm">
        {author ? <Avatar id={author.id} src={author.avatar} /> : <span className="size-[22px] flex-none rounded-full border border-dashed border-line-strong" />}
        {author ? (
          author.github ? (
            <a href={`https://github.com/${author.github}`} target="_blank" rel="noopener" className="truncate font-semibold text-ink hover:underline">
              {author.name}
            </a>
          ) : (
            <span className="truncate font-semibold text-ink">{author.name}</span>
          )
        ) : (
          <span className="text-mute">{comment.status === 'deleted' ? 'deleted' : 'removed'}</span>
        )}
        {author?.owner && <span className="rounded-[var(--radius-key)] bg-accent-soft px-1.5 text-xs text-accent-ink">author</span>}
        <a href={`#comment-${comment.id}`} className="mono text-mute hover:text-ink" title={new Date(comment.createdAt).toLocaleString()}>
          {ago(comment.createdAt)}
          {comment.editedAt && ' · edited'}
        </a>
        {collapsed && replies.length > 0 && <span className="mono text-mute">+{count(thread, comment.id)}</span>}
        <button
          type="button"
          className="mono -my-1 ml-auto px-1.5 py-1 text-mute hover:text-ink"
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Show this thread' : 'Hide this thread'}
        >
          {collapsed ? '[+]' : '[–]'}
        </button>
      </div>

      {!collapsed && (
        <div className="pl-[30px]">
          {held && (
            <p className="mt-1.5 text-xs text-mute">
              {me?.admin ? `Waiting for approval${comment.reports ? ` · ${comment.reports} reports` : ''}.` : "Waiting for approval. Only you can see it for now."}
            </p>
          )}
          {mode === 'editing' ? (
            <div className="mt-2">
              <Composer initial={comment.body} submitLabel="Save" onSubmit={edit} onCancel={() => setMode('reading')} autoFocus />
            </div>
          ) : gone ? (
            <p className="mt-1 text-mute italic">{comment.status === 'deleted' ? 'Deleted by its author.' : 'Removed.'}</p>
          ) : (
            <div className="mt-1 text-body">
              <Markdown source={comment.body} />
            </div>
          )}

          {!gone && mode !== 'editing' && (
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 text-xs text-mute">
              <div className="-ml-1.5 flex items-center" role="group" aria-label="Votes">
                <button type="button" className="vote" aria-pressed={comment.mine === 1} disabled={!canVote} onClick={() => vote(1)} aria-label="Vote up" title={me ? undefined : "Sign in to vote"}>
                  <ArrowBigUp size={18} aria-hidden />
                </button>
                <span className="mono min-w-4 text-center text-ink">{comment.score}</span>
                <button type="button" className="vote" aria-pressed={comment.mine === -1} disabled={!canVote} onClick={() => vote(-1)} aria-label="Vote down" title={me ? undefined : "Sign in to vote"}>
                  <ArrowBigDown size={18} aria-hidden />
                </button>
              </div>
              {actions.map((action) => (
                <button key={action.label} type="button" className="py-1 hover:text-ink" onClick={action.run}>
                  {action.label}
                </button>
              ))}
            </div>
          )}
          {error && <p className="mt-1 text-xs text-ink" role="status">{error}</p>}

          {mode === 'replying' && (
            <div className="mt-3">
              <Composer placeholder={`Reply to ${author?.name ?? 'this'}`} submitLabel="Reply" onSubmit={reply} onCancel={() => setMode('reading')} autoFocus />
            </div>
          )}

          {replies.length > 0 &&
            (depth + 1 >= MAX_DEPTH ? (
              <button type="button" className="link mt-3 text-sm" onClick={() => thread.focus(comment.id)}>
                continue this thread ({count(thread, comment.id)}) →
              </button>
            ) : (
              <ul className="thread mt-5 grid gap-5">
                {replies.map((child) => (
                  <Comment key={child.id} comment={child} thread={thread} depth={depth + 1} />
                ))}
              </ul>
            ))}
        </div>
      )}
    </li>
  );
}
