/** For the author of the site only: comments across all posts that are waiting for approval. */

import { useEffect, useState } from 'react';
import { notice } from '@/lib/notice';
import { api, ApiError, load, type CommentData } from './api';
import { Markdown } from './Markdown';

type Held = CommentData & { post: string };

/** `comments` is this page's; when they change (say, one approved in place), the list is fetched again. */
export function Moderation({ post, comments }: { post: string; comments: CommentData[] }) {
  const [held, setHeld] = useState<Held[]>([]);
  // The question being asked about one of them, in place of its buttons, as in a comment's menu.
  const [asking, setAsking] = useState<{ id: string; question: string; run: () => void } | null>(null);
  const refresh = () => api<Held[]>('held').then(setHeld, () => undefined);
  useEffect(() => void refresh(), [comments]);
  if (held.length === 0) return null;

  // Reloading this page's comments also fetches the list again, through the effect above.
  const act = (path: string, init: { method?: string; body?: unknown }) =>
    api(path, init)
      .then(() => load(post))
      .catch((caught) => notice(caught instanceof ApiError ? caught.message : 'something went wrong'));

  return (
    <details className="mt-3 text-sm">
      {/* A line under the comment box, not a second box. */}
      <summary className="tap w-fit cursor-pointer text-xs text-mute hover:text-ink">
        {held.length} {held.length === 1 ? 'comment is' : 'comments are'} waiting for approval
      </summary>
      <ul className="mt-3 grid gap-4">
        {held.map((comment) => (
          <li key={comment.id} className="border-t border-line pt-3">
            <p className="text-xs text-mute">
              <span className="text-ink">{comment.author?.name}</span> on{' '}
              <a className="link" href={`${import.meta.env.BASE_URL.replace(/\/$/, '')}/writing/${comment.post}/#comment-${comment.id}`}>
                {comment.post}
              </a>
              {comment.reports ? ` · ${comment.reports} reports` : ''}
            </p>
            <div className="mt-1">
              <Markdown source={comment.body} />
            </div>
            {asking?.id === comment.id ? (
              // Escape is "no". Keyed, so the buttons are new ones: reused, "ban" would turn into "no" and keep the focus.
              <div key="ask" className="mt-1 flex items-center gap-3 text-xs pointer-coarse:min-h-10 pointer-coarse:gap-6" onKeyDown={(event) => event.key === 'Escape' && setAsking(null)}>
                <span className="text-ink">{asking.question}</span>
                <button
                  type="button"
                  autoFocus
                  className="tap font-semibold text-ink hover:underline"
                  onClick={() => {
                    setAsking(null);
                    asking.run();
                  }}
                >
                  yes
                </button>
                <button type="button" className="tap text-mute hover:text-ink" onClick={() => setAsking(null)}>
                  no
                </button>
              </div>
            ) : (
              <div key="actions" className="mt-1 flex items-center gap-3 text-xs text-mute pointer-coarse:min-h-10 pointer-coarse:gap-6">
                <button type="button" className="tap hover:text-ink" onClick={() => act(`comments/${comment.id}/approve`, { body: {} })}>
                  approve
                </button>
                <button
                  type="button"
                  className="tap hover:text-ink"
                  onClick={() => setAsking({ id: comment.id, question: 'Remove this comment?', run: () => void act(`comments/${comment.id}`, { method: 'DELETE' }) })}
                >
                  remove
                </button>
                <button
                  type="button"
                  className="tap hover:text-ink"
                  onClick={() =>
                    setAsking({
                      id: comment.id,
                      question: `Ban ${comment.author?.name ?? 'this account'} and remove everything they wrote?`,
                      run: () => void act(`comments/${comment.id}/ban`, { body: {} }),
                    })
                  }
                >
                  ban
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
