/**
 * The bar under a post's title: the post's votes, the comment count (jumps to the comments), how
 * many have read it, and share. The same bar closes the post, where it is the comments' header (Comments.tsx), so its
 * parts are shared from here. Anyone can vote on a post: once per account, or once per network
 * when not signed in.
 */

import { Eye, Forward, MessageCircle } from 'lucide-react';
import { compact } from '@/lib/format';
import { notice } from '@/lib/notice';
import { track } from '@/lib/stats/track';
import { api, shownCount, update, useDiscussion, type Votes } from './api';
import { pageUrl, shareLink } from './share';
import { VoteControl } from './VoteControl';

/** The row both bars are: as tall as a thumb on a touch screen. */
export const BAR = 'flex h-12 items-center gap-5 pointer-coarse:h-15';

export default function PostBar({ post }: { post: string }) {
  const { status, data } = useDiscussion(post);
  const comments = status === 'ready' && data ? shownCount(data.comments) : null;
  const views = status === 'ready' && data ? data.views : null;

  return (
    <div className={BAR}>
      <PostVotes post={post} />
      {/* Its name is what it says, so asking for it by voice finds it. */}
      <a href="#comments" className="bar-btn" aria-label={comments === null ? 'Comments' : undefined}>
        <MessageCircle size={17} strokeWidth={1.75} aria-hidden />
        {/* In words; an invitation when there are none yet. On a phone there is no room for the word
            beside the views, so it is the number alone, set like theirs. */}
        <span className="whitespace-nowrap text-sm max-sm:hidden">
          {comments === null ? '·' : comments === 0 ? 'comment' : `${comments} comment${comments === 1 ? '' : 's'}`}
        </span>
        <span className="mono sm:hidden">
          {comments ?? '·'}
          <span className="sr-only">{comments === 1 ? ' comment' : ' comments'}</span>
        </span>
      </a>
      {/* A fact, not a button: it doesn't light up under the pointer. With the comments, so the
          numbers read together and share has its end of the bar to itself. */}
      {views !== null ? (
        <span className="bar-fact" title={`${views.toLocaleString('en')} view${views === 1 ? '' : 's'}`}>
          <Eye size={17} strokeWidth={1.75} aria-hidden />
          <span className="mono">{compact(views)}</span>
          <span className="sr-only">{views === 1 ? 'view' : 'views'}</span>
        </span>
      ) : null}
      <div className="ml-auto">
        <ShareButton url={pageUrl} label="Share this post" />
      </div>
    </div>
  );
}

/** Up, the post's score, down. */
export function PostVotes({ post }: { post: string }) {
  const { status, data } = useDiscussion(post);
  const votes = status === 'ready' ? data?.votes : undefined;

  async function vote(value: 1 | -1) {
    const before = votes!;
    const next = before.mine === value ? 0 : value;
    track('vote', next === 0 ? 'taken back' : next === 1 ? 'up' : 'down');
    // Show it straight away; put it back if the server says no.
    update((current) => ({ ...current, votes: { ...before, mine: next, score: before.score - before.mine + next } }));
    try {
      const fresh = await api<Votes>(`posts/${post}/vote`, { body: { value: next } });
      update((current) => ({ ...current, votes: fresh }));
    } catch {
      update((current) => ({ ...current, votes: before }));
      notice("couldn't save your vote");
    }
  }

  return (
    <VoteControl
      outlined
      score={votes?.score ?? null}
      mine={votes?.mine ?? 0}
      onVote={votes ? vote : undefined}
      detail={votes?.up !== undefined ? `${votes.up} up, ${votes.down} down` : undefined}
    />
  );
}

/** Only an icon (the arrow from the same family as the votes). `url` is worked out when it is pressed. */
export function ShareButton({ url, label }: { url: () => string; label: string }) {
  return (
    <button type="button" className="bar-btn hit" onClick={() => shareLink(url())} aria-label={label} title={label.toLowerCase()}>
      <Forward size={20} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
