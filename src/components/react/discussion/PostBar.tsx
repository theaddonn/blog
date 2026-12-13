/**
 * The bar under a post's title and again at its end, like Medium's: votes, the comment count
 * (jumps to the comments) and share. Anyone can vote on a post: once per account, or once per
 * network when not signed in.
 */

import { useState } from 'react';
import { Check, Forward, MessageCircle } from 'lucide-react';
import { api, shownCount, update, useDiscussion, type Votes } from './api';
import { VoteControl } from './VoteControl';

export default function PostBar({ post }: { post: string }) {
  const { status, data } = useDiscussion(post);
  const votes = status === 'ready' ? data?.votes : undefined;
  const comments = status === 'ready' && data ? shownCount(data.comments) : null;

  async function vote(value: 1 | -1) {
    const before = votes!;
    const next = before.mine === value ? 0 : value;
    // Show it straight away; put it back if the server says no.
    update((current) => ({ ...current, votes: { ...before, mine: next, score: before.score - before.mine + next } }));
    try {
      const fresh = await api<Votes>(`posts/${post}/vote`, { body: { value: next } });
      update((current) => ({ ...current, votes: fresh }));
    } catch {
      update((current) => ({ ...current, votes: before }));
    }
  }

  return (
    <div className="flex h-12 items-center gap-5 pointer-coarse:h-15">
      <VoteControl
        outlined
        score={votes?.score ?? null}
        mine={votes?.mine ?? 0}
        onVote={votes ? vote : undefined}
        detail={votes?.up !== undefined ? `${votes.up} up, ${votes.down} down` : undefined}
      />
      <a href="#comments" className="bar-btn" aria-label={comments === null ? 'Comments' : `${comments} comments`}>
        <MessageCircle size={17} strokeWidth={1.75} aria-hidden />
        {/* In words; an invitation when there are none yet. Share, at the other end, is just its icon. */}
        <span className="text-sm">
          {comments === null ? '·' : comments === 0 ? 'comment' : `${comments} comment${comments === 1 ? '' : 's'}`}
        </span>
      </a>
      <ShareButton />
    </div>
  );
}

/** The system share sheet on phones; elsewhere, copies the link. */
function ShareButton() {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = location.href.split('#')[0];
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title: document.title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    // Only an icon (the arrow from the same family as the votes); words appear once the link is copied.
    <button type="button" className="bar-btn hit ml-auto" onClick={share} aria-label="Share this post" title="share">
      <span className="text-sm" aria-live="polite">
        {copied && 'link copied'}
      </span>
      {copied ? <Check size={18} strokeWidth={1.75} aria-hidden /> : <Forward size={20} strokeWidth={1.75} aria-hidden />}
    </button>
  );
}
