/**
 * The parts of the bar under a post's title (src/components/PostBar.astro) and of the one that
 * closes the post, which is the comments' header (Comments.tsx).
 */

import { Forward } from 'lucide-react';
import { votePost, voteSplit } from './api';
import { shareLink } from './share';
import { useDiscussion } from './useDiscussion';
import { VoteControl } from './VoteControl';

/** The row both bars are: as tall as a thumb on a touch screen. */
export const BAR = 'flex h-12 items-center gap-5 pointer-coarse:h-15';

/** Up, the post's score, down. */
export function PostVotes({ post }: { post: string }) {
  const votes = useDiscussion(post).data?.votes;
  return (
    <VoteControl
      outlined
      score={votes?.score ?? null}
      mine={votes?.mine ?? 0}
      onVote={votes ? (value) => votePost(post, value) : undefined}
      detail={voteSplit(votes)}
    />
  );
}

/** Only an icon (the arrow from the same family as the votes). `url` is worked out when it is pressed. */
export function ShareButton({ url, label }: { url?: () => string; label: string }) {
  return (
    <button type="button" className="bar-btn hit" onClick={url && (() => shareLink(url()))} aria-label={label} title={label.toLowerCase()}>
      <Forward size={20} strokeWidth={1.75} aria-hidden />
    </button>
  );
}
