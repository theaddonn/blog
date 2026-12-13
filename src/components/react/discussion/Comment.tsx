/**
 * One comment and the replies under it, laid out like Reddit's: the avatar heads a rail, and the
 * line down the rail ties a comment to its replies. Click the line to fold the thread away (not on
 * touch screens, where a thumb resting there while scrolling would fold it by accident).
 */

import { useState, useSyncExternalStore } from 'react';
import { DropdownMenu } from 'radix-ui';
import { MessageSquare, MoreHorizontal } from 'lucide-react';
import { api, ApiError, load, update, type CommentData, type Me } from './api';
import { Avatar } from './Avatar';
import { Composer } from './Composer';
import { Markdown } from './Markdown';
import { VoteControl } from './VoteControl';

export interface Thread {
  children: (id: string | null) => CommentData[];
  me: Me | null;
  post: string;
  /** Opens a deep reply chain on its own. */
  focus: (id: string) => void;
}

/** Past this many levels, replies open on their own instead of squeezing to the right. */
const MAX_DEPTH = 5;
/** On a phone each level costs a bigger share of the width, so threads open on their own sooner. */
const MAX_DEPTH_NARROW = 3;
const narrowQuery = '(width < 40rem)';
const subscribeNarrow = (onChange: () => void) => {
  const query = matchMedia(narrowQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const useMaxDepth = () =>
  useSyncExternalStore(subscribeNarrow, () => (matchMedia(narrowQuery).matches ? MAX_DEPTH_NARROW : MAX_DEPTH), () => MAX_DEPTH);

function ago(time: number) {
  const minutes = (Date.now() - time) / 60000;
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${Math.floor(minutes)}m ago`;
  if (minutes < 60 * 24) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 60 * 24 * 30) return `${Math.floor(minutes / 60 / 24)}d ago`;
  return new Date(time).toISOString().slice(0, 10);
}

const countReplies = (thread: Thread, id: string): number => thread.children(id).reduce((sum, child) => sum + 1 + countReplies(thread, child.id), 0);
const replies = (count: number) => `${count} ${count === 1 ? 'reply' : 'replies'}`;

const replace = (id: string, change: Partial<CommentData>) =>
  update((data) => ({ ...data, comments: data.comments.map((comment) => (comment.id === id ? { ...comment, ...change } : comment)) }));

interface Action {
  label: string;
  /** Asks first, in place, with this question. */
  confirm?: string;
  run: () => Promise<unknown> | void;
}

export function Comment({ comment, thread, depth }: { comment: CommentData; thread: Thread; depth: number }) {
  const maxDepth = useMaxDepth();
  const [collapsed, setCollapsed] = useState(false);
  const [mode, setMode] = useState<'reading' | 'replying' | 'editing'>('reading');
  const [asking, setAsking] = useState<Action | null>(null);
  const [note, setNote] = useState('');
  const { me } = thread;
  const children = thread.children(comment.id);
  const gone = comment.status === 'deleted' || comment.status === 'removed';
  const held = comment.status === 'held';
  const author = comment.author;
  const canWrite = me && !me.banned;

  /** Runs a request, shows its error by the comment, and reloads the thread if asked. */
  async function act(request: () => Promise<unknown>, reload = false) {
    setNote('');
    try {
      await request();
      if (reload) await load(thread.post);
    } catch (caught) {
      setNote(caught instanceof ApiError ? caught.message : 'Something went wrong.');
    }
  }

  function vote(value: 1 | -1) {
    const next = comment.mine === value ? 0 : value;
    const before = { score: comment.score, mine: comment.mine };
    replace(comment.id, { mine: next, score: comment.score - comment.mine + next });
    void act(async () => {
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

  const menu = ([
    comment.own && !gone && { label: 'edit', run: () => setMode('editing') },
    comment.own && !gone && { label: 'delete', confirm: 'Delete your comment?', run: () => act(() => api(`comments/${comment.id}`, { method: 'DELETE' }), true) },
    me && !me.admin && !comment.own && !gone && {
      label: 'report',
      confirm: 'Report this comment?',
      run: () => act(() => api(`comments/${comment.id}/report`, { body: {} }).then(() => setNote('Reported. Thanks for the heads-up.'))),
    },
    me?.admin && held && { label: 'approve', run: () => act(() => api(`comments/${comment.id}/approve`, { body: {} }), true) },
    me?.admin && !comment.own && !gone && { label: 'remove', confirm: 'Remove this comment?', run: () => act(() => api(`comments/${comment.id}`, { method: 'DELETE' }), true) },
    me?.admin && !comment.own && !gone && author && {
      label: 'ban author',
      confirm: `Ban ${author.name} and remove everything they wrote?`,
      run: () => act(() => api(`comments/${comment.id}/ban`, { body: {} }), true),
    },
  ] as (Action | false | null | undefined)[]).filter((action): action is Action => !!action);

  const choose = (action: Action) => (action.confirm ? setAsking(action) : void action.run());
  const voteBlocked = !me
    ? 'Sign in to vote'
    : me.banned
      ? "You can't vote"
      : comment.own || comment.status === 'visible'
        ? undefined
        : 'Not open for votes yet';

  return (
    <li id={`comment-${comment.id}`} className="comment">
      <div className="comment-rail">
        {author ? <Avatar id={author.id} src={author.avatar} size={28} /> : <span className="size-7 flex-none rounded-full border border-dashed border-line-strong" />}
        {!collapsed && (children.length > 0 || mode === 'replying') && (
          <button type="button" className="thread-line" onClick={() => setCollapsed(true)} aria-label="Fold this thread away" title="Fold this thread away" />
        )}
      </div>

      <div className="min-w-0">
        <div className="flex min-h-7 flex-wrap items-center gap-x-2 text-sm">
          {author ? (
            author.github ? (
              <a href={`https://github.com/${author.github}`} target="_blank" rel="noopener" className="tap font-semibold text-ink hover:underline">
                {author.name}
              </a>
            ) : (
              <span className="font-semibold text-ink">{author.name}</span>
            )
          ) : (
            <span className="text-mute">{comment.status === 'deleted' ? 'deleted' : 'removed'}</span>
          )}
          {author?.owner && <span className="text-xs font-semibold text-mute">author</span>}
          <span className="text-mute" aria-hidden>
            ·
          </span>
          <a href={`#comment-${comment.id}`} className="hit text-xs text-mute hover:text-ink" title={new Date(comment.createdAt).toLocaleString()}>
            {ago(comment.createdAt)}
            {comment.editedAt && ', edited'}
          </a>
          {held && <span className="rounded-[var(--radius-pill)] border border-line px-2 text-xs text-mute">pending</span>}
          {collapsed && (
            <button type="button" className="tap text-xs text-accent hover:underline" onClick={() => setCollapsed(false)} aria-expanded="false">
              show {replies(countReplies(thread, comment.id))}
            </button>
          )}
        </div>

        {!collapsed && (
          <>
            {held && (
              <p className="text-xs text-mute">
                {me?.admin
                  ? `Waiting for your approval${comment.reports ? `, ${comment.reports} ${comment.reports === 1 ? 'report' : 'reports'}` : ''}.`
                  : 'Only you can see this until it’s approved.'}
              </p>
            )}

            {mode === 'editing' ? (
              <div className="mt-2">
                <Composer initial={comment.body} placeholder="Edit your comment" submitLabel="save" onSubmit={edit} onCancel={() => setMode('reading')} autoFocus />
              </div>
            ) : gone ? (
              <p className="mt-0.5 text-mute italic">{comment.status === 'deleted' ? 'Deleted by its author.' : 'Removed.'}</p>
            ) : (
              <div className="mt-0.5 text-body">
                <Markdown source={comment.body} />
              </div>
            )}

            {!gone && mode !== 'editing' && (
              <div className="mt-1 -ml-2 flex min-h-8 items-center gap-1">
                {asking ? (
                  <div className="flex items-center gap-3 pl-2 text-sm">
                    <span className="text-ink">{asking.confirm}</span>
                    <button
                      type="button"
                      className="font-semibold text-ink hover:underline"
                      onClick={() => {
                        setAsking(null);
                        void asking.run();
                      }}
                    >
                      yes
                    </button>
                    <button type="button" className="text-mute hover:text-ink" onClick={() => setAsking(null)}>
                      no
                    </button>
                  </div>
                ) : (
                  <>
                    <VoteControl score={comment.score} mine={comment.mine} onVote={vote} disabledReason={voteBlocked} onBlocked={setNote} />
                    {canWrite && !held && (
                      <button type="button" className="bar-btn px-2" onClick={() => setMode('replying')}>
                        <MessageSquare size={15} strokeWidth={1.75} aria-hidden />
                        <span className="text-sm">reply</span>
                      </button>
                    )}
                    {menu.length > 0 && <Menu actions={menu} onChoose={choose} />}
                  </>
                )}
              </div>
            )}
            {note && (
              <p className="text-xs text-mute" role="status">
                {note}
              </p>
            )}

            {mode === 'replying' && (
              <div className="mt-2">
                <Composer placeholder={`Reply to ${author?.name ?? 'this'}`} submitLabel="reply" onSubmit={reply} onCancel={() => setMode('reading')} autoFocus />
              </div>
            )}

            {children.length > 0 &&
              (depth + 1 >= maxDepth ? (
                <button type="button" className="tap mt-2 text-sm text-accent hover:underline" onClick={() => thread.focus(comment.id)}>
                  continue this thread ({replies(countReplies(thread, comment.id))}) →
                </button>
              ) : (
                <ul className="mt-4 grid gap-5">
                  {children.map((child) => (
                    <Comment key={child.id} comment={child} thread={thread} depth={depth + 1} />
                  ))}
                </ul>
              ))}
          </>
        )}
      </div>
    </li>
  );
}

function Menu({ actions, onChoose }: { actions: Action[]; onChoose: (action: Action) => void }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className="bar-btn px-1.5 pointer-coarse:w-10 pointer-coarse:justify-center" aria-label="More">
        <MoreHorizontal size={17} strokeWidth={1.75} aria-hidden />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="menu" align="start" sideOffset={4}>
          {actions.map((action) => (
            <DropdownMenu.Item key={action.label} className="menu-item" onSelect={() => onChoose(action)}>
              {action.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
