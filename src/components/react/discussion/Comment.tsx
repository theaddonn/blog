/**
 * One comment and the replies under it, laid out like Reddit's: the avatar heads a rail, and the
 * line down the rail ties a comment to its replies. Click the line to fold the replies away (not on
 * touch screens, where a thumb resting there while scrolling would fold it by accident; "hide
 * replies" in the comment's menu does the same anywhere).
 *
 * Nothing a comment says about an action stays on the page: why a vote is off, that a report went
 * in, that something failed, all go through a short notice (src/lib/notice.ts).
 */

import { track } from '@/lib/stats/track';
import { useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { DropdownMenu } from 'radix-ui';
import { MessageSquare, MoreHorizontal } from 'lucide-react';
import { notice } from '@/lib/notice';
import { api, ApiError, load, update, type CommentData, type Me } from './api';
import { Avatar } from './Avatar';
import { Composer } from './Composer';
import { Markdown } from './Markdown';
import { pageUrl, shareLink, signIn } from './share';
import { VoteControl } from './VoteControl';

/** What a comment needs from the thread it is in (Comments.tsx). */
export interface Thread {
  children: (id: string | null) => CommentData[];
  me: Me | null;
  post: string;
  /** Past this many levels, replies open on their own instead of squeezing to the right. */
  maxDepth: number;
  /** Opens a deep reply chain on its own. */
  focus: (id: string) => void;
  /** Whether a comment's replies are folded away, and folding or unfolding them. */
  folded: (id: string) => boolean;
  fold: (id: string, away: boolean) => void;
  /** The one box that is open in the thread: a reply to a comment, or an edit of it. */
  active: { id: string; mode: 'replying' | 'editing' } | null;
  open: (box: Thread['active']) => void;
  /** The comment to draw the eye to: just written, or arrived at by its link. */
  marked: string | null;
  /** Brings a comment into view and marks it. */
  arrive: (id: string) => void;
}

const MAX_DEPTH = 5;
/** On a phone each level costs a bigger share of the width, so threads open on their own sooner. */
const MAX_DEPTH_NARROW = 3;
const narrowQuery = '(width < 40rem)';
const subscribeNarrow = (onChange: () => void) => {
  const query = matchMedia(narrowQuery);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
export const useMaxDepth = () =>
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

/** Buttons that read as words (show replies, continue this thread): ink with a grey underline, like "read more". */
const WORDS = 'tap block w-fit text-sm text-ink underline decoration-line-strong decoration-(--underline-thickness) underline-offset-(--underline-offset) transition-colors hover:decoration-ink';

interface Action {
  label: string;
  /** Asks first, in place, with this question. */
  confirm?: string;
  run: () => Promise<unknown> | void;
}

export function Comment({ comment, thread, depth }: { comment: CommentData; thread: Thread; depth: number }) {
  const [asking, setAsking] = useState<Action | null>(null);
  const replyButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const { me } = thread;
  const children = thread.children(comment.id);
  const folded = thread.folded(comment.id);
  const mode = thread.active?.id === comment.id ? thread.active.mode : 'reading';
  const gone = comment.status === 'deleted' || comment.status === 'removed';
  const held = comment.status === 'held';
  const author = comment.author;
  const canWrite = me && !me.banned;

  /** Focus goes back to where an action started, once what it opened has gone. */
  const focusSoon = (button: RefObject<HTMLButtonElement | null>) => requestAnimationFrame(() => button.current?.focus());

  /** Runs a request, says so if it fails, and reloads the thread if asked. */
  async function act(request: () => Promise<unknown>, reload = false) {
    try {
      await request();
      if (reload) await load(thread.post);
    } catch (caught) {
      notice(caught instanceof ApiError ? caught.message : 'something went wrong');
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
    track('comment', 'reply');
    update((data) => ({ ...data, comments: [...data.comments, created] }));
    thread.open(null);
    thread.arrive(created.id);
  }

  async function edit(body: string) {
    replace(comment.id, await api<CommentData>(`comments/${comment.id}`, { method: 'PATCH', body: { body } }));
    close();
  }

  /** Closes the reply or edit box. */
  function close() {
    thread.open(null);
    focusSoon(mode === 'editing' ? menuButton : replyButton);
  }

  const menu = ([
    !gone && !held && { label: 'copy link', run: () => shareLink(`${pageUrl()}#comment-${comment.id}`) },
    children.length > 0 && { label: folded ? 'show replies' : 'hide replies', run: () => thread.fold(comment.id, !folded) },
    comment.own && !gone && { label: 'edit', run: () => thread.open({ id: comment.id, mode: 'editing' }) },
    comment.own && !gone && { label: 'delete', confirm: 'Delete your comment?', run: () => act(() => api(`comments/${comment.id}`, { method: 'DELETE' }), true) },
    me && !me.admin && !comment.own && !gone && {
      label: 'report',
      confirm: 'Report this comment?',
      run: () => act(() => api(`comments/${comment.id}/report`, { body: {} }).then(() => notice('reported, thanks for the heads-up'))),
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
  function answer(yes: boolean) {
    const action = asking;
    setAsking(null);
    if (yes) void action?.run();
    focusSoon(menuButton);
  }

  const voteBlocked = !me
    ? 'sign in to vote'
    : me.banned
      ? "you can't vote"
      : comment.own
        ? undefined
        : // Said before the vote, not after it has been shown and taken back.
          me.trusted === false
          ? 'you can vote on comments once one of yours has been approved'
          : comment.status === 'visible'
            ? undefined
            : 'not open for votes yet';

  return (
    <li id={`comment-${comment.id}`} className="comment">
      <div className="comment-rail">
        {author ? <Avatar id={author.id} src={author.avatar} size={28} /> : <span className="size-7 flex-none rounded-full border border-dashed border-line-strong" />}
        {/* For a pointer only: the keyboard and a thumb fold from the comment's menu. */}
        {!folded && children.length > 0 && (
          <button type="button" tabIndex={-1} aria-hidden className="thread-line" onClick={() => thread.fold(comment.id, true)} title="Hide the replies" />
        )}
        {children.length === 0 && mode === 'replying' && <span className="thread-line pointer-events-none" />}
      </div>

      <div className="min-w-0">
        {/* The comment itself, without its replies: what is marked when it is arrived at. */}
        <div className="comment-own" data-flash={thread.marked === comment.id || undefined}>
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
            <a href={`#comment-${comment.id}`} className="hit text-xs text-mute hover:text-ink" title={`${new Date(comment.createdAt).toLocaleString()}. A link to this comment.`}>
              <time dateTime={new Date(comment.createdAt).toISOString()}>{ago(comment.createdAt)}</time>
              {comment.editedAt && ', edited'}
            </a>
            {held && <span className="rounded-[var(--radius-pill)] border border-line px-2 text-xs text-mute">pending</span>}
          </div>

          {held && (
            <p className="text-xs text-mute">
              {me?.admin
                ? `Waiting for your approval${comment.reports ? `, ${comment.reports} ${comment.reports === 1 ? 'report' : 'reports'}` : ''}.`
                : 'Only you can see this until it’s approved.'}
            </p>
          )}

          {mode === 'editing' ? (
            <div className="mt-2">
              <Composer initial={comment.body} placeholder="Edit your comment" submitLabel="save" onSubmit={edit} onCancel={close} autoFocus />
            </div>
          ) : gone ? (
            <p className="mt-0.5 text-mute italic">{comment.status === 'deleted' ? 'Deleted by its author.' : 'Removed.'}</p>
          ) : (
            <div className="mt-0.5 text-body">
              <Markdown source={comment.body} />
            </div>
          )}

          {!gone && mode !== 'editing' && (
            <div className="mt-1 -ml-2 flex min-h-8 items-center gap-1 pointer-coarse:min-h-10">
              {asking ? (
                // Escape is "no".
                <div className="flex items-center gap-3 pl-2 text-sm pointer-coarse:gap-6" onKeyDown={(event) => event.key === 'Escape' && answer(false)}>
                  <span className="text-ink">{asking.confirm}</span>
                  <button type="button" autoFocus className="tap font-semibold text-ink hover:underline" onClick={() => answer(true)}>
                    yes
                  </button>
                  <button type="button" className="tap text-mute hover:text-ink" onClick={() => answer(false)}>
                    no
                  </button>
                </div>
              ) : (
                <>
                  <VoteControl
                    score={comment.score}
                    mine={comment.mine}
                    onVote={vote}
                    disabledReason={voteBlocked}
                    onBlocked={(reason) => notice(reason, me ? {} : { action: signIn })}
                  />
                  {!held && !me?.banned && (
                    <button
                      ref={replyButton}
                      type="button"
                      className="bar-btn px-2"
                      aria-expanded={mode === 'replying'}
                      onClick={() =>
                        me ? thread.open(mode === 'replying' ? null : { id: comment.id, mode: 'replying' }) : notice('sign in to reply', { action: signIn })
                      }
                    >
                      <MessageSquare size={15} strokeWidth={1.75} aria-hidden />
                      <span className="text-sm">reply</span>
                    </button>
                  )}
                  {menu.length > 0 && <Menu actions={menu} onChoose={choose} trigger={menuButton} />}
                </>
              )}
            </div>
          )}
        </div>

        {mode === 'replying' && canWrite && (
          <div className="mt-2">
            <Composer
              draftKey={`${thread.post}:${comment.id}`}
              placeholder={`Reply to ${author?.name ?? 'this'}`}
              submitLabel="reply"
              onSubmit={reply}
              onCancel={close}
              autoFocus
            />
          </div>
        )}

        {children.length > 0 &&
          (folded ? (
            <button type="button" className={`${WORDS} mt-2`} onClick={() => thread.fold(comment.id, false)} aria-expanded={false}>
              show {replies(countReplies(thread, comment.id))}
            </button>
          ) : depth + 1 >= thread.maxDepth ? (
            <button type="button" className={`${WORDS} mt-2`} onClick={() => thread.focus(comment.id)}>
              continue this thread ({replies(countReplies(thread, comment.id))})
            </button>
          ) : (
            <ul className="mt-4 grid gap-5">
              {children.map((child) => (
                <Comment key={child.id} comment={child} thread={thread} depth={depth + 1} />
              ))}
            </ul>
          ))}
      </div>
    </li>
  );
}

function Menu({ actions, onChoose, trigger }: { actions: Action[]; onChoose: (action: Action) => void; trigger: RefObject<HTMLButtonElement | null> }) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger ref={trigger} className="bar-btn px-1.5 pointer-coarse:w-10 pointer-coarse:justify-center" aria-label="More">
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
