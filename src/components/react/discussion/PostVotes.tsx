/**
 * Thumbs up or down on a post, at its end. Anyone can vote: once per account, or once per network
 * when not signed in. Only the thumbs up are counted in public; the author sees both.
 */

import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { api, update, useDiscussion, type Votes } from './api';

export default function PostVotes({ post }: { post: string }) {
  const { status, data } = useDiscussion(post);
  const votes = data?.votes;
  if (status !== 'ready' || !votes) return <div className="h-8" aria-hidden />;

  async function vote(value: 1 | -1) {
    const next = votes!.mine === value ? 0 : value;
    const before = votes!;
    // Show it straight away; put it back if the server says no.
    update((current) => ({ ...current, votes: { ...before, mine: next, up: before.up + (next === 1 ? 1 : 0) - (before.mine === 1 ? 1 : 0) } }));
    try {
      const fresh = await api<Votes>(`posts/${post}/vote`, { body: { value: next } });
      update((current) => ({ ...current, votes: fresh }));
    } catch {
      update((current) => ({ ...current, votes: before }));
    }
  }

  return (
    <div className="flex items-center gap-2" role="group" aria-label="Did you like this?">
      <button type="button" className="chip" aria-pressed={votes.mine === 1} onClick={() => vote(1)} aria-label="Thumbs up">
        <ThumbsUp size={14} aria-hidden />
        {votes.up > 0 && <span className="mono">{votes.up}</span>}
      </button>
      <button type="button" className="chip" aria-pressed={votes.mine === -1} onClick={() => vote(-1)} aria-label="Thumbs down">
        <ThumbsDown size={14} aria-hidden />
        {votes.down !== undefined && votes.down > 0 && <span className="mono">{votes.down}</span>}
      </button>
    </div>
  );
}
